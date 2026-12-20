import { Constructor, InjectableConstructor } from "../types";
import { InjectionToken } from "./injection-token";
import { Provider, ProviderToken } from "./types";

/**
 * Hierarchical dependency injection container supporting class, value, and factory providers.
 */
export class DIContainer {
  private instances = new Map<ProviderToken, unknown>();
  private providers = new Map<ProviderToken, Provider>();
  private resolving = new Set<ProviderToken>();

  constructor(private readonly parent?: DIContainer) {}

  /** Registers a provider (`Constructor`, `useValue`, `useClass`, or `useFactory`) in this container. */
  public registerProvider(provider: Provider): void {
    if (typeof provider === 'function') {
      this.providers.set(provider, provider);
      this.instances.delete(provider);
    } else {
      this.providers.set(provider.provide, provider);
      if ('useValue' in provider) {
        this.instances.set(provider.provide, provider.useValue);
      } else {
        this.instances.delete(provider.provide);
      }
    }
  }

  /** Creates a child container that inherits providers from this container and can override them locally. */
  public createChild(providers: Provider[] = []): DIContainer {
    const child = new DIContainer(this);
    providers.forEach(p => child.registerProvider(p));
    return child;
  }

  /** Resolves and caches an instance for the given class or {@link InjectionToken}. */
  public resolve<T>(token: ProviderToken<T>): T {
    if (this.instances.has(token)) {
      return this.instances.get(token) as T;
    }

    const provider = this.providers.get(token);
    if (!provider && this.parent) {
      return this.parent.resolve(token);
    }

    if (this.resolving.has(token)) {
      const label = (t: ProviderToken) =>
        t instanceof InjectionToken ? t.toString() : t.name;
      const chain = [...Array.from(this.resolving), token].map(label).join(' -> ');
      throw new Error(`[yaf/di] Circular dependency detected: ${chain}`);
    }

    this.resolving.add(token);
    try {
      let instance: unknown;

      if (provider && typeof provider !== 'function') {
        if ('useValue' in provider) {
          instance = provider.useValue;
        } else if ('useFactory' in provider) {
          const deps = (provider.deps || []).map(dep => this.resolve(dep));
          instance = provider.useFactory(...(deps as never[]));
        } else if ('useClass' in provider) {
          instance = this.instantiate(provider.useClass);
        }
      } else if (typeof token === 'function') {
        instance = this.instantiate(token);
      } else {
        throw new Error(`[yaf/di] No provider registered for ${token.toString()}`);
      }

      this.instances.set(token, instance);
      return instance as T;
    } finally {
      this.resolving.delete(token);
    }
  }

  private instantiate<T>(ctor: Constructor<T>): T {
    const deps: ProviderToken[] = (ctor as InjectableConstructor<T>).__inject || [];
    const resolvedDeps = deps.map(dep => this.resolve(dep));
    return new ctor(...(resolvedDeps as never[]));
  }

  /** Directly overrides the cached instance for `token` (commonly used in tests). */
  public override<T>(token: ProviderToken<T>, value: T): void {
    this.instances.set(token, value);
  }

  /** Clears all registered providers and cached instances from this container. */
  public clear(): void {
    this.instances.clear();
    this.providers.clear();
  }
}
