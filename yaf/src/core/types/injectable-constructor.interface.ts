import { Constructor } from "./constructor.type";

export interface InjectableConstructor<T = unknown> extends Constructor<T> {
  __inject?: Constructor[];
}
