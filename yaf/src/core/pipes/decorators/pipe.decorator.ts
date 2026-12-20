import { Constructor } from "../../types";
import { pipeRegistry } from "../pipe-registry";
import { PipeMetadata, PipeTransform } from "../types";

/**
 * Registers a custom template pipe (`{{ value | pipeName:arg1 }}`) in {@link pipeRegistry}.
 */
export function Pipe(meta: PipeMetadata) {
  return function (target: Constructor<PipeTransform>) {
    pipeRegistry.register(meta.name, new target());
  };
}
