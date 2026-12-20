import { describe, it, expect } from 'vitest';
import { pipeRegistry } from './pipe-registry';

describe('pipeRegistry', () => {
  it('transforms values with built-in pipes including numeric dates', () => {
    expect(pipeRegistry.transform('uppercase', 'yaf')).toBe('YAF');
    expect(pipeRegistry.transform('lowercase', 'YAF')).toBe('yaf');
    expect(pipeRegistry.transform('currency', 10, 'USD', 'en-US')).toBe('$10.00');
    expect(pipeRegistry.transform('date', 1700000000000, 'en-US')).not.toBe('');
  });

  it('supports custom registered pipes', () => {
    pipeRegistry.register('exclaim', { transform: v => `${String(v)}!` });
    expect(pipeRegistry.transform('exclaim', 'hi')).toBe('hi!');
  });
});
