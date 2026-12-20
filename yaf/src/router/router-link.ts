import { Router } from "./router";

export class RouterLink extends HTMLElement {
  static get observedAttributes() { return ['to']; }
  private anchor: HTMLAnchorElement;
  private handleClick = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    const to = this.getAttribute('to');
    if (to) Router.navigate(to);
  };

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        a { color: inherit; text-decoration: none; cursor: pointer; }
        a.active { font-weight: bold; text-decoration: underline; }
      </style>
      <a part="link"><slot></slot></a>
    `;
    this.anchor = root.querySelector('a')!;
  }

  public connectedCallback() {
    this.updateHref();
    this.anchor.addEventListener('click', this.handleClick);
    Router.registerLink(this);
  }

  public disconnectedCallback() {
    this.anchor.removeEventListener('click', this.handleClick);
    Router.unregisterLink(this);
  }

  public attributeChangedCallback() {
    this.updateHref();
    this.syncActive(window.location.pathname);
  }

  public syncActive(currentPath: string) {
    const rawTarget = (this.getAttribute('to') || '').split('?')[0];
    const target = rawTarget.length > 1 ? rawTarget.replace(/\/$/, '') : rawTarget;
    const normalizedCurrent = currentPath.length > 1 ? currentPath.replace(/\/$/, '') : currentPath;
    const isExact = target === normalizedCurrent;
    const isPrefix = target !== '/' && target !== '' && normalizedCurrent.startsWith(target + '/');
    this.anchor.classList.toggle('active', isExact || isPrefix);
  }

  private updateHref() {
    this.anchor.setAttribute('href', this.getAttribute('to') || '#');
  }
}
