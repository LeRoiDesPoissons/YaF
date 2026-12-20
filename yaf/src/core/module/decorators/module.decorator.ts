import { Constructor } from "../../types";
import { ModuleConstructor, ModuleMetadata } from "../types";

export function Module(meta: ModuleMetadata) {
  return function (target: Constructor) {
    (target as ModuleConstructor).__moduleMeta = meta;
  };
}