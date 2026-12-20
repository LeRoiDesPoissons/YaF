import { Injector, Module, registerModule } from "../core";
import { ComponentFixture } from "./helpers";
import { TestingModuleConfig } from "./types";
import { ComponentConstructor, Constructor } from "../core/types";

export class TestBedService {
  private fixtures: ComponentFixture<unknown>[] = [];

  configureTestingModule(config: TestingModuleConfig) {
    this.reset();

    // Register mock providers before module resolution
    const standardProviders: Constructor[] = [];
    for (const provider of config.providers || []) {
      if (typeof provider === 'object' && 'provide' in provider) {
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

  createComponent<T>(componentClass: Constructor<T>): ComponentFixture<T> {
    const selector = (componentClass as ComponentConstructor<T>).__selector;
    if (!selector) {
      throw new Error(
        `[yaf/testing] ${componentClass.name} has no __selector. Ensure yafPlugin() is enabled in vitest.config.ts.`
      );
    }
    const fixture = new ComponentFixture<T>(selector);
    this.fixtures.push(fixture);
    return fixture;
  }

  reset() {
    this.fixtures.forEach(f => f.destroy());
    this.fixtures = [];
    Injector.clear();
  }
}