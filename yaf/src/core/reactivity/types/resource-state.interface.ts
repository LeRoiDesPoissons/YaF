export interface ResourceState<T> {
  readonly data: () => T | undefined;
  readonly loading: () => boolean;
  readonly error: () => unknown;
  reload(): Promise<void>;
  abort(): void;
}
