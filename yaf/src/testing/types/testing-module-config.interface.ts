import { Constructor } from "../../core/types";

export interface TestingModuleConfig {
  declarations?: Constructor[];
  imports?: any[];
  providers?: (Constructor | { provide: Constructor; useValue: any })[];
}