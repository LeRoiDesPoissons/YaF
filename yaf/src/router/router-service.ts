import { ModuleConstructor, ModuleWithProviders, registerModule } from "../core/module";
import { ref } from "../core/reactivity";
import { ComponentConstructor, Constructor } from "../core/types";
import { RouterLink } from "./router-link";
import { RouterOutlet } from "./router-outlet";
import type { MatchedRouteLevel, NavigateOptions, QueryParams, Route, RouteListener, RouteSnapshot } from "./types";

const PROTECTED_ELEMENT_PROPS = new Set([
  'style', 'className', 'innerHTML', 'outerHTML', 'tagName', 'slot', 'hidden', 'dir', 'lang', 'title'
]);

/**
 * Client-side history router supporting nested `<router-outlet>` views, `:params`,
 * `redirectTo`, `canActivate`/`canDeactivate` guards, `resolve` data loaders, and lazy loading.
 */
export class RouterService {
  private routes: Route[] = [];
  private outlets = new Set<RouterOutlet>();
  private links = new Set<RouterLink>();
  private listeners = new Set<RouteListener>();
  private activeChain: MatchedRouteLevel[] = [];
  private isStarted = false;
  private navigationId = 0;
  private currentRef = ref<RouteSnapshot>({ path: '/', params: {}, query: {}, data: {} });

  /** Reactive snapshot of the current route (`path`, `params`, `query`, `data`). */
  public get current(): RouteSnapshot {
    return this.currentRef();
  }

  public set current(next: RouteSnapshot) {
    this.currentRef.set(next);
  }

  /** Clears all registered routes and resets active navigation state (used by `TestHarness.reset()`). */
  public reset(): void {
    this.routes = [];
    this.activeChain = [];
    this.navigationId = 0;
    this.currentRef.set({ path: '/', params: {}, query: {}, data: {} });
  }

  /** Subscribes to route snapshot changes; immediately invokes `listener` with the current snapshot. */
  public subscribe(listener: RouteListener): () => void {
    this.listeners.add(listener);
    listener(this.current);
    return () => this.listeners.delete(listener);
  }

  /** Appends route definitions to the router and re-resolves the current URL if already started. */
  public addRoutes(routes: Route[]) {
    this.routes.push(...routes);
    if (this.isStarted) {
      void this.resolveLocation();
    }
  }

  public registerRoutes(routes: Route[]) {
    this.routes = [...routes];
    this.init();
  }

  public init() {
    if (!this.isStarted) {
      this.isStarted = true;
      window.addEventListener('popstate', () => {
        void this.handlePopState();
      });
    }
    void this.resolveLocation();
  }

  private async handlePopState() {
    const canLeave = await this.runDeactivateGuards();
    if (!canLeave) return;
    await this.resolveLocation();
  }

  public registerOutlet(outlet: RouterOutlet) {
    this.outlets.add(outlet);
    this.renderOutlet(outlet);
  }

  public unregisterOutlet(outlet: RouterOutlet) {
    this.outlets.delete(outlet);
  }

  public registerLink(link: RouterLink) {
    this.links.add(link);
    link.syncActive(this.current.path);
  }

  public unregisterLink(link: RouterLink) {
    this.links.delete(link);
  }

  public joinPaths(base: string, segment: string): string {
    if (!segment || segment === '/') return base || '/';
    const cleanBase = base === '/' ? '' : base.replace(/\/$/, '');
    const cleanSeg = segment.startsWith('/') ? segment : `/${segment}`;
    return `${cleanBase}${cleanSeg}`;
  }

  private async runDeactivateGuards(): Promise<boolean> {
    for (let i = this.activeChain.length - 1; i >= 0; i--) {
      const guard = this.activeChain[i].route.canDeactivate;
      if (guard) {
        const outlet = Array.from(this.outlets).find(o => o.depth === i);
        const child = outlet?.firstElementChild as (Element & { __proxy?: unknown }) | null;
        const activeComponent = child?.__proxy ?? child ?? null;
        const verdict = await guard(activeComponent, this.current);
        if (verdict === false) return false;
        if (typeof verdict === 'string') {
          await this.navigate(verdict, true);
          return false;
        }
      }
    }
    return true;
  }

  /** Builds a relative URL string by applying optional `query` parameters (with optional merge against current URL). */
  public buildUrl(to: string, query?: QueryParams, mergeQuery = false): string {
    const baseOrigin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost';
    const url = new URL(to, baseOrigin);

    if (mergeQuery && typeof window !== 'undefined') {
      const existing = new URLSearchParams(window.location.search);
      existing.forEach((value, key) => {
        if (!url.searchParams.has(key)) {
          url.searchParams.set(key, value);
        }
      });
    }

    if (query) {
      for (const [key, val] of Object.entries(query)) {
        if (val === null || val === undefined) {
          url.searchParams.delete(key);
        } else {
          url.searchParams.set(key, String(val));
        }
      }
    }

    return `${url.pathname}${url.search}${url.hash}`;
  }

  /**
   * Navigates to `to`, running `canDeactivate`, `canActivate`, and `resolve` before updating browser history.
   *
   * @param to Target path (may include inline query string).
   * @param optionsOrReplace Either a `replace` boolean or {@link NavigateOptions} with `query`, `replace`, and `mergeQuery`.
   * @example
   * ```ts
   * Router.navigate('/tasks', { query: { filter: 'active', page: 2 } });
   * ```
   */
  public async navigate(to: string, optionsOrReplace: boolean | NavigateOptions = false) {
    const options: NavigateOptions =
      typeof optionsOrReplace === 'boolean' ? { replace: optionsOrReplace } : optionsOrReplace;
    const targetUrl =
      options.query || options.mergeQuery
        ? this.buildUrl(to, options.query, options.mergeQuery)
        : to;

    if (targetUrl === window.location.pathname + window.location.search) return;

    const canLeave = await this.runDeactivateGuards();
    if (!canLeave) return;

    await this.resolveLocation({
      targetUrl,
      historyMode: options.replace ? 'replace' : 'push',
      scrollToTop: true
    });
  }

  private async resolveLocation(options?: {
    targetUrl?: string;
    historyMode?: 'push' | 'replace' | 'none';
    scrollToTop?: boolean;
  }) {
    const navId = ++this.navigationId;
    const historyMode = options?.historyMode ?? 'none';
    const scrollToTop = options?.scrollToTop ?? false;

    const url = options?.targetUrl
      ? new URL(options.targetUrl, window.location.origin)
      : new URL(window.location.href);
    const pathname = url.pathname;
    const query = Object.fromEntries(url.searchParams.entries());
    const chain = this.matchRouteTree(pathname, this.routes);

    if (!chain || chain.length === 0) return;

    const redirectLevel = chain.find(lvl => Boolean(lvl.route.redirectTo));
    if (redirectLevel && redirectLevel.route.redirectTo) {
      const target = redirectLevel.route.redirectTo.replace(
        /:([a-zA-Z0-9_]+)/g,
        (_, key) => redirectLevel.params[key] ?? ''
      );
      if (target === pathname + url.search) return;
      await this.resolveLocation({
        targetUrl: target,
        historyMode: 'replace',
        scrollToTop
      });
      return;
    }

    const mergedParams = chain.reduce((acc, lvl) => ({ ...acc, ...lvl.params }), {});
    const snapshot: RouteSnapshot = { path: pathname, params: mergedParams, query, data: {} };

    for (const level of chain) {
      if (level.route.canActivate) {
        const verdict = await level.route.canActivate(snapshot);
        if (navId !== this.navigationId) return;
        if (verdict === false) return;
        if (typeof verdict === 'string') {
          await this.resolveLocation({
            targetUrl: verdict,
            historyMode: 'replace',
            scrollToTop
          });
          return;
        }
      }
      if (level.route.loadComponent) {
        const loaded = await level.route.loadComponent();
        if (navId !== this.navigationId) return;
        if (!level.route.component && loaded) {
          if (typeof loaded === 'function' || typeof loaded === 'string') {
            level.route.component = loaded as Constructor | string;
          } else if (typeof loaded === 'object' && 'default' in (loaded as Record<string, unknown>)) {
            level.route.component = (loaded as { default: Constructor | string }).default;
          }
        }
      }
      if (level.route.resolve) {
        const resolvedData: Record<string, unknown> = {};
        for (const [key, resolver] of Object.entries(level.route.resolve)) {
          resolvedData[key] = await resolver(snapshot);
          if (navId !== this.navigationId) return;
        }
        snapshot.data = { ...snapshot.data, ...resolvedData };
      }
    }

    const lazyLevel = chain.find(lvl => lvl.route.loadModule && !lvl.route.children);
    if (lazyLevel && lazyLevel.route.loadModule) {
      const modExports = await lazyLevel.route.loadModule();
      if (navId !== this.navigationId) return;
      const ModOrWrapper: Constructor | ModuleWithProviders | undefined =
        (modExports.default as Constructor | ModuleWithProviders | undefined) ||
        (Object.values(modExports).find((exp: unknown) => {
          if (typeof exp === 'function') {
            return Boolean((exp as ModuleConstructor).__moduleMeta);
          }
          if (typeof exp === 'object' && exp !== null) {
            const candidate = exp as Partial<ModuleWithProviders>;
            return Boolean(candidate.ngModule && candidate.basePath !== undefined);
          }
          return false;
        }) as Constructor | ModuleWithProviders | undefined);

      if (ModOrWrapper) {
        const rawMod = 'ngModule' in ModOrWrapper ? ModOrWrapper.ngModule : ModOrWrapper;
        const extraBase = 'ngModule' in ModOrWrapper ? ModOrWrapper.basePath || '' : '';
        const prefix = this.joinPaths(lazyLevel.route.path, extraBase);

        const subMeta = (rawMod as ModuleConstructor).__moduleMeta;
        if (subMeta) {
          const prefixedRoutes: Route[] = (subMeta.routes || []).map((r: Route) => ({
            ...r,
            path: this.joinPaths(prefix, r.path)
          }));
          subMeta.routes = [];
          registerModule(ModOrWrapper);
          const lazyIdx = this.routes.indexOf(lazyLevel.route);
          if (lazyIdx !== -1) {
            this.routes.splice(lazyIdx, 1, ...prefixedRoutes);
          } else {
            this.routes.push(...prefixedRoutes);
          }
          lazyLevel.route.loadModule = undefined;
          await this.resolveLocation(options);
          return;
        }
      }
    }

    if (historyMode === 'push' && options?.targetUrl) {
      window.history.pushState({}, '', options.targetUrl);
    } else if (historyMode === 'replace' && options?.targetUrl) {
      window.history.replaceState({}, '', options.targetUrl);
    }

    this.current = snapshot;
    this.activeChain = chain;

    const titleLevel = [...chain].reverse().find(lvl => Boolean(lvl.route.title));
    if (titleLevel?.route.title && typeof document !== 'undefined') {
      document.title = titleLevel.route.title;
    }

    this.links.forEach(link => link.syncActive(pathname));
    const sortedOutlets = Array.from(this.outlets).sort((a, b) => a.depth - b.depth);
    sortedOutlets.forEach(outlet => this.renderOutlet(outlet));
    this.listeners.forEach(listener => listener(this.current));

    if (scrollToTop && typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo(0, 0);
    }
  }

  private matchRouteTree(
    pathname: string,
    routes: Route[],
    parentPath = ''
  ): MatchedRouteLevel[] | null {
    for (const route of routes) {
      if (route.path === '*') continue;

      const fullPattern = this.joinPaths(parentPath, route.path);
      const paramNames: string[] = [];
      const escapedPattern = fullPattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regexStr = escapedPattern.replace(/:([a-zA-Z0-9_]+)/g, (_, name) => {
        paramNames.push(name);
        return '([^/]+)';
      });

      const hasChildren = Boolean(route.children && route.children.length > 0);
      const isLazyModule = Boolean(route.loadModule);
      const isPrefixMatch =
        hasChildren || isLazyModule || route.pathMatch === 'prefix';

      const normalizedPattern = regexStr === '/' ? '/' : regexStr.replace(/\/$/, '');
      const suffix = isPrefixMatch ? '(?:/.*)?$' : '/?$';
      const match = pathname.match(new RegExp(`^${normalizedPattern}${suffix}`));

      if (match) {
        const params: Record<string, string> = {};
        paramNames.forEach((name, idx) => {
          params[name] = decodeURIComponent(match[idx + 1]);
        });

        const currentLevel: MatchedRouteLevel = { route, params };

        if (hasChildren) {
          const childChain = this.matchRouteTree(pathname, route.children!, fullPattern);
          if (childChain) {
            return route.component ? [currentLevel, ...childChain] : childChain;
          }
        } else {
          return [currentLevel];
        }
      }
    }

    const wildcard = routes.find(r => r.path === '*');
    return wildcard ? [{ route: wildcard, params: {} }] : null;
  }

  private assignRouteProps(el: Element, values: Record<string, unknown>) {
    const proto = Object.getPrototypeOf(el);
    const target = el as unknown as Record<string, unknown>;
    for (const [key, val] of Object.entries(values)) {
      if (PROTECTED_ELEMENT_PROPS.has(key)) {
        const desc = Object.getOwnPropertyDescriptor(proto, key);
        if (!desc?.set) continue;
      }
      target[key] = val;
    }
  }

  private renderOutlet(outlet: RouterOutlet) {
    const level = this.activeChain[outlet.depth];
    const comp = level?.route.component;
    const tag = typeof comp === 'function' ? (comp as ComponentConstructor).__selector : comp;

    if (!tag) {
      outlet.innerHTML = '';
      outlet.currentTag = '';
      return;
    }

    const routeProps = { ...(this.current.data || {}), ...this.current.params };

    if (outlet.currentTag === tag && outlet.firstElementChild) {
      this.assignRouteProps(outlet.firstElementChild, routeProps);
      return;
    }

    const el = document.createElement(tag);
    this.assignRouteProps(el, routeProps);
    outlet.innerHTML = '';
    outlet.appendChild(el);
    outlet.currentTag = tag;
  }
}
