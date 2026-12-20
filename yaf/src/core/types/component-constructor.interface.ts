import { Constructor } from "./constructor.type";

export interface ComponentConstructor<T = unknown> extends Constructor<T> {
  __selector?: string;
}
