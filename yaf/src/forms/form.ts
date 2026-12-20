import { FieldsMap, FormValue } from "./types";

/**
 * Reactive form group aggregating a map of {@link FormField} controls with combined validity, dirty, and touched state.
 */
export class Form<T extends FieldsMap = FieldsMap> {
  private _listeners = new Set<(val: FormValue<T>) => void>();

  constructor(public readonly controls: T) {
    for (const ctrl of Object.values(controls)) {
      ctrl.onChange(() => {
        this._listeners.forEach(fn => fn(this.value));
      });
    }
  }

  public get value(): FormValue<T> {
    const result: Record<string, unknown> = {};
    for (const [key, ctrl] of Object.entries(this.controls)) {
      result[key] = ctrl.value;
    }
    return result as FormValue<T>;
  }

  public get valid(): boolean {
    return Object.values(this.controls).every(c => c.valid);
  }

  public get invalid(): boolean {
    return !this.valid;
  }

  public get dirty(): boolean {
    return Object.values(this.controls).some(c => c.dirty);
  }

  public get touched(): boolean {
    return Object.values(this.controls).some(c => c.touched);
  }

  public get<K extends keyof T>(name: K): T[K] {
    return this.controls[name];
  }

  /** Marks every control in the form as touched and notifies bound templates. */
  public markAllAsTouched() {
    Object.values(this.controls).forEach(c => c.markAsTouched());
  }

  /** Resets all controls to their initial values (or provided overrides) and clears dirty/touched flags. */
  public reset(values: Partial<FormValue<T>> = {}) {
    const record = values as Record<string, never>;
    for (const [key, ctrl] of Object.entries(this.controls)) {
      if (key in values) {
        ctrl.reset(record[key]);
      } else {
        ctrl.reset();
      }
    }
  }

  public onChange(fn: (val: FormValue<T>) => void): () => void {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }
}
