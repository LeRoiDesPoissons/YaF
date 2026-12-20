import { Constructor } from "../../core/types";
import { RouteGuardResult } from "./route-guard-result.type";
import { RouteResolver } from "./route-resolver.type";
import { RouteSnapshot } from "./route-snapshot.type";

/**
 * Configuration object for a single route in `Router` or `@Module({ routes })`.
 */
export interface Route {
  /**
   * URL path pattern supporting `:param` segments and `*` wildcard.
   * @example `'/:id'`
   */
  path: string;
  /**
   * Optional document title applied when this route is active.
   * @example `'Task Detail'`
   */
  title?: string;
  /**
   * Component class (or custom element selector) rendered into `<router-outlet>`.
   * @example `TaskDetailComponent`
   */
  component?: Constructor | string;
  /**
   * Target path to redirect to when this route matches (supports `:param` interpolation).
   * @example `'/'`
   */
  redirectTo?: string;
  /**
   * Matching strategy: `'full'` (default for leaf routes) or `'prefix'`.
   */
  pathMatch?: 'full' | 'prefix';
  /**
   * Lazy component loader returning a component class or module with a `default` export.
   * @example `() => import('./detail.component').then(m => m.DetailComponent)`
   */
  loadComponent?: () => Promise<unknown>;
  /**
   * Lazy feature module loader returning a module exporting a `@Module()` class or `forChild()` wrapper.
   * @example `() => import('./admin/admin.module')`
   */
  loadModule?: () => Promise<Record<string, unknown>>;
  /**
   * Guard evaluated before activating the route; return `true` to allow, `false` to block, or a redirect path string.
   * @example `(to) => /^\d+$/.test(to.params.id) || '/'`
   */
  canActivate?: (to: RouteSnapshot) => RouteGuardResult;
  /**
   * Guard evaluated before leaving the current route; receives the active component proxy and current snapshot.
   * @example `(comp) => !comp.hasUnsavedChanges`
   */
  canDeactivate?: (component: unknown, current: RouteSnapshot) => RouteGuardResult;
  /**
   * Map of async data resolvers executed before activation; resolved values are stored on `Router.current.data` and bound to matching `@Prop()`s.
   * @example `{ task: (to) => api.getTaskById(to.params.id) }`
   */
  resolve?: Record<string, RouteResolver>;
  /**
   * Nested child routes rendered into a child `<router-outlet>`.
   */
  children?: Route[];
}
