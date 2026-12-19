import { Route } from "../../../router";
import { Constructor } from "../../types";
import { ModuleImport } from "./module-import.type";

export interface ModuleMetadata {
  declarations?: Constructor[];
  imports?: ModuleImport[];
  providers?: Constructor[];
  routes?: Route[];
  bootstrap?: Constructor;
}