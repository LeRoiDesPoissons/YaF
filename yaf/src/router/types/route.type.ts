import { Constructor } from "../../core/types";
import { RouteGuardResult } from "./route-guard-result.type";
import { RouteSnapshot } from "./route-snapshot.type";

export interface Route {
  path: string;
  component?: Constructor | string;
  redirectTo?: string;
  pathMatch?: 'full' | 'prefix';     
  loadComponent?: () => Promise<any>;
  loadModule?: () => Promise<any>;
  canActivate?: (to: RouteSnapshot) => RouteGuardResult;
  children?: Route[];
}