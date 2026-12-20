import { Route } from "../../../router";
import { Provider } from "../../di";
import { Constructor } from "../../types";
import { ModuleImport } from "./module-import.type";

export interface ModuleMetadata {
  declarations?: Constructor[];
  imports?: ModuleImport[];
  providers?: Provider[];
  routes?: Route[];
  bootstrap?: Constructor;
}