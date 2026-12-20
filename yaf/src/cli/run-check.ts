import fs from 'fs';
import path from 'path';
import {
  scanProjectRegistry,
  transformComponentClass,
  typeCheckTemplate,
  validateTemplateTags
} from '../compiler';

/**
 * Scans `src/` for all `@Component()` classes, validating custom element tags and typechecking their templates.
 *
 * @returns `true` if all templates pass without errors.
 */
export function runCheck(rootDir = process.cwd()): boolean {
  const srcRoot = path.resolve(rootDir, 'src');
  if (!fs.existsSync(srcRoot)) {
    console.error(`[yaf check] No src/ directory found at ${srcRoot}`);
    return false;
  }

  const registry = scanProjectRegistry(srcRoot);
  const allErrors: string[] = [];

  function walk(dir: string) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory() && entry.name !== 'node_modules' && entry.name !== 'dist') {
        walk(fullPath);
      } else if (entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts')) {
        const code = fs.readFileSync(fullPath, 'utf-8');
        const transformed = transformComponentClass(code);
        if (!transformed.isComponent || !transformed.meta.templateUrl) continue;

        const htmlPath = path.resolve(path.dirname(fullPath), transformed.meta.templateUrl);
        if (!fs.existsSync(htmlPath)) {
          allErrors.push(`[Missing Template] ${htmlPath} referenced by ${fullPath}`);
          continue;
        }

        const htmlContent = fs.readFileSync(htmlPath, 'utf-8');
        allErrors.push(...validateTemplateTags(htmlPath, htmlContent, registry));
        allErrors.push(...typeCheckTemplate(fullPath, code, transformed.className, htmlContent));
      }
    }
  }

  walk(srcRoot);

  if (allErrors.length > 0) {
    allErrors.forEach(err => console.error(err));
    return false;
  }

  console.log('[yaf check] All component templates passed validation and typechecking.');
  return true;
}

/**
 * Watches `src/` for `.ts` and `.html` changes and re-runs {@link runCheck}.
 */
export function runCheckWatch(rootDir = process.cwd()): void {
  const srcRoot = path.resolve(rootDir, 'src');
  runCheck(rootDir);
  console.log(`[yaf check] Watching ${srcRoot} for changes...`);

  let timer: ReturnType<typeof setTimeout> | null = null;
  fs.watch(srcRoot, { recursive: true }, (_event, filename) => {
    if (!filename || (!filename.endsWith('.ts') && !filename.endsWith('.html'))) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      console.log(`\n[yaf check] Change detected in ${filename}, re-checking...`);
      runCheck(rootDir);
    }, 150);
  });
}
