import { Injector, Module, Provider, registerModule, resetRegisteredModules } from "../core";
import { Router } from "../router";
import { ComponentFixture } from "./helpers";
import { TestingModuleConfig } from "./types";
import { ComponentConstructor, Constructor } from "../core/types";

/**
 * Component testing harness for configuring isolated modules, mocking DI providers, and mounting components in Vitest.
 */
export class TestHarnessService {
  private fixtures: ComponentFixture<unknown>[] = [];

  /** Resets previous test state and registers declarations, imports, and provider overrides for a test. */
  configureTestingModule(config: TestingModuleConfig) {
    this.reset();

    const standardProviders: Provider[] = [];
    for (const provider of config.providers || []) {
      if (typeof provider === 'object' && 'provide' in provider && 'useValue' in provider) {
        Injector.override(provider.provide, provider.useValue);
      } else {
        standardProviders.push(provider);
      }
    }

    @Module({
      declarations: config.declarations || [],
      imports: config.imports || [],
      providers: standardProviders
    })
    class DynamicTestModule {}

    registerModule(DynamicTestModule);
  }

  /** Mounts a `@Component()` class into the document body and returns its {@link ComponentFixture}. */
  createComponent<T>(componentClass: Constructor<T>): ComponentFixture<T> {
    const selector = (componentClass as ComponentConstructor<T>).__selector;
    if (!selector) {
      throw new Error(
        `[yaf/testing] ${componentClass.name} has no __selector. Ensure YafPlugin() is enabled in vite.config.ts.`
      );
    }
    const fixture = new ComponentFixture<T>(selector);
    this.fixtures.push(fixture);
    return fixture;
  }

  /** Destroys mounted fixtures and clears `Injector`, registered modules, and `Router` state. */
  reset() {
    this.fixtures.forEach(f => f.destroy());
    this.fixtures = [];
    Injector.clear();
    resetRegisteredModules();
    Router.reset();
  }
}
