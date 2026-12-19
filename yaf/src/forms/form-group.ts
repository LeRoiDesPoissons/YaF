import { ControlsMap, FormGroupValue } from "./types";

export class FormGroup<T extends ControlsMap = ControlsMap> {
  private _listeners = new Set<(val: FormGroupValue<T>) => void>();

  constructor(public readonly controls: T) {
    for (const ctrl of Object.values(controls)) {
      ctrl.onChange(() => {
        this._listeners.forEach(fn => fn(this.value));
      });
    }
  }

  public get value(): FormGroupValue<T> {
    const result: any = {};
    for (const [key, ctrl] of Object.entries(this.controls)) {
      result[key] = ctrl.value;
    }
    return result;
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

  public markAllAsTouched() {
    Object.values(this.controls).forEach(c => c.markAsTouched());
  }

  public reset(values: Partial<FormGroupValue<T>> = {}) {
    for (const [key, ctrl] of Object.entries(this.controls)) {
      ctrl.reset((values as any)[key] ?? '');
    }
  }

  public onChange(fn: (val: FormGroupValue<T>) => void): () => void {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }
}