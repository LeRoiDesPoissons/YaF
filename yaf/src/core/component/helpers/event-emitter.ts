export class EventEmitter<T = unknown> {
  constructor(public host?: HTMLElement, public eventName?: string) { }
  public emit(detail?: T) {
    if (this.host && this.eventName) {
      this.host.dispatchEvent(new CustomEvent(this.eventName, { detail, bubbles: true, composed: true }));
    }
  }
}