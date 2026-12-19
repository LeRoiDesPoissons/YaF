export interface RouteSnapshot {
  path: string;
  params: Record<string, string>;
  query: Record<string, string>;
}