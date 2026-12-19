const updateQueue = new Set<() => void>();
let isFlushing = false;

export function scheduleUpdate(fn: () => void) {
  updateQueue.add(fn);
  if (!isFlushing) {
    isFlushing = true;
    queueMicrotask(() => {
      updateQueue.forEach(update => update());
      updateQueue.clear();
      isFlushing = false;
    });
  }
}