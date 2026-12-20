import { EventEmitter } from "../helpers";

interface OutputHost extends HTMLElement {
  [key: symbol]: unknown;
}

export function Output() {
  return function (target: object, propertyKey: string) {
    const privateKey = Symbol(propertyKey);
    Object.defineProperty(target, propertyKey, {
      get(this: OutputHost) {
        let emitter = this[privateKey] as EventEmitter | undefined;
        if (!emitter) {
          emitter = new EventEmitter(this, propertyKey);
          this[privateKey] = emitter;
        } else if (!emitter.host) {
          emitter.host = this;
          emitter.eventName = propertyKey;
        }
        return emitter;
      },
      set(this: OutputHost, val: unknown) {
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