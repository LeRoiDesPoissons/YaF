interface InputHost {
  [key: symbol]: unknown;
  __recordInputChange?: (prop: string, prev: unknown, current: unknown) => void;
}

export function Input() {
  return function (target: object, propertyKey: string) {
    const privateKey = Symbol(propertyKey);
    Object.defineProperty(target, propertyKey, {
      get(this: InputHost) { return this[privateKey]; },
      set(this: InputHost, val: unknown) {
        const prev = this[privateKey];
        if (prev !== val) {
          this[privateKey] = val;
          if (this.__recordInputChange) {
            this.__recordInputChange(propertyKey, prev, val);
          }
        }
      },
      enumerable: true,
      configurable: true
    });
  };
}