import { FormControl } from "../form-control";
import { ControlsMap } from "./controls-map.type";

export type FormGroupValue<T extends ControlsMap> = {
  [K in keyof T]: T[K] extends FormControl<infer V> ? V : unknown;
};