import { RouteSnapshot } from "./route-snapshot.type";

export type RouteResolver<T = unknown> = (to: RouteSnapshot) => T | Promise<T>;
