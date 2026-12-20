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

  /**
   * Flushes YAF's microtask update queue so DOM bindings reflect recent state mutations.
   */
  public async whenStable(): Promise<void> {
    await new Promise<void>(resolve => queueMicrotask(() => resolve()));
    await new Promise<void>(resolve => setTimeout(resolve, 0));
  }

  public query<E extends Element = HTMLElement>(selector: string): E | null {
    return this.shadowRoot.querySelector<E>(selector);
  }

  public queryAll<E extends Element = HTMLElement>(selector: string): E[] {
    return Array.from(this.shadowRoot.querySelectorAll<E>(selector));
  }

  public destroy(): void {
    this.element.remove();
  }
}