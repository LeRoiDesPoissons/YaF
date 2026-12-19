import { EventEmitter } from "../helpers";

export function Output() {
  return function (target: any, propertyKey: string) {
    const privateKey = Symbol(propertyKey);
    Object.defineProperty(target, propertyKey, {
      get() {
        let emitter = this[privateKey];
        if (!emitter) {
          emitter = new EventEmitter(this, propertyKey);
          this[privateKey] = emitter;
        } else if (!emitter.host) {
          emitter.host = this;
          emitter.eventName = propertyKey;
        }
        return emitter;
      },
      set(val: any) {
        if (val && typeof val === 'object' && 'emit' in val) {
          val.host = this;
          val.eventName = propertyKey;
        }
        this[privateKey] = val;
      },
      enumerable: true,
      configurable: true
    });
  };
}