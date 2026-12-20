import { Route } from "../../../router";
import { Provider } from "../../di";
import { Constructor } from "../../types";
import { ModuleImport } from "./module-import.type";

/**
 * Metadata passed to `@Module({ ... })`.
 */
export interface ModuleMetadata {
  /**
   * `@Component()` classes belonging to this module.
   * @example `[AppComponent, TaskCardComponent]`
   */
  declarations?: Constructor[];
  /**
   * Feature modules or `Module.forChild('/prefix')` wrappers imported by this module.
   * @example `[TasksModule.forChild('/tasks')]`
   */
  imports?: ModuleImport[];
  /**
   * Services, stores, or `{ provide, useValue | useClass | useFactory }` DI providers.
   * @example `[TaskApiService, { provide: API_URL, useValue: '/api' }]`
   */
  providers?: Provider[];
  /**
   * Route definitions registered by this module (automatically prefixed when imported via `forChild`).
   * @example `[{ path: '/', component: TaskListComponent }]`
   */
  routes?: Route[];
  /**
   * Root `@Component()` class mounted by `bootstrapModule()`.
   * @example `AppComponent`
   */
  bootstrap?: Constructor;
}
