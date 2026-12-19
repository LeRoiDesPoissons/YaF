import { Route } from "./route.type";

export interface MatchedRouteLevel {
  route: Route;
  params: Record<string, string>;
}