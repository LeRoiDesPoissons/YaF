#!/usr/bin/env node
import fs from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
import { runCheck, runCheckWatch } from './run-check';
import { runDoctor } from './run-doctor';
import { runGenerate } from './run-generate';
import { runNew } from './run-new';
import { runRoutes } from './run-routes';
import { runToolCommand } from './run-script';

const YAF_VERSION = '0.1.0';

const colors = {
  cyan: (s: string) => `\x1b[36m${s}\x1b[0m`,
  bold: (s: string) => `\x1b[1m${s}\x1b[0m`
};

export function runCli(argv = process.argv) {
  const args = argv.slice(2);

  if (args.includes('--version') || args.includes('-v')) {
    console.log(`yaf v${YAF_VERSION}`);
    return;
  }

  const dryRun = args.includes('--dry-run');
  const skipTests = args.includes('--skip-tests');
  const flat = args.includes('--flat');
  const watch = args.includes('--watch') || args.includes('-w');

  const knownFlags = new Set(['--dry-run', '--skip-tests', '--flat', '--watch', '-w', '--help', '-h']);
  const positional = args.filter(a => !knownFlags.has(a));
  const [command, arg1, arg2] = positional;

  if (!command || args.includes('--help') || args.includes('-h')) {
    printHelp();
    return;
  }

  if (command === 'new' || command === 'create') {
    runNew(arg1, dryRun);
  } else if (command === 'generate' || command === 'g') {
    runGenerate(arg1, arg2, { dryRun, skipTests, flat });
  } else if (command === 'check') {
    if (watch) {
      runCheckWatch();
    } else {
      const ok = runCheck();
      if (!ok) process.exit(1);
    }
  } else if (command === 'doctor' || command === 'info') {
    const ok = runDoctor();
    if (!ok) process.exit(1);
  } else if (command === 'routes') {
    runRoutes();
  } else if (command === 'dev') {
    process.exit(runToolCommand('vite', args.slice(1)));
  } else if (command === 'build') {
    process.exit(runToolCommand('vite', ['build', ...args.slice(1)]));
  } else if (command === 'test') {
    const testArgs = args.slice(1);
    const hasMode = testArgs.some(a => a === 'run' || a === '--watch' || a === '-w');
    process.exit(runToolCommand('vitest', hasMode ? testArgs : ['run', ...testArgs]));
  } else {
    printHelp();
  }
}

function printHelp() {
  console.log(`
${colors.bold(colors.cyan(`YAF CLI v${YAF_VERSION}`))}

Commands:
  ${colors.cyan('yaf new <app-name>')}            Create a new YAF application
  ${colors.cyan('yaf dev')}                       Start the Vite dev server
  ${colors.cyan('yaf build')}                     Build the app for production
  ${colors.cyan('yaf test')}                      Run Vitest test suite
  ${colors.cyan('yaf check [--watch]')}           Validate and typecheck all component templates
  ${colors.cyan('yaf doctor')}                    Check project tsconfig, Vite config, and environment
  ${colors.cyan('yaf routes')}                    Print resolved routes from *.module.ts files
  ${colors.cyan('yaf g component <path/name>')}   Generate & auto-register a component (+ spec)
  ${colors.cyan('yaf g service <path/name>')}     Generate & auto-register a service
  ${colors.cyan('yaf g module <path/name>')}      Generate a feature module
  ${colors.cyan('yaf g store <path/name>')}       Generate & auto-register a Redux store
  ${colors.cyan('yaf g pipe <path/name>')}        Generate a custom @Pipe()
  ${colors.cyan('yaf g guard <path/name>')}       Generate a route guard
  ${colors.cyan('yaf g resolver <path/name>')}    Generate a route data resolver
  ${colors.cyan('yaf g interceptor <path/name>')} Generate an HTTP request interceptor
  ${colors.cyan('yaf g token <path/name>')}       Generate a DI InjectionToken

Flags:
  ${colors.cyan('--dry-run')}                     Preview files without writing to disk
  ${colors.cyan('--skip-tests')}                  Skip generating .spec.ts for components
  ${colors.cyan('--flat')}                        Generate component files without a subfolder
  ${colors.cyan('--watch, -w')}                   Watch for changes (check/test)
  ${colors.cyan('--version, -v')}                 Show CLI version
  ${colors.cyan('--help, -h')}                    Show this help message
`);
}

const isDirectRun = (() => {
  if (typeof process === 'undefined' || !process.argv[1]) return false;
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
  }
})();

if (isDirectRun) {
  runCli();
}
