import { Constructor } from "../../types";
import { InjectionToken } from "../injection-token";

export type ProviderToken<T = unknown> = Constructor<T> | InjectionToken<T>;
