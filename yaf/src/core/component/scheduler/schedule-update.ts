const MAX_FLUSH_ITERATIONS = 100;
const updateQueue = new Set<() => void>();
let isFlushing = false;

function flushQueue() {
  let iterations = 0;
  try {
    while (updateQueue.size > 0) {
      if (++iterations > MAX_FLUSH_ITERATIONS) {
        updateQueue.clear();
        console.error('[yaf/scheduler] Infinite update loop detected and aborted after 100 iterations.');
        break;
      }
      const batch = Array.from(updateQueue);
      updateQueue.clear();
      for (const update of batch) {
        try {
          update();
        } catch (err) {
          console.error('[yaf/scheduler] Error during component update:', err);
        }
      }
    }
  } finally {
    isFlushing = false;
    if (updateQueue.size > 0) {
      isFlushing = true;
      queueMicrotask(flushQueue);
    }
  }
}

export function scheduleUpdate(fn: () => void) {
  updateQueue.add(fn);
  if (!isFlushing) {
    isFlushing = true;
    queueMicrotask(flushQueue);
  }
}
