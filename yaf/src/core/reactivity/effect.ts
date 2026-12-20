import { cleanupSubscriber, reactiveContext, Subscriber } from "./reactive-context";

export function effect(fn: () => void | (() => void)): () => void {
  let disposed = false;
  let cleanup: (() => void) | void;

  const runner: Subscriber = () => {
    if (disposed) return;
    if (typeof cleanup === 'function') {
      cleanup();
    }
    cleanupSubscriber(runner);
    cleanup = reactiveContext.runWith(runner, fn);
  };
  runner.deps = new Set();

  runner();

  return () => {
    disposed = true;
    cleanupSubscriber(runner);
    if (typeof cleanup === 'function') {
      cleanup();
    }
  };
}
