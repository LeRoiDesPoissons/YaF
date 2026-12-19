export function Watch(propName: string) {
  return function (target: any, methodKey: string) {
    target.__watchers = target.__watchers || new Map<string, string[]>();
    const list = target.__watchers.get(propName) || [];
    list.push(methodKey);
    target.__watchers.set(propName, list);
  };
}