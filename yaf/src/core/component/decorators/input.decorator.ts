export function Input() {
  return function (target: any, propertyKey: string) {
    const privateKey = Symbol(propertyKey);
    Object.defineProperty(target, propertyKey, {
      get() { return this[privateKey]; },
      set(val: any) {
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