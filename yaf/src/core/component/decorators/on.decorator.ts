interface OnTarget {
  __hostListeners?: Array<{ eventName: string; methodKey: string }>;
}

/**
 * Registers the decorated method as a DOM event listener on the component host element.
 * Automatically cleaned up when the component disconnects from the DOM.
 *
 * @param eventName DOM event name (e.g. `'click'`, `'keydown'`).
 * @example
 * ```ts
 * @On('click')
 * handleHostClick(event: MouseEvent) { ... }
 * ```
 */
export function On(eventName: string) {
  return function (target: object, methodKey: string) {
    const listenerTarget = target as OnTarget;
    if (!Object.prototype.hasOwnProperty.call(target, '__hostListeners')) {
      listenerTarget.__hostListeners = listenerTarget.__hostListeners
        ? [...listenerTarget.__hostListeners]
        : [];
    }
    listenerTarget.__hostListeners!.push({ eventName, methodKey });
  };
}
