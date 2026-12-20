export interface ReadonlySignal<T> {
  (): T;
  readonly value: T;
}
