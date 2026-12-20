import { describe, it, expect } from 'vitest';
import { ref } from './ref';
import { derived } from './derived';
import { effect } from './effect';
import { resource } from './resource';

describe('reactivity primitives', () => {
  it('tracks ref, derived, and effect updates', () => {
    const count = ref(2);
    const doubled = derived(() => count() * 2);
    const seen: number[] = [];

    const stop = effect(() => {
      seen.push(doubled());
    });

    expect(seen).toEqual([4]);
    count.set(5);
    expect(seen).toEqual([4, 10]);

    stop();
    count.set(10);
    expect(seen).toEqual([4, 10]);
  });

  it('loads async data via resource()', async () => {
    const res = resource(async () => 'loaded-data');
    expect(res.loading()).toBe(true);
    await new Promise(r => setTimeout(r, 0));
    expect(res.loading()).toBe(false);
    expect(res.data()).toBe('loaded-data');
    expect(res.error()).toBeNull();
  });
});
