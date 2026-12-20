interface ObserveTarget {
  __watchers?: Map<string, string[]>;
}

export function Observe(propName: string) {
  return function (target: object, methodKey: string) {
    const observeTarget = target as ObserveTarget;
    observeTarget.__watchers = observeTarget.__watchers || new Map<string, string[]>();
    const list = observeTarget.__watchers.get(propName) || [];
    list.push(methodKey);
    observeTarget.__watchers.set(propName, list);
  };
}
