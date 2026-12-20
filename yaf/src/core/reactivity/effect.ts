import { reactiveContext } from "./reactive-context";

export function effect(fn: () => void | (() => void)): () => void {
  let disposed = false;
  let cleanup: (() => void) | void;

  const runner = () => {
    if (disposed) return;
    if (typeof cleanup === 'function') {
      cleanup();
    }
    cleanup = reactiveContext.runWith(runner, fn);
  };

  runner();

  return () => {
    disposed = true;
    if (typeof cleanup === 'function') {
      cleanup();
    }
  };
}
