import fs from 'fs';
import path from 'path';

const colors = {
  cyan: (s: string) => `\x1b[36m${s}\x1b[0m`,
  green: (s: string) => `\x1b[32m${s}\x1b[0m`,
  yellow: (s: string) => `\x1b[33m${s}\x1b[0m`,
  red: (s: string) => `\x1b[31m${s}\x1b[0m`,
  bold: (s: string) => `\x1b[1m${s}\x1b[0m`
};

/**
 * Inspects the current YAF project configuration (`tsconfig.json`, `vite.config.ts`, `src/`)
 * and prints environment info and actionable diagnostics.
 *
 * @returns `true` if no critical configuration errors were found.
 */
export function runDoctor(rootDir = process.cwd()): boolean {
  console.log(`\n${colors.bold(colors.cyan('YAF Doctor'))}\n`);
  console.log(`  Node.js: ${process.version}`);
  console.log(`  Project: ${rootDir}\n`);

  let ok = true;

  const srcDir = path.resolve(rootDir, 'src');
  if (fs.existsSync(srcDir)) {
    console.log(`  ${colors.green('OK')}   src/ directory found`);
  } else {
    console.log(`  ${colors.red('FAIL')} src/ directory not found`);
    ok = false;
  }

  const tsconfigPath = path.resolve(rootDir, 'tsconfig.json');
  if (fs.existsSync(tsconfigPath)) {
    try {
      const raw = fs.readFileSync(tsconfigPath, 'utf-8');
      const cleaned = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      const tsconfig = JSON.parse(cleaned) as { compilerOptions?: Record<string, unknown> };
      const opts = tsconfig.compilerOptions || {};

      if (opts.experimentalDecorators === true) {
        console.log(`  ${colors.green('OK')}   tsconfig.json: experimentalDecorators is enabled`);
      } else {
        console.log(`  ${colors.red('FAIL')} tsconfig.json: set "experimentalDecorators": true`);
        ok = false;
      }

      if (opts.useDefineForClassFields === false) {
        console.log(`  ${colors.green('OK')}   tsconfig.json: useDefineForClassFields is false`);
      } else {
        console.log(
          `  ${colors.yellow('WARN')} tsconfig.json: set "useDefineForClassFields": false so @Prop()/@Emit() work cleanly`
        );
      }
    } catch {
      console.log(`  ${colors.yellow('WARN')} tsconfig.json could not be parsed as JSON`);
    }
  } else {
    console.log(`  ${colors.red('FAIL')} tsconfig.json not found`);
    ok = false;
  }

  const viteConfigPath = path.resolve(rootDir, 'vite.config.ts');
  if (fs.existsSync(viteConfigPath)) {
    const content = fs.readFileSync(viteConfigPath, 'utf-8');
    if (content.includes('YafPlugin')) {
      console.log(`  ${colors.green('OK')}   vite.config.ts: YafPlugin() configured`);
    } else {
      console.log(`  ${colors.red('FAIL')} vite.config.ts: missing YafPlugin()`);
      ok = false;
    }

    if (
      content.includes("exclude: ['@leroidespoissons/yaf']") ||
      content.includes('exclude: ["@leroidespoissons/yaf"]') ||
      content.includes("exclude: ['yaf']") ||
      content.includes('exclude: ["yaf"]')
    ) {
      console.log(`  ${colors.green('OK')}   vite.config.ts: optimizeDeps.exclude includes '@leroidespoissons/yaf'`);
    } else {
      console.log(
        `  ${colors.yellow('WARN')} vite.config.ts: add optimizeDeps: { exclude: ['@leroidespoissons/yaf'] } to avoid duplicate singletons`
      );
    }
  } else {
    console.log(`  ${colors.red('FAIL')} vite.config.ts not found`);
    ok = false;
  }

  console.log('');
  return ok;
}
