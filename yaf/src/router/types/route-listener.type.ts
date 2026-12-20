import { RouteSnapshot } from "./route-snapshot.type";

export type RouteListener = (snapshot: RouteSnapshot) => void;
