import { Constructor } from "../types";

export class DIContainer {
  private instances = new Map<Constructor, any>();

  public resolve<T>(token: Constructor<T>): T {
    if (!this.instances.has(token)) {
      const deps: Constructor[] = (token as any).__inject || [];
      const resolvedDeps = deps.map(dep => this.resolve(dep));
      this.instances.set(token, new token(...resolvedDeps));
    }
    return this.instances.get(token);
  }
}