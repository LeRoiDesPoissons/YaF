import { FormField } from "../form-field";
import { FieldsMap } from "./fields-map.type";

export type FormValue<T extends FieldsMap> = {
  [K in keyof T]: T[K] extends FormField<infer V> ? V : unknown;
};
