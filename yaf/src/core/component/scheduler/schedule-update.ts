const updateQueue = new Set<() => void>();
let isFlushing = false;

function flushQueue() {
  try {
    while (updateQueue.size > 0) {
      const batch = Array.from(updateQueue);
      updateQueue.clear();
      for (const update of batch) {
        update();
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