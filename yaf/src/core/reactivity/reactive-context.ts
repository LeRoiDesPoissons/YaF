type Subscriber = () => void;

const subscriberStack: Subscriber[] = [];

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
