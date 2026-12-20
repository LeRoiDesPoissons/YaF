import { ProviderToken } from "./provider-token.type";

export interface ValueProvider<T = unknown> {
  provide: ProviderToken<T>;
  useValue: T;
}
