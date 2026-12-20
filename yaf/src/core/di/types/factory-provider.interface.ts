import { ProviderToken } from "./provider-token.type";

export interface FactoryProvider<T = unknown> {
  provide: ProviderToken<T>;
  useFactory: (...deps: never[]) => T;
  deps?: ProviderToken[];
}
