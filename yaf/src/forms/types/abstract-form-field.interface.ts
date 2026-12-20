export interface AbstractFormField {
  readonly value: unknown;
  readonly valid: boolean;
  readonly invalid: boolean;
  readonly dirty: boolean;
  readonly touched: boolean;
  markAsTouched(): void;
  reset(value?: never): void;
  onChange(fn: () => void): () => void;
}
