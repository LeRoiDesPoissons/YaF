import { Emitter } from "../helpers";

interface EmitHost extends HTMLElement {
  [key: symbol]: unknown;
}

/**
 * Marks a component property as a custom event output (`@eventName="handler($event)"`).
 * Lazily binds an {@link Emitter} instance to the component host element.
 *
 * @example
 * ```ts
 * @Emit() remove = new Emitter<number>();
 * // this.remove.emit(this.task.id);
 * ```
 */
export function Emit() {
  return function (target: object, propertyKey: string) {
    const privateKey = Symbol(propertyKey);
    Object.defineProperty(target, propertyKey, {
      get(this: EmitHost) {
        let emitter = this[privateKey] as Emitter | undefined;
        if (!emitter) {
          emitter = new Emitter(this, propertyKey);
          this[privateKey] = emitter;
        } else if (!emitter.host) {
          emitter.host = this;
          emitter.eventName = propertyKey;
        }
        return emitter;
      },
      set(this: EmitHost, val: unknown) {
        if (val && typeof val === 'object' && 'emit' in val) {
          const emitter = val as { host?: HTMLElement; eventName?: string };
          emitter.host = this;
          emitter.eventName = propertyKey;
        }
        this[privateKey] = val;
      },
      enumerable: true,
      configurable: true
    });
  };
}
