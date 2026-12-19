export function __reconcileList<T>(
  pools: Map<string, Map<any, { el: HTMLElement; update: (item: T) => void }>>,
  poolId: string,
  anchor: Comment,
  items: T[],
  keyFn: (item: T) => any,
  createFn: (item: T) => { el: HTMLElement; update: (item: T) => void }
) {
  let pool = pools.get(poolId);
  if (!pool) {
    pool = new Map();
    pools.set(poolId, pool);
  }

  const nextKeys = new Set(items.map(keyFn));

  for (const [key, entry] of pool.entries()) {
    if (!nextKeys.has(key)) {
      entry.el.parentNode?.removeChild(entry.el);
      pool.delete(key);
    }
  }

  let prevNode: ChildNode = anchor;
  for (const item of items) {
    const key = keyFn(item);
    let entry = pool.get(key);

    if (!entry) {
      entry = createFn(item);
      pool.set(key, entry);
    }
    entry.update(item);

    if (prevNode.nextSibling !== entry.el) {
      prevNode.parentNode?.insertBefore(entry.el, prevNode.nextSibling);
    }
    prevNode = entry.el;
  }
}