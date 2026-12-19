import { ModuleWithProviders, registerModule } from "../core/module";
import { Constructor } from "../core/types";
import { RouterLink } from "./router-link";
import { RouterOutlet } from "./router-outlet";
import type { MatchedRouteLevel, Route, RouteSnapshot } from "./types";

export class RouterService {
  private routes: Route[] = [];
  private outlets = new Set<RouterOutlet>();
  private links = new Set<RouterLink>();
  private activeChain: MatchedRouteLevel[] = [];
  private isStarted = false;
  public current: RouteSnapshot = { path: '/', params: {}, query: {} };

  public addRoutes(routes: Route[]) {
    this.routes.push(...routes);
    if (this.isStarted) {
      this.resolveLocation();
    }
  }

  public registerRoutes(routes: Route[]) {
    this.routes = [...routes];
    this.init();
  }

  public init() {
    if (!this.isStarted) {
      this.isStarted = true;
      window.addEventListener('popstate', () => this.resolveLocation());
    }
    this.resolveLocation();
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

  public async navigate(to: string, replace = false) {
    if (to === window.location.pathname + window.location.search) return;
    if (replace) {
      window.history.replaceState({}, '', to);
    } else {
      window.history.pushState({}, '', to);
    }
    await this.resolveLocation();
  }

  private async resolveLocation() {
    const pathname = window.location.pathname;
    const query = Object.fromEntries(new URLSearchParams(window.location.search).entries());
    const chain = this.matchRouteTree(pathname, this.routes);

    if (!chain || chain.length === 0) return;

    // 1. Handle declarative `redirectTo` on any matched level
    const redirectLevel = chain.find(lvl => Boolean(lvl.route.redirectTo));
    if (redirectLevel && redirectLevel.route.redirectTo) {
      // Interpolate any matched params in redirectTo (e.g. '/items/:id')
      const target = redirectLevel.route.redirectTo.replace(
        /:([a-zA-Z0-9_]+)/g,
        (_, key) => redirectLevel.params[key] ?? ''
      );
      await this.navigate(target, true);
      return;
    }

    const mergedParams = chain.reduce((acc, lvl) => ({ ...acc, ...lvl.params }), {});
    const snapshot: RouteSnapshot = { path: pathname, params: mergedParams, query };

    // 2. Run route guards from parent -> child
    for (const level of chain) {
      if (level.route.canActivate) {
        const verdict = await level.route.canActivate(snapshot);
        if (verdict === false) return;
        if (typeof verdict === 'string') {
          await this.navigate(verdict, true);
          return;
        }
      }
      if (level.route.loadComponent) {
        await level.route.loadComponent();
      }
    }

    // 3. Handle lazy-loaded feature modules (`loadModule`)
    const lazyLevel = chain.find(lvl => lvl.route.loadModule && !lvl.route.children);
    if (lazyLevel && lazyLevel.route.loadModule) {
      const modExports = await lazyLevel.route.loadModule();
      const ModOrWrapper: Constructor | ModuleWithProviders | undefined =
        modExports.default ||
        Object.values(modExports).find(
          (exp: any) => exp?.__moduleMeta || (exp?.ngModule && exp?.basePath !== undefined)
        );

      if (ModOrWrapper) {
        const rawMod = 'ngModule' in ModOrWrapper ? ModOrWrapper.ngModule : ModOrWrapper;
        const extraBase = 'ngModule' in ModOrWrapper ? ModOrWrapper.basePath || '' : '';
        const prefix = this.joinPaths(lazyLevel.route.path, extraBase);

        const subMeta = (rawMod as any).__moduleMeta;
        const prefixedRoutes: Route[] = (subMeta.routes || []).map((r: Route) => ({
          ...r,
          path: this.joinPaths(prefix, r.path)
        }));
        subMeta.routes = [];
        registerModule(ModOrWrapper);
        this.routes.push(...prefixedRoutes);
        lazyLevel.route.loadModule = undefined;
        await this.resolveLocation();
        return;
      }
    }

    this.current = snapshot;
    this.activeChain = chain;

    this.links.forEach(link => link.syncActive(pathname));
    const sortedOutlets = Array.from(this.outlets).sort((a, b) => a.depth - b.depth);
    sortedOutlets.forEach(outlet => this.renderOutlet(outlet));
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
      const regexStr = fullPattern.replace(/:([a-zA-Z0-9_]+)/g, (_, name) => {
        paramNames.push(name);
        return '([^/]+)';
      });

      const hasChildren = Boolean(route.children && route.children.length > 0);
      const isLazyModule = Boolean(route.loadModule);
      const isPrefixMatch =
        hasChildren || isLazyModule || route.pathMatch === 'prefix';

      // Match exact path (allowing optional trailing slash) unless prefix matching is enabled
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

  private renderOutlet(outlet: RouterOutlet) {
    const level = this.activeChain[outlet.depth];
    const comp = level?.route.component;
    const tag = typeof comp === 'function' ? (comp as any).__selector : comp;

    if (!tag) {
      outlet.innerHTML = '';
      outlet.currentTag = '';
      return;
    }

    if (outlet.currentTag === tag && outlet.firstElementChild) {
      Object.assign(outlet.firstElementChild, this.current.params);
      return;
    }

    const el = document.createElement(tag);
    Object.assign(el, this.current.params);
    outlet.innerHTML = '';
    outlet.appendChild(el);
    outlet.currentTag = tag;
  }
}

