import fs from 'fs';
import path from 'path';
import { Plugin } from 'vite';
import { transformComponentClass } from './class-transformer';
import { compileTemplate } from './template-compiler';
import { typeCheckTemplate } from './typecheck';
import { scanProjectRegistry, validateTemplateTags } from './tag-validator';

export function YafPlugin(): Plugin {
  return {
    name: 'vite-plugin-yaf',
    enforce: 'pre',

    handleHotUpdate({ file, server }) {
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

      const transformed = transformComponentClass(code);
      if (!transformed.isComponent && !transformed.hasInjectable) return null;

      if (!transformed.isComponent) {
        return {
          code: `import { Injector as __Injector } from 'yaf/core';\n${transformed.code}`,
          map: null
        };
      }

      const { meta, className } = transformed;
      if (!meta.selector || !meta.templateUrl) return null;

      const htmlPath = path.resolve(path.dirname(id), meta.templateUrl);
      const htmlContent = fs.readFileSync(htmlPath, 'utf-8');

      const typeErrors = typeCheckTemplate(id, code, className, htmlContent);
      if (typeErrors.length > 0) {
        this.error(typeErrors.join('\n'));
      }

      const srcRoot = path.resolve(process.cwd(), 'src');
      const registry = scanProjectRegistry(srcRoot);
      const tagErrors = validateTemplateTags(htmlPath, htmlContent, registry);
      if (tagErrors.length > 0) {
        this.error(tagErrors.join('\n'));
      }

      const { mountCode, updateCode } = compileTemplate(htmlContent);
      const styleImport = meta.styleUrl
        ? `import __styles from '${meta.styleUrl}?inline';`
        : `const __styles = '';`;

      const finalCode = `
        import { BaseComponent, __hmrUpdate, __reconcileList, Injector as __Injector } from 'yaf/core';
        ${styleImport}
        ${transformed.code}

        function __mountFn() {
          const ctx = this.__proxy;
          this._nodes = {};
          if (__styles) {
            const styleEl = document.createElement('style');
            styleEl.textContent = __styles;
            this.__root.appendChild(styleEl);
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
}