import fs from 'fs';
import path from 'path';

const colors = {
  cyan: (s: string) => `\x1b[36m${s}\x1b[0m`,
  yellow: (s: string) => `\x1b[33m${s}\x1b[0m`,
  bold: (s: string) => `\x1b[1m${s}\x1b[0m`
};

interface ScannedRoute {
  path: string;
  target: string;
  source: string;
}

function joinPaths(base: string, seg: string): string {
  if (seg === '*') return '*';
  if (!seg || seg === '/') return base || '/';
  const cleanBase = base === '/' ? '' : base.replace(/\/$/, '');
  const cleanSeg = seg.startsWith('/') ? seg : `/${seg}`;
  return `${cleanBase}${cleanSeg}`;
}

/**
 * Scans `src/` for `@Module({ routes })` and `forChild('/prefix')` declarations and prints the route table.
 */
export function runRoutes(rootDir = process.cwd()): void {
  const srcRoot = path.resolve(rootDir, 'src');
  if (!fs.existsSync(srcRoot)) {
    console.error(`[yaf routes] No src/ directory found at ${srcRoot}`);
    return;
  }

  const moduleFiles: string[] = [];
  function walk(dir: string) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory() && entry.name !== 'node_modules' && entry.name !== 'dist') {
        walk(fullPath);
      } else if (entry.isFile() && entry.name.endsWith('.module.ts')) {
        moduleFiles.push(fullPath);
      }
    }
  }
  walk(srcRoot);

  const prefixes = new Map<string, string>();
  for (const file of moduleFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    const forChildMatches = content.matchAll(/(\w+)\.forChild\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g);
    for (const m of forChildMatches) {
      prefixes.set(m[1], m[2]);
    }
  }

  const routes: ScannedRoute[] = [];
  for (const file of moduleFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    const classMatch = content.match(/export\s+class\s+(\w+)/);
    const modName = classMatch ? classMatch[1] : path.basename(file);
    const prefix = prefixes.get(modName) || '';

    const routesBlock = content.match(/routes\s*:\s*\[([\s\S]*?)\](?:\s*,|\s*\})/);
    if (!routesBlock) continue;

    const entryRegex = /\{([^{}]*path\s*:\s*['"`]([^'"`]*)['"`][^{}]*)\}/g;
    let m: RegExpExecArray | null;
    while ((m = entryRegex.exec(routesBlock[1])) !== null) {
      const body = m[1];
      const rawPath = m[2];
      const compMatch = body.match(/component\s*:\s*(\w+)/);
      const redirMatch = body.match(/redirectTo\s*:\s*['"`]([^'"`]+)['"`]/);
      const lazyMatch = body.match(/load(?:Component|Module)\s*:/);

      const target = compMatch
        ? compMatch[1]
        : redirMatch
        ? `-> ${redirMatch[1]}`
        : lazyMatch
        ? '(lazy)'
        : '(unknown)';

      routes.push({
        path: joinPaths(prefix, rawPath),
        target,
        source: modName
      });
    }
  }

  console.log(`\n${colors.bold(colors.cyan('YAF Routes'))}\n`);
  if (routes.length === 0) {
    console.log('  No routes found in *.module.ts files.\n');
    return;
  }

  const maxPath = Math.max(...routes.map(r => r.path.length), 4);
  const maxTarget = Math.max(...routes.map(r => r.target.length), 6);
  for (const r of routes) {
    console.log(
      `  ${colors.cyan(r.path.padEnd(maxPath + 2))} ${r.target.padEnd(maxTarget + 2)} ${colors.yellow(`(${r.source})`)}`
    );
  }
  console.log('');
}
