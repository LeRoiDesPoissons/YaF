import { Router } from "./router";

// <router-link to="/todos/1">View Todo</router-link>
export class RouterLink extends HTMLElement {
  static get observedAttributes() { return ['to']; }
  private anchor: HTMLAnchorElement;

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
    this.anchor.addEventListener('click', (e) => {
      e.preventDefault();
      const to = this.getAttribute('to');
      if (to) Router.navigate(to);
    });
    Router.registerLink(this);
  }

  public disconnectedCallback() {
    Router.unregisterLink(this);
  }

  public attributeChangedCallback() {
    this.updateHref();
    this.syncActive(window.location.pathname);
  }

  public syncActive(currentPath: string) {
    const target = (this.getAttribute('to') || '').split('?')[0];
    const isExact = target === currentPath;
    const isPrefix = target !== '/' && currentPath.startsWith(target + '/');
    this.anchor.classList.toggle('active', isExact || isPrefix);
  }

  private updateHref() {
    this.anchor.setAttribute('href', this.getAttribute('to') || '#');
  }
}