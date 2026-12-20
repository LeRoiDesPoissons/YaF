import { Subscriber, trackSubscriber } from "./reactive-context";
import { Ref } from "./types";

/**
 * Creates a reactive value container that tracks reads inside `derived()`, `effect()`, and templates.
 *
 * @param initialValue Initial stored value.
 * @returns A callable {@link Ref} getter with `.value`, `.set()`, and `.update()`.
 * @example
 * ```ts
 * const count = ref(0);
 * count.set(1);
 * count.update(n => n + 1);
 * ```
 */
export function ref<T>(initialValue: T): Ref<T> {
  let value = initialValue;
  const subscribers = new Set<Subscriber>();

  const read = (() => {
    trackSubscriber(subscribers);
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
