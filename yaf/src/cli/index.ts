#!/usr/bin/env node
import fs from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
import { runCheck } from './run-check';
import { runGenerate } from './run-generate';
import { runNew } from './run-new';

const colors = {
  cyan: (s: string) => `\x1b[36m${s}\x1b[0m`,
  bold: (s: string) => `\x1b[1m${s}\x1b[0m`
};

export function runCli(argv = process.argv) {
  const args = argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const positional = args.filter(a => a !== '--dry-run');
  const [command, arg1, arg2] = positional;

  if (command === 'new' || command === 'create') {
    runNew(arg1, dryRun);
  } else if (command === 'generate' || command === 'g') {
    runGenerate(arg1, arg2, dryRun);
  } else if (command === 'check') {
    const ok = runCheck();
    if (!ok) process.exit(1);
  } else {
    console.log(`
${colors.bold(colors.cyan('YAF CLI'))}

Commands:
  ${colors.cyan('yaf new <app-name>')}          Create a new YAF application
  ${colors.cyan('yaf g component <path/name>')} Generate & auto-register a component (+ spec)
  ${colors.cyan('yaf g service <path/name>')}   Generate & auto-register a service
  ${colors.cyan('yaf g module <path/name>')}    Generate a feature module
  ${colors.cyan('yaf g store <path/name>')}     Generate & auto-register a Redux store
  ${colors.cyan('yaf g pipe <path/name>')}      Generate a custom @Pipe()
  ${colors.cyan('yaf g guard <path/name>')}     Generate a route guard
  ${colors.cyan('yaf check')}                   Validate and typecheck all component templates

Flags:
  ${colors.cyan('--dry-run')}                   Preview files without writing to disk
`);
  }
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
