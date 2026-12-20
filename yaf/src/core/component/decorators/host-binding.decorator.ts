interface HostBindingTarget {
  __hostBindings?: Map<string, string>;
}

export function HostBinding(hostProperty: string) {
  return function (target: object, propertyKey: string) {
    const bindingTarget = target as HostBindingTarget;
    bindingTarget.__hostBindings = bindingTarget.__hostBindings || new Map<string, string>();
    bindingTarget.__hostBindings.set(propertyKey, hostProperty);
  };
}
