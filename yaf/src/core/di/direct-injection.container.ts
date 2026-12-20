import { Constructor, InjectableConstructor } from "../types";

export class DIContainer {
  private instances = new Map<Constructor, unknown>();
  private resolving = new Set<Constructor>();

  public resolve<T>(token: Constructor<T>): T {
    if (!this.instances.has(token)) {
      if (this.resolving.has(token)) {
        const chain = [...Array.from(this.resolving), token].map(c => c.name).join(' -> ');
        throw new Error(`[yaf/di] Circular dependency detected: ${chain}`);
      }
      this.resolving.add(token);
      try {
        const deps: Constructor[] = (token as InjectableConstructor<T>).__inject || [];
        const resolvedDeps = deps.map(dep => this.resolve(dep));
        this.instances.set(token, new token(...(resolvedDeps as never[])));
      } finally {
        this.resolving.delete(token);
      }
    }
    return this.instances.get(token) as T;
  }

  public override<T>(token: Constructor<T>, value: T): void {
    this.instances.set(token, value);
  }

  public clear(): void {
    this.instances.clear();
  }
}