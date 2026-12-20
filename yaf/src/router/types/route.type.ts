import { Constructor } from "../../core/types";
import { RouteGuardResult } from "./route-guard-result.type";
import { RouteResolver } from "./route-resolver.type";
import { RouteSnapshot } from "./route-snapshot.type";

export interface Route {
  path: string;
  title?: string;
  component?: Constructor | string;
  redirectTo?: string;
  pathMatch?: 'full' | 'prefix';
  loadComponent?: () => Promise<unknown>;
  loadModule?: () => Promise<Record<string, unknown>>;
  canActivate?: (to: RouteSnapshot) => RouteGuardResult;
  canDeactivate?: (component: unknown, current: RouteSnapshot) => RouteGuardResult;
  resolve?: Record<string, RouteResolver>;
  children?: Route[];
}