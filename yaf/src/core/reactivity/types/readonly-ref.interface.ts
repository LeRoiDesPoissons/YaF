export interface ReadonlyRef<T> {
  (): T;
  readonly value: T;
}
