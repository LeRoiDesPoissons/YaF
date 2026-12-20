import { ValidationErrors, ValidatorFn } from "./types";

export const Validators = {
  required(value: unknown): ValidationErrors {
    const isEmpty =
      value === null ||
      value === undefined ||
      (typeof value === 'string' && value.trim() === '') ||
      (Array.isArray(value) && value.length === 0);
    return isEmpty ? { required: true } : null;
  },

  minLength(min: number): ValidatorFn {
    return (value: unknown) => {
      if (!value) return null;
      return String(value).length < min
        ? { minLength: { requiredLength: min, actualLength: String(value).length } }
        : null;
    };
  },

  maxLength(max: number): ValidatorFn {
    return (value: unknown) => {
      if (!value) return null;
      return String(value).length > max
        ? { maxLength: { requiredLength: max, actualLength: String(value).length } }
        : null;
    };
  },

  pattern(regex: RegExp): ValidatorFn {
    return (value: unknown) => {
      if (!value) return null;
      return regex.test(String(value)) ? null : { pattern: { requiredPattern: regex.toString() } };
    };
  },

  email(value: unknown): ValidationErrors {
    if (!value) return null;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value)) ? null : { email: true };
  }
};