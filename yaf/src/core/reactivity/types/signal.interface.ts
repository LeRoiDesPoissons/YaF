import { ReadonlySignal } from "./readonly-signal.interface";

export interface Signal<T> extends ReadonlySignal<T> {
  set(next: T): void;
  update(updater: (prev: T) => T): void;
}
