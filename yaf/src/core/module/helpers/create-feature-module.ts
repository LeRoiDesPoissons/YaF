import { Constructor } from "../../types";
import { ModuleWithProviders } from "../types";

export function createFeatureModule(ngModule: Constructor, basePath: string): ModuleWithProviders {
  return { ngModule, basePath };
}