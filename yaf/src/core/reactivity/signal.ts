import { reactiveContext } from "./reactive-context";
import { Signal } from "./types";

export function signal<T>(initialValue: T): Signal<T> {
  let value = initialValue;
  const subscribers = new Set<() => void>();

  const read = (() => {
    const active = reactiveContext.current;
    if (active) {
      subscribers.add(active);
    }
    return value;
  }) as Signal<T>;

  Object.defineProperty(read, 'value', {
    get: () => read(),
    enumerable: true
  });

  read.set = (next: T) => {
    if (!Object.is(value, next)) {
      value = next;
      Array.from(subscribers).forEach(fn => fn());
    }
  };

  read.update = (updater: (prev: T) => T) => {
    read.set(updater(value));
  };

  return read;
}
