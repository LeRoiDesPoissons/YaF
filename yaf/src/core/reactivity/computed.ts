import { reactiveContext } from "./reactive-context";
import { ReadonlySignal } from "./types";

export function computed<T>(compute: () => T): ReadonlySignal<T> {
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
  }) as ReadonlySignal<T>;

  Object.defineProperty(read, 'value', {
    get: () => read(),
    enumerable: true
  });

  return read;
}
