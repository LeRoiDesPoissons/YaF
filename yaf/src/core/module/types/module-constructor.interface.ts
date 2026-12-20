import { Constructor } from "../../types";
import { ModuleMetadata } from "./module-metadata.interface";

export interface ModuleConstructor extends Constructor {
  __moduleMeta?: ModuleMetadata;
}
