import { Provider } from "../../core/di";
import { ModuleImport } from "../../core/module";
import { Constructor } from "../../core/types";

/**
 * Configuration passed to `TestHarness.configureTestingModule()`.
 */
export interface TestingModuleConfig {
  /**
   * `@Component()` classes declared for the test.
   * @example `[TaskListComponent, TaskCardComponent]`
   */
  declarations?: Constructor[];
  /**
   * `@Module()` classes or `forChild()` wrappers imported for the test.
   */
  imports?: ModuleImport[];
  /**
   * Real services or mock provider overrides (`useValue`, `useClass`, `useFactory`).
   * @example `[{ provide: TaskApiService, useValue: mockApi }, TasksStore]`
   */
  providers?: Provider[];
}
