import fs from 'fs';
import path from 'path';
import { Plugin } from 'vite';
import { transformComponentClass } from './class-transformer';
import { compileTemplate } from './template-compiler';
import { typeCheckTemplate } from './typecheck';
import { validateTemplateTags } from './tag-validator';
import { scanProjectRegistry } from './scan-project-registry';
import { ProjectRegistry, YafPluginOptions, YafVitePlugin } from './types';

/**
 * Vite plugin that compiles YAF `@Component()` templates and styles into direct Shadow DOM instructions,
 * injects `@Injectable()` constructor metadata, validates custom element tags, and enables HMR.
 *
 * @param options Plugin options (e.g. `{ typecheck: false }` to disable `ts-morph` template typechecking).
 */
export function YafPlugin(options: YafPluginOptions = {}): YafVitePlugin {
  const enableTypecheck = options.typecheck ?? true;
  let cachedRegistry: ProjectRegistry | null = null;
  let projectRoot = process.cwd();
  const assetToComponent = new Map<string, Set<string>>();

  function getRegistry(): ProjectRegistry {
    if (!cachedRegistry) {
      const srcRoot = path.resolve(projectRoot, 'src');
      cachedRegistry = scanProjectRegistry(srcRoot);
    }
    return cachedRegistry;
  }

  const plugin: Plugin = {
    name: 'vite-plugin-yaf',
    enforce: 'pre',

    configResolved(config) {
      projectRoot = config.root || process.cwd();
    },

    buildStart() {
      cachedRegistry = null;
    },

    handleHotUpdate({ file, server }) {
      const normalized = path.resolve(file);
      if (file.endsWith('.ts')) {
        cachedRegistry = null;
      }

      const owners = assetToComponent.get(normalized);
      if (owners && owners.size > 0) {
        const mods = [];
        for (const tsFile of owners) {
          const mod = server.moduleGraph.getModuleById(tsFile);
          if (mod) {
            server.moduleGraph.invalidateModule(mod);
            mods.push(mod);
          }
        }
        if (mods.length > 0) return mods;
      }

      if (file.endsWith('.component.html') || file.endsWith('.component.scss')) {
        const tsFile = file.replace(/\.(html|scss)$/, '.ts');
        const mod = server.moduleGraph.getModuleById(tsFile);
        if (mod) {
          server.moduleGraph.invalidateModule(mod);
          return [mod];
        }
      }
    },

    transform(code, id) {
      if (!id.endsWith('.ts') || id.endsWith('.d.ts')) return null;

      const transformed = transformComponentClass(code, id);
      if (!transformed.isComponent && !transformed.hasInjectable) return null;

      if (!transformed.isComponent) {
        return {
          code: `import { Injector as __Injector } from '@leroidespoissons/yaf/core';\n${transformed.code}`,
          map: (transformed.map as { mappings: string; version: number; names: string[]; sources: string[] } | null) ?? null
        };
      }

      const { meta, className } = transformed;
      if (!meta.selector || !meta.templateUrl) return null;

      const htmlPath = path.resolve(path.dirname(id), meta.templateUrl);
      this.addWatchFile(htmlPath);
      if (!assetToComponent.has(htmlPath)) assetToComponent.set(htmlPath, new Set());
      assetToComponent.get(htmlPath)!.add(id);

      if (meta.styleUrl) {
        const stylePath = path.resolve(path.dirname(id), meta.styleUrl);
        this.addWatchFile(stylePath);
        if (!assetToComponent.has(stylePath)) assetToComponent.set(stylePath, new Set());
        assetToComponent.get(stylePath)!.add(id);
      }

      const htmlContent = fs.readFileSync(htmlPath, 'utf-8');

      if (enableTypecheck) {
        const typeErrors = typeCheckTemplate(id, code, className, htmlContent);
        if (typeErrors.length > 0) {
          this.error(typeErrors.join('\n'));
        }
      }

      const registry = getRegistry();
      const tagErrors = validateTemplateTags(htmlPath, htmlContent, registry);
      if (tagErrors.length > 0) {
        this.error(tagErrors.join('\n'));
      }

      const { mountCode, updateCode } = compileTemplate(htmlContent);
      const styleImport = meta.styleUrl
        ? `import __styles from '${meta.styleUrl}?inline';`
        : `const __styles = '';`;

      const finalCode = `
        import { BaseComponent as __YafBaseComponent, __hmrUpdate, __reconcileList, Injector as __Injector, pipeRegistry as __pipeRegistry } from '@leroidespoissons/yaf/core';
        const __pipe = (name: string, val: unknown, ...args: unknown[]) => __pipeRegistry.transform(name, val, ...args);
        ${styleImport}
        ${transformed.code}

        const __sheet = typeof CSSStyleSheet !== 'undefined' && __styles
          ? (() => { try { const s = new CSSStyleSheet(); s.replaceSync(__styles); return s; } catch { return null; } })()
          : null;

        function __mountFn() {
          const ctx = this.__proxy;
          this._nodes = {};
          if (__styles) {
            if (__sheet && 'adoptedStyleSheets' in this.__root) {
              this.__root.adoptedStyleSheets = [__sheet];
            } else {
              const styleEl = document.createElement('style');
              styleEl.textContent = __styles;
              this.__root.appendChild(styleEl);
            }
          }
          ${mountCode}
        }

        function __updateFn() {
          const ctx = this.__proxy;
          ${updateCode}
        }

        ${className}.__selector = '${meta.selector}';
        ${className}.prototype.__mount = __mountFn;
        ${className}.prototype.__update = __updateFn;

        if (!customElements.get('${meta.selector}')) {
          customElements.define('${meta.selector}', ${className});
        }

        if (import.meta.hot) {
          import.meta.hot.accept(() => {
            __hmrUpdate('${meta.selector}', __mountFn, __updateFn);
          });
        }
      `;

      return { code: finalCode, map: null };
    }
  };

  return plugin;
}
