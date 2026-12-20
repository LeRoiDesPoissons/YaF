interface ObserveTarget {
  __watchers?: Map<string, string[]>;
}

/**
 * Invokes the decorated method with `(newValue, oldValue)` whenever `propName` changes.
 *
 * @param propName Name of the component property or `@Prop()` to observe.
 * @example
 * ```ts
 * @Observe('selectedFilter')
 * onFilterChanged(next: TaskFilter) {
 *   this.store.dispatch(this.store.loadTasks(next));
 * }
 * ```
 */
export function Observe(propName: string) {
  return function (target: object, methodKey: string) {
    const observeTarget = target as ObserveTarget;
    if (!Object.prototype.hasOwnProperty.call(target, '__watchers')) {
      const parentMap = observeTarget.__watchers;
      const cloned = new Map<string, string[]>();
      if (parentMap) {
        for (const [k, v] of parentMap.entries()) {
          cloned.set(k, [...v]);
        }
      }
      observeTarget.__watchers = cloned;
    }
    const list = observeTarget.__watchers!.get(propName) || [];
    list.push(methodKey);
    observeTarget.__watchers!.set(propName, list);
  };
}
