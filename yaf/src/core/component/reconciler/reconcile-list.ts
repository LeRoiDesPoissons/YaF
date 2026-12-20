import { KeyedPoolEntry } from "../types";

export function __reconcileList<T>(
  pools: Map<string, Map<unknown, KeyedPoolEntry>>,
  poolId: string,
  anchor: Comment,
  items: T[],
  keyFn: (item: T, index: number) => unknown,
  createFn: (item: T, index: number) => KeyedPoolEntry<T>
) {
  let pool = pools.get(poolId) as Map<unknown, KeyedPoolEntry<T>> | undefined;
  if (!pool) {
    pool = new Map();
    pools.set(poolId, pool as Map<unknown, KeyedPoolEntry>);
  }

  const rawKeys = items.map(keyFn);
  const seenCounts = new Map<unknown, number>();
  let hasDuplicates = false;
  const keys = rawKeys.map(rawKey => {
    const count = seenCounts.get(rawKey) ?? 0;
    seenCounts.set(rawKey, count + 1);
    if (count === 0) return rawKey;
    hasDuplicates = true;
    return `__dup_${String(rawKey)}_${count}`;
  });

  if (hasDuplicates) {
    console.warn(`[yaf/for] Duplicate key detected in *for loop (${poolId}). Ensure trackBy returns unique keys.`);
  }

  const nextKeys = new Set(keys);

  for (const [key, entry] of pool.entries()) {
    if (!nextKeys.has(key)) {
      entry.el.parentNode?.removeChild(entry.el);
      pool.delete(key);
    }
  }

  let prevNode: ChildNode = anchor;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const key = keys[i];
    let entry = pool.get(key);

    if (!entry) {
      entry = createFn(item, i);
      pool.set(key, entry);
    }
    entry.update(item, i);

    if (prevNode.nextSibling !== entry.el) {
      prevNode.parentNode?.insertBefore(entry.el, prevNode.nextSibling);
    }
    prevNode = entry.el;
  }
}
