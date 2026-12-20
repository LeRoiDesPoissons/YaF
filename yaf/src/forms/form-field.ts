import { ValidatorFn, ValidationErrors } from "./types";

/**
 * Reactive form control holding a typed value, synchronous validators, and `dirty`/`touched`/`errors` state.
 */
export class FormField<T = unknown> {
  private _value: T;
  private readonly _initialValue: T;
  private _validators: ValidatorFn[];
  private _listeners = new Set<(val: T) => void>();

  public touched = false;
  public dirty = false;
  public errors: ValidationErrors = null;

  constructor(initialValue: T, validators: ValidatorFn[] = []) {
    this._value = initialValue;
    this._initialValue = initialValue;
    this._validators = validators;
    this.validate();
  }

  public get value(): T {
    return this._value;
  }

  public set value(next: T) {
    this.setValue(next);
  }

  public get valid(): boolean {
    return this.errors === null;
  }

  public get invalid(): boolean {
    return this.errors !== null;
  }

  /** Updates the field value, marks it dirty, re-runs validators, and notifies listeners. */
  public setValue(next: T, emitEvent = true) {
    if (!Object.is(this._value, next)) {
      this._value = next;
      this.dirty = true;
      this.validate();
      if (emitEvent) {
        this._listeners.forEach(fn => fn(this._value));
      }
    }
  }

  /** Marks the field as touched and notifies listeners so validation errors can render. */
  public markAsTouched() {
    if (!this.touched) {
      this.touched = true;
      this._listeners.forEach(fn => fn(this._value));
    }
  }

  /** Resets the field to `value` (or its initial value), clears `dirty`/`touched`, and re-validates. */
  public reset(value: T = this._initialValue) {
    this._value = value;
    this.dirty = false;
    this.touched = false;
    this.validate();
    this._listeners.forEach(fn => fn(this._value));
  }

  public onChange(fn: (val: T) => void): () => void {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  private validate() {
    let merged: Record<string, unknown> | null = null;
    for (const validator of this._validators) {
      const err = validator(this._value);
      if (err) {
        merged = { ...(merged || {}), ...err };
      }
    }
    this.errors = merged;
  }
}
