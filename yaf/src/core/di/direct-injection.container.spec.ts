import { describe, it, expect } from 'vitest';
import { DIContainer } from './direct-injection.container';
import { InjectionToken } from './injection-token';

describe('DIContainer', () => {
  it('resolves InjectionToken with useValue and supports child injectors', () => {
    const API_URL = new InjectionToken<string>('API_URL');
    const root = new DIContainer();
    root.registerProvider({ provide: API_URL, useValue: 'https://root.api' });

    const child = root.createChild();
    expect(child.resolve(API_URL)).toBe('https://root.api');

    const overriddenChild = root.createChild([
      { provide: API_URL, useValue: 'https://child.api' }
    ]);
    expect(overriddenChild.resolve(API_URL)).toBe('https://child.api');
  });

  it('detects circular dependencies', () => {
    class A {}
    class B {}
    (A as unknown as { __inject: unknown[] }).__inject = [B];
    (B as unknown as { __inject: unknown[] }).__inject = [A];

    const container = new DIContainer();
    expect(() => container.resolve(A)).toThrow(/Circular dependency/);
  });
});
