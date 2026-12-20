/**
 * Dispatches composed, bubbling `CustomEvent` instances from a component host element.
 *
 * @typeParam T Payload type passed to `event.detail`.
 */
export class Emitter<T = unknown> {
  constructor(public host?: HTMLElement, public eventName?: string) {}

  /**
   * Emits a `CustomEvent` with the optional `detail` payload.
   */
  public emit(detail?: T) {
    if (this.host && this.eventName) {
      this.host.dispatchEvent(new CustomEvent(this.eventName, { detail, bubbles: true, composed: true }));
    }
  }
}
