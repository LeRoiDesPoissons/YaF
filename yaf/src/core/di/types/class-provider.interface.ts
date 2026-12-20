import { Constructor } from "../../types";
import { ProviderToken } from "./provider-token.type";

export interface ClassProvider<T = unknown> {
  provide: ProviderToken<T>;
  useClass: Constructor<T>;
}
