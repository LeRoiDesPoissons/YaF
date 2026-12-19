import { Constructor } from "../../types";
import { ModuleMetadata } from "../types";

export function Module(meta: ModuleMetadata) {
  return function (target: Constructor) {
    (target as any).__moduleMeta = meta;
  };
}