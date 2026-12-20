import { cleanupSubscriber, reactiveContext, Subscriber, trackSubscriber } from "./reactive-context";
import { ReadonlyRef } from "./types";

export function derived<T>(compute: () => T): ReadonlyRef<T> {
  let cachedValue: T;
  let dirty = true;
  const subscribers = new Set<Subscriber>();

  const onDependencyChange: Subscriber = () => {
    if (!dirty) {
      dirty = true;
      Array.from(subscribers).forEach(fn => fn());
    }
  };
  onDependencyChange.deps = new Set();

  const read = (() => {
    trackSubscriber(subscribers);
    if (dirty) {
      cleanupSubscriber(onDependencyChange);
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
