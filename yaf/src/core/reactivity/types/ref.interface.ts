import { ReadonlyRef } from "./readonly-ref.interface";

export interface Ref<T> extends ReadonlyRef<T> {
  set(next: T): void;
  update(updater: (prev: T) => T): void;
}
