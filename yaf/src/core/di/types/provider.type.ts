import { Constructor } from "../../types";
import { ClassProvider } from "./class-provider.interface";
import { FactoryProvider } from "./factory-provider.interface";
import { ValueProvider } from "./value-provider.interface";

export type Provider<T = unknown> =
  | Constructor<T>
  | ValueProvider<T>
  | ClassProvider<T>
  | FactoryProvider<T>;
