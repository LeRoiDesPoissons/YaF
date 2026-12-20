import { Constructor } from "../../types";
import { ModuleConstructor, ModuleMetadata } from "../types";

/**
 * Declares a YAF module grouping components (`declarations`), services (`providers`), `imports`, `routes`, and optional `bootstrap` component.
 */
export function Module(meta: ModuleMetadata) {
  return function (target: Constructor) {
    (target as ModuleConstructor).__moduleMeta = meta;
  };
}