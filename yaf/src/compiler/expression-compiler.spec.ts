import { describe, it, expect } from 'vitest';
import { compileExpression } from './expression-compiler';

describe('compileExpression', () => {
  it('rewrites component properties to ctx.* while preserving arrow params and globals', () => {
    const out = compileExpression('items.filter(x => x.active && Math.max(x.score, minScore) > 0)');
    expect(out).toBe('ctx.items.filter(x => x.active && Math.max(x.score, ctx.minScore) > 0)');
  });

  it('compiles pipe expressions with arguments while preserving logical OR and ternaries', () => {
    expect(compileExpression("title || 'none' | uppercase")).toBe(
      `__pipe("uppercase", ctx.title || 'none')`
    );
    expect(compileExpression("price | currency:'EUR':'de-DE'")).toBe(
      `__pipe("currency", ctx.price, 'EUR', 'de-DE')`
    );
    expect(compileExpression("price | currency: isEuro ? 'EUR' : 'USD'")).toBe(
      `__pipe("currency", ctx.price, ctx.isEuro ? 'EUR' : 'USD')`
    );
  });

  it('does not crash on TypeScript type assertions', () => {
    expect(compileExpression('item as Task')).toBe('ctx.item as Task');
  });
});
