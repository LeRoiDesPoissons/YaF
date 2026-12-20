interface ReflectTarget {
  __hostBindings?: Map<string, string>;
}

export function Reflect(hostProperty: string) {
  return function (target: object, propertyKey: string) {
    const bindingTarget = target as ReflectTarget;
    bindingTarget.__hostBindings = bindingTarget.__hostBindings || new Map<string, string>();
    bindingTarget.__hostBindings.set(propertyKey, hostProperty);
  };
}
