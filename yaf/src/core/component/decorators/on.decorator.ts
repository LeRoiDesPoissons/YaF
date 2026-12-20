interface OnTarget {
  __hostListeners?: Array<{ eventName: string; methodKey: string }>;
}

export function On(eventName: string) {
  return function (target: object, methodKey: string) {
    const listenerTarget = target as OnTarget;
    listenerTarget.__hostListeners = listenerTarget.__hostListeners || [];
    listenerTarget.__hostListeners.push({ eventName, methodKey });
  };
}
