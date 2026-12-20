import { Route, Router } from "../../../router";
import { Injector } from "../../di";
import { ComponentConstructor, Constructor } from "../../types";
import { ModuleConstructor, ModuleImport } from "../types";

const registeredModules = new Set<Constructor>();

export function registerModule(modOrWrapper: ModuleImport, inheritedBasePath = '') {
  const isWrapper = typeof modOrWrapper === 'object' && 'ngModule' in modOrWrapper;
  const moduleClass = isWrapper ? modOrWrapper.ngModule : modOrWrapper;
  const effectiveBasePath = isWrapper
    ? Router.joinPaths(inheritedBasePath, modOrWrapper.basePath || '')
    : inheritedBasePath;

  if (registeredModules.has(moduleClass)) return;
  registeredModules.add(moduleClass);

  const meta = (moduleClass as ModuleConstructor).__moduleMeta;
  if (!meta) {
    throw new Error(`[YaF] ${moduleClass.name} is not decorated with @Module()`);
  }

  // 1. Recursively register imported sub-modules, passing down the basePath
  meta.imports?.forEach(importedMod => registerModule(importedMod, effectiveBasePath));

  // 2. Register providers
  meta.providers?.forEach(provider => Injector.resolve(provider));

  // 3. Validate declared components
  meta.declarations?.forEach(comp => {
    const selector = (comp as ComponentConstructor).__selector;
    if (!selector) {
      throw new Error(
        `[YaF] ${comp.name} is declared in ${moduleClass.name} but missing @Component()`
      );
    }
  });

  // 4. Register module routes prefixed with `effectiveBasePath`
  if (meta.routes && meta.routes.length > 0) {
    const prefixedRoutes = prefixRoutes(meta.routes, effectiveBasePath);
    Router.addRoutes(prefixedRoutes);
  }
}

function prefixRoutes(routes: Route[], basePath: string): Route[] {
  if (!basePath || basePath === '/') return routes;
  return routes.map(route => {
    if (route.path === '*') return route;
    return {
      ...route,
      path: Router.joinPaths(basePath, route.path)
    };
  });
}
