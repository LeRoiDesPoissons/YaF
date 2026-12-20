import { describe, it, expect } from 'vitest';
import { ref } from './ref';
import { derived } from './derived';
import { effect } from './effect';
import { resource } from './resource';

describe('reactivity primitives', () => {
  it('tracks ref, derived, and effect updates and cleans up stale deps', () => {
    const flag = ref(true);
    const a = ref(1);
    const b = ref(10);
    const seen: number[] = [];

    const stop = effect(() => {
      seen.push(flag() ? a() : b());
    });

    expect(seen).toEqual([1]);
    flag.set(false);
    expect(seen).toEqual([1, 10]);

    // `a` is no longer read in the active branch, so updating it should not re-run effect
    a.set(2);
    expect(seen).toEqual([1, 10]);

    stop();
    b.set(20);
    expect(seen).toEqual([1, 10]);
  });

  it('tracks derived values lazily', () => {
    const count = ref(2);
    const doubled = derived(() => count() * 2);
    expect(doubled()).toBe(4);
    count.set(5);
    expect(doubled()).toBe(10);
  });

  it('loads async data via resource() and resets loading on abort()', async () => {
    const res = resource(async () => 'loaded-data');
    expect(res.loading()).toBe(true);
    await new Promise(r => setTimeout(r, 0));
    expect(res.loading()).toBe(false);
    expect(res.data()).toBe('loaded-data');
    expect(res.error()).toBeNull();

    const slow = resource(
      signal =>
        new Promise<string>((_, reject) => {
          signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
        })
    );
    expect(slow.loading()).toBe(true);
    slow.abort();
    expect(slow.loading()).toBe(false);
  });
});
