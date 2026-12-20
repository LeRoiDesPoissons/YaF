export type Subscriber = (() => void) & {
  deps?: Set<Set<Subscriber>>;
};

const subscriberStack: Subscriber[] = [];

export function trackSubscriber(subscribers: Set<Subscriber>): void {
  const active = subscriberStack[subscriberStack.length - 1];
  if (!active) return;
  subscribers.add(active);
  if (active.deps) {
    active.deps.add(subscribers);
  }
}

export function cleanupSubscriber(subscriber: Subscriber): void {
  if (!subscriber.deps) return;
  for (const depSet of subscriber.deps) {
    depSet.delete(subscriber);
  }
  subscriber.deps.clear();
}

export const reactiveContext = {
  get current(): Subscriber | undefined {
    return subscriberStack[subscriberStack.length - 1];
  },
  runWith<T>(subscriber: Subscriber, fn: () => T): T {
    subscriberStack.push(subscriber);
    try {
      return fn();
    } finally {
      subscriberStack.pop();
    }
  }
};
