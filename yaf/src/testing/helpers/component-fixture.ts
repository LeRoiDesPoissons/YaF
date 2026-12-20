/**
 * Wrapper around a mounted component instance for querying its Shadow DOM and awaiting reactive updates in tests.
 */
export class ComponentFixture<T> {
  public readonly element: HTMLElement;
  public readonly componentInstance: T;
  public readonly shadowRoot: ShadowRoot;

  constructor(selector: string) {
    this.element = document.createElement(selector);
    document.body.appendChild(this.element);
    this.componentInstance = (this.element as HTMLElement & { __proxy: T }).__proxy;
    this.shadowRoot = this.element.shadowRoot!;
  }


  /** Waits for pending microtask and macrotask updates to flush. */
  public async whenStable(): Promise<void> {
    await new Promise<void>(resolve => queueMicrotask(() => resolve()));
    await new Promise<void>(resolve => setTimeout(resolve, 0));
  }

  /** Queries the first matching element inside the component's Shadow DOM. */
  public query<E extends Element = HTMLElement>(selector: string): E | null {
    return this.shadowRoot.querySelector<E>(selector);
  }

  /** Queries all matching elements inside the component's Shadow DOM. */
  public queryAll<E extends Element = HTMLElement>(selector: string): E[] {
    return Array.from(this.shadowRoot.querySelectorAll<E>(selector));
  }

  /** Removes the component element from the document, triggering `disconnectedCallback()`. */
  public destroy(): void {
    this.element.remove();
  }
}