export interface ConnectableComponent {
  __triggerUpdate?: () => void;
  __registerCleanup?: (fn: () => void) => void;
  disconnectedCallback?: () => void;
}
