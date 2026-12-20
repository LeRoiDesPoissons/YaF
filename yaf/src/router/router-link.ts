import { Router } from "./router";
import type { QueryParams } from "./types";

/**
 * Navigation link custom element (`<router-link>`) supporting `to`, `[query]`, `replace`, and `mergeQuery`.
 *
 * @example
 * ```html
 * <router-link to="/tasks" [query]="{ filter: 'active', page: 1 }">Active Tasks</router-link>
 * ```
 */
export class RouterLink extends HTMLElement {
  static get observedAttributes() {
    return ['to', 'query', 'replace', 'merge-query'];
  }

  private anchor: HTMLAnchorElement;
  private _query?: QueryParams;
  private _replace = false;
  private _mergeQuery = false;

  private handleClick = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    const to = this.getAttribute('to');
    if (to) {
      void Router.navigate(to, {
        query: this.resolvedQuery,
        replace: this.replace,
        mergeQuery: this.mergeQuery
      });
    }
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

  /** Target path (mirrors the `to` attribute). */
  public get to(): string {
    return this.getAttribute('to') || '';
  }

  public set to(value: string) {
    this.setAttribute('to', value ?? '');
  }

  /** Query parameters object bound via `[query]="{ key: value }"`. */
  public get query(): QueryParams | undefined {
    return this._query;
  }

  public set query(value: QueryParams | undefined) {
    this._query = value;
    this.updateHref();
  }

  /** Whether navigation replaces the current history entry instead of pushing. */
  public get replace(): boolean {
    return this._replace || this.hasAttribute('replace');
  }

  public set replace(value: boolean) {
    this._replace = Boolean(value);
  }

  /** Whether `query` is merged with existing URL query parameters. */
  public get mergeQuery(): boolean {
    return this._mergeQuery || this.hasAttribute('merge-query');
  }

  public set mergeQuery(value: boolean) {
    this._mergeQuery = Boolean(value);
    this.updateHref();
  }

  private get resolvedQuery(): QueryParams | undefined {
    if (this._query) return this._query;
    const attr = this.getAttribute('query');
    if (!attr) return undefined;
    try {
      const parsed = JSON.parse(attr);
      if (parsed && typeof parsed === 'object') return parsed as QueryParams;
    } catch {
      const params: QueryParams = {};
      new URLSearchParams(attr).forEach((v, k) => {
        params[k] = v;
      });
      return params;
    }
    return undefined;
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
    const to = this.getAttribute('to');
    if (!to) {
      this.anchor.setAttribute('href', '#');
      return;
    }
    const query = this.resolvedQuery;
    const href = query || this.mergeQuery ? Router.buildUrl(to, query, this.mergeQuery) : to;
    this.anchor.setAttribute('href', href);
  }
}
