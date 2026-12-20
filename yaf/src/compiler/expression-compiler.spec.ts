import { describe, it, expect } from 'vitest';
import { compileExpression } from './expression-compiler';

describe('compileExpression', () => {
  it('rewrites component properties to ctx.* while preserving arrow params and globals', () => {
    const out = compileExpression('items.filter(x => x.active && Math.max(x.score, minScore) > 0)');
    expect(out).toBe('ctx.items.filter(x => x.active && Math.max(x.score, ctx.minScore) > 0)');
  });

  it('compiles pipe expressions with arguments while preserving logical OR', () => {
    expect(compileExpression("title || 'none' | uppercase")).toBe(
      `__pipe("uppercase", ctx.title || 'none')`
    );
    expect(compileExpression("price | currency:'EUR':'de-DE'")).toBe(
      `__pipe("currency", ctx.price, 'EUR', 'de-DE')`
    );
  });
});
