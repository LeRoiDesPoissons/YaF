import { Provider } from "../../core/di";
import { ModuleImport } from "../../core/module";
import { Constructor } from "../../core/types";

export interface TestingModuleConfig {
  declarations?: Constructor[];
  imports?: ModuleImport[];
  providers?: Provider[];
}
