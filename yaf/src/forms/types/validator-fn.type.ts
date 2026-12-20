import { ValidationErrors } from "./validation-errors.type";

export type ValidatorFn = (value: unknown) => ValidationErrors;