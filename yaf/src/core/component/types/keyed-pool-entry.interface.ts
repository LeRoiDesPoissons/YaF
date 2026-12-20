export interface KeyedPoolEntry<T = never> {
  el: HTMLElement;
  update: (item: T, index: number) => void;
}
