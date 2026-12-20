import { reactiveContext } from "./reactive-context";
import { ReadonlyRef } from "./types";

export function derived<T>(compute: () => T): ReadonlyRef<T> {
  let cachedValue: T;
  let dirty = true;
  const subscribers = new Set<() => void>();

  const onDependencyChange = () => {
    if (!dirty) {
      dirty = true;
      Array.from(subscribers).forEach(fn => fn());
    }
  };

  const read = (() => {
    const active = reactiveContext.current;
    if (active) {
      subscribers.add(active);
    }
    if (dirty) {
      cachedValue = reactiveContext.runWith(onDependencyChange, compute);
      dirty = false;
    }
    return cachedValue;
  }) as ReadonlyRef<T>;

  Object.defineProperty(read, 'value', {
    get: () => read(),
    enumerable: true
  });

  return read;
}
