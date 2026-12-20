import { ComponentMeta } from "./component-meta.interface";

export interface TransformResult {
  isComponent: boolean;
  hasInjectable: boolean;
  className: string;
  meta: ComponentMeta;
  code: string;
  map?: unknown;
}
