import { cleanupSubscriber, reactiveContext, Subscriber } from "./reactive-context";

/**
 * Runs a reactive side effect immediately and re-runs it whenever any tracked dependency changes.
 * Stale dependencies are automatically cleaned up before each re-run and on disposal.
 *
 * @param fn Effect callback; may return a cleanup function invoked before the next run or on disposal.
 * @returns A `stop()` function that disposes the effect and unsubscribes from all dependencies.
 * @example
 * ```ts
 * const stop = effect(() => console.log('count:', count()));
 * stop();
 * ```
 */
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
