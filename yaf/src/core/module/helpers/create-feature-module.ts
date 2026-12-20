import { Constructor } from "../../types";
import { ModuleWithProviders } from "../types";

/**
 * Wraps a feature `@Module()` with a route `basePath` prefix (typically returned from `static forChild(basePath)`).
 */
export function createFeatureModule(ngModule: Constructor, basePath: string): ModuleWithProviders {
  return { ngModule, basePath };
}