import { Emitter } from "../helpers";

interface EmitHost extends HTMLElement {
  [key: symbol]: unknown;
}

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
