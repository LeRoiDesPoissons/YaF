interface HostListenerTarget {
  __hostListeners?: Array<{ eventName: string; methodKey: string }>;
}

export function HostListener(eventName: string) {
  return function (target: object, methodKey: string) {
    const listenerTarget = target as HostListenerTarget;
    listenerTarget.__hostListeners = listenerTarget.__hostListeners || [];
    listenerTarget.__hostListeners.push({ eventName, methodKey });
  };
}
