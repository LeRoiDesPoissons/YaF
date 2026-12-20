import { Constructor } from "../../types";
import { pipeRegistry } from "../pipe-registry";
import { PipeMetadata, PipeTransform } from "../types";

export function Pipe(meta: PipeMetadata) {
  return function (target: Constructor<PipeTransform>) {
    pipeRegistry.register(meta.name, new target());
  };
}
