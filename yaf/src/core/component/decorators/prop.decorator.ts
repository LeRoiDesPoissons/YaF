interface PropHost {
  [key: symbol]: unknown;
  __recordInputChange?: (prop: string, prev: unknown, current: unknown) => void;
}

export function Prop() {
  return function (target: object, propertyKey: string) {
    const privateKey = Symbol(propertyKey);
    Object.defineProperty(target, propertyKey, {
      get(this: PropHost) { return this[privateKey]; },
      set(this: PropHost, val: unknown) {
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
