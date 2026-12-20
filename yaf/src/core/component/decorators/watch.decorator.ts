interface WatchTarget {
  __watchers?: Map<string, string[]>;
}

export function Watch(propName: string) {
  return function (target: object, methodKey: string) {
    const watchTarget = target as WatchTarget;
    watchTarget.__watchers = watchTarget.__watchers || new Map<string, string[]>();
    const list = watchTarget.__watchers.get(propName) || [];
    list.push(methodKey);
    watchTarget.__watchers.set(propName, list);
  };
}