interface ReflectTarget {
  __hostBindings?: Map<string, string>;
}

export function Reflect(hostProperty: string) {
  return function (target: object, propertyKey: string) {
    const bindingTarget = target as ReflectTarget;
    if (!Object.prototype.hasOwnProperty.call(target, '__hostBindings')) {
      bindingTarget.__hostBindings = new Map(bindingTarget.__hostBindings);
    }
    bindingTarget.__hostBindings!.set(propertyKey, hostProperty);
  };
}
