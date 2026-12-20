export interface KeyedPoolEntry<T = never> {
  el: HTMLElement;
  update: (item: T) => void;
}
