import { reactiveContext } from "./reactive-context";
import { Ref } from "./types";

export function ref<T>(initialValue: T): Ref<T> {
  let value = initialValue;
  const subscribers = new Set<() => void>();

  const read = (() => {
    const active = reactiveContext.current;
    if (active) {
      subscribers.add(active);
    }
    return value;
  }) as Ref<T>;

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
