import { Constructor } from "../../types";

export interface ModuleWithProviders {
  ngModule: Constructor;
  basePath?: string;
}