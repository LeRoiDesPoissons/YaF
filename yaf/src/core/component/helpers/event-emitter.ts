export class EventEmitter<T = any> {
  constructor(private host?: HTMLElement, private eventName?: string) { }
  public emit(detail?: T) {
    if (this.host && this.eventName) {
      this.host.dispatchEvent(new CustomEvent(this.eventName, { detail, bubbles: true, composed: true }));
    }
  }
}