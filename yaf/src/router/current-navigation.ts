import { Injectable } from "../core/di";
import { Router } from "./router";
import type { RouteListener, RouteSnapshot } from "./types";

/**
 * Injectable service providing reactive access to the active navigation's `params`, `query`, and `data`
 * without requiring `@Prop()` bindings.
 *
 * Reading `nav.query`, `nav.params`, `nav.data`, or `nav.snapshot` inside a component
 * template or `effect()` automatically subscribes to route and query-param updates.
 *
 * @example
 * ```ts
 * @Component({ selector: 'app-tasks', templateUrl: './tasks.component.html' })
 * export class TasksComponent {
 *   constructor(public nav: CurrentNavigation) {}
 *
 *   get filter() {
 *     return this.nav.getQuery('filter') ?? 'all';
 *   }
 * }
 * ```
 */
@Injectable()
export class CurrentNavigation {
  /** Reactive snapshot of the current navigation. */
  public get snapshot(): RouteSnapshot {
    return Router.current;
  }

  /** Reactive map of matched `:param` route segments. */
  public get params(): Record<string, string> {
    return Router.current.params;
  }

  /** Reactive map of current URL query string parameters. */
  public get query(): Record<string, string> {
    return Router.current.query;
  }

  /** Reactive map of resolved route `data`. */
  public get data(): Record<string, unknown> {
    return Router.current.data ?? {};
  }

  /** Returns a single route parameter by name (reactively tracked). */
  public getParam(key: string): string | undefined {
    return Router.current.params[key];
  }

  /** Returns a single query parameter by name (reactively tracked). */
  public getQuery(key: string): string | undefined {
    return Router.current.query[key];
  }

  /** Subscribes to route and query-param changes; returns an unsubscribe function. */
  public subscribe(listener: RouteListener): () => void {
    return Router.subscribe(listener);
  }
}
