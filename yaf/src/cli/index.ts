#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import readline from 'readline';
import { stdin as input, stdout as output } from 'process';
import { runCheck } from './run-check';

const colors = {
  cyan: (s: string) => `\x1b[36m${s}\x1b[0m`,
  green: (s: string) => `\x1b[32m${s}\x1b[0m`,
  yellow: (s: string) => `\x1b[33m${s}\x1b[0m`,
  bold: (s: string) => `\x1b[1m${s}\x1b[0m`,
  dim: (s: string) => `\x1b[2m${s}\x1b[0m`
};

function writeFile(filePath: string, content: string) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content.trimStart(), 'utf-8');
  console.log(`  ${colors.green('CREATE')} ${path.relative(process.cwd(), filePath)}`);
}

function toPascalCase(str: string): string {
  return str
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map(w => w[0].toUpperCase() + w.slice(1))
    .join('');
}

function toKebabCase(str: string): string {
  return str
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .toLowerCase()
    .replace(/^-|-$/g, '');
}

function findNearestModule(startDir: string): string | null {
  const srcRoot = path.resolve(process.cwd(), 'src');
  let current = startDir;

  while (current.startsWith(srcRoot)) {
    if (fs.existsSync(current)) {
      const modFile = fs.readdirSync(current).find(f => f.endsWith('.module.ts'));
      if (modFile) return path.join(current, modFile);
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }

  const fallback = path.join(srcRoot, 'app.module.ts');
  return fs.existsSync(fallback) ? fallback : null;
}

function registerInModule(
  targetFilePath: string,
  className: string,
  field: 'declarations' | 'providers'
) {
  const modulePath = findNearestModule(path.dirname(targetFilePath));
  if (!modulePath) {
    console.log(`  ${colors.yellow('SKIP')} No *.module.ts found for ${className}.`);
    return;
  }

  let content = fs.readFileSync(modulePath, 'utf-8');

  let relImport = path
    .relative(path.dirname(modulePath), targetFilePath)
    .replace(/\\/g, '/')
    .replace(/\.ts$/, '');
  if (!relImport.startsWith('.')) relImport = `./${relImport}`;

  const importLine = `import { ${className} } from '${relImport}';`;
  if (!content.includes(importLine)) {
    const imports = [...content.matchAll(/^import\s+.*?;$/gm)];
    if (imports.length > 0) {
      const last = imports[imports.length - 1];
      const pos = last.index! + last[0].length;
      content = `${content.slice(0, pos)}\n${importLine}${content.slice(pos)}`;
    } else {
      content = `${importLine}\n${content}`;
    }
  }

  const fieldRegex = new RegExp(`(${field}\\s*:\\s*\\[)([\\s\\S]*?)(\\])`);
  const match = content.match(fieldRegex);

  if (match) {
    const items = match[2].split(',').map(s => s.trim()).filter(Boolean);
    if (!items.includes(className)) {
      items.push(className);
      const formatted = match[2].includes('\n')
        ? `\n    ${items.join(',\n    ')}\n  `
        : items.join(', ');
      content = content.replace(fieldRegex, `$1${formatted}$3`);
    }
  } else {
    content = content.replace(/(@Module\s*\(\s*\{)/, `$1\n  ${field}: [${className}],`);
  }

  fs.writeFileSync(modulePath, content, 'utf-8');
  console.log(`  ${colors.cyan('UPDATE')} ${path.relative(process.cwd(), modulePath)} (${field} += ${className})`);
}

function runGenerate(schematic?: string, rawName?: string) {
  if (!schematic || !rawName) {
    console.error(`\nUsage: ${colors.cyan('yaf generate <component|service|module|store> <name>')}\n`);
    process.exit(1);
  }

  const parsed = path.parse(rawName);
  const kebabName = toKebabCase(parsed.name);
  const pascalName = toPascalCase(parsed.name);
  const baseDir = path.resolve(process.cwd(), 'src', parsed.dir);

  switch (schematic) {
    case 'c':
    case 'component': {
      const compDir = path.join(baseDir, kebabName);
      const tsPath = path.join(compDir, `${kebabName}.component.ts`);
      writeFile(
        tsPath,
        `import { Component } from 'yaf/core';

@Component({
  selector: 'app-${kebabName}',
  templateUrl: './${kebabName}.component.html',
  styleUrl: './${kebabName}.component.scss'
})
export class ${pascalName}Component {}\n`
      );
      writeFile(
        path.join(compDir, `${kebabName}.component.html`),
        `<div class="${kebabName}">\n  <p>${kebabName} works!</p>\n</div>\n`
      );
      writeFile(
        path.join(compDir, `${kebabName}.component.scss`),
        `.${kebabName} {\n  display: block;\n}\n`
      );
      registerInModule(tsPath, `${pascalName}Component`, 'declarations');
      break;
    }

    case 's':
    case 'service': {
      const tsPath = path.join(baseDir, `${kebabName}.service.ts`);
      writeFile(
        tsPath,
        `import { Injectable } from 'yaf/core';

@Injectable()
export class ${pascalName}Service {}\n`
      );
      registerInModule(tsPath, `${pascalName}Service`, 'providers');
      break;
    }

    case 'm':
    case 'module': {
      const modDir = path.join(baseDir, kebabName);
      writeFile(
        path.join(modDir, `${kebabName}.module.ts`),
        `import { Module, createFeatureModule } from 'yaf/core';

@Module({
  declarations: [],
  providers: [],
  routes: []
})
export class ${pascalName}Module {
  static forChild(basePath: string) {
    return createFeatureModule(${pascalName}Module, basePath);
  }
}\n`
      );
      break;
    }

    case 'store': {
      const tsPath = path.join(baseDir, `${kebabName}.store.ts`);
      const reducerName = `${kebabName.replace(/-/g, '')}Reducer`;
      writeFile(
        tsPath,
        `import { Injectable } from 'yaf/core';
import { Store, thunkMiddleware } from 'yaf/store';

export interface ${pascalName}State {}

function ${reducerName}(state: ${pascalName}State, action: Action): ${pascalName}State {
  switch (action.type) {
    default:
      return state;
  }
}

@Injectable()
export class ${pascalName}Store extends Store<${pascalName}State, Action> {
  constructor() {
    super(${reducerName}, {}, [thunkMiddleware]);
  }
}
`
      );
      registerInModule(tsPath, `${pascalName}Store`, 'providers');
      break;
    }

    default:
      console.error(
        `\n${colors.yellow('Unknown schematic:')} "${schematic}". Use component, service, module, or store.\n`
      );
      process.exit(1);
  }
}

async function runNew(argName?: string) {
  const rl = readline.createInterface({ input, output });
  console.log(`\n${colors.bold(colors.cyan('⚡ YAF CLI'))} — Create a new YAF project\n`);

  const question = (promptText: string) =>
    new Promise<string>(resolve => rl.question(promptText, resolve));

  const ask = async (q: string, def: string) =>
    (await question(`${q} ${colors.dim(`(${def})`)}: `)).trim() || def;

  const askYesNo = async (q: string, defYes = true) => {
    const ans = (await question(`${q} ${colors.dim(defYes ? '(Y/n)' : '(y/N)')}: `))
      .trim()
      .toLowerCase();
    return ans ? ans === 'y' || ans === 'yes' : defYes;
  };

  function runGenerate(schematic?: string, rawName?: string) {
    if (!schematic || !rawName) {
      console.error(`\nUsage: ${colors.cyan('yaf generate <component|service|module|store> <name>')}\n`);
      process.exit(1);
    }

    const parsed = path.parse(rawName);
    const kebabName = toKebabCase(parsed.name);
    const pascalName = toPascalCase(parsed.name);
    const baseDir = path.resolve(process.cwd(), 'src', parsed.dir);

    switch (schematic) {
      case 'c':
      case 'component': {
        const compDir = path.join(baseDir, kebabName);
        const tsPath = path.join(compDir, `${kebabName}.component.ts`);
        writeFile(
          tsPath,
          `import { Component } from 'yaf/core';

@Component({
  selector: 'app-${kebabName}',
  templateUrl: './${kebabName}.component.html',
  styleUrl: './${kebabName}.component.scss'
})
export class ${pascalName}Component {}\n`
        );
        writeFile(
          path.join(compDir, `${kebabName}.component.html`),
          `<div class="${kebabName}">\n  <p>${kebabName} works!</p>\n</div>\n`
        );
        writeFile(
          path.join(compDir, `${kebabName}.component.scss`),
          `.${kebabName} {\n  display: block;\n}\n`
        );
        registerInModule(tsPath, `${pascalName}Component`, 'declarations');
        break;
      }

      case 's':
      case 'service': {
        const tsPath = path.join(baseDir, `${kebabName}.service.ts`);
        writeFile(
          tsPath,
          `import { Injectable } from 'yaf/core';

@Injectable()
export class ${pascalName}Service {}\n`
        );
        registerInModule(tsPath, `${pascalName}Service`, 'providers');
        break;
      }

      case 'm':
      case 'module': {
        const modDir = path.join(baseDir, kebabName);
        writeFile(
          path.join(modDir, `${kebabName}.module.ts`),
          `import { Module, createFeatureModule } from 'yaf/core';

@Module({
  declarations: [],
  providers: [],
  routes: []
})
export class ${pascalName}Module {
  static forChild(basePath: string) {
    return createFeatureModule(${pascalName}Module, basePath);
  }
}\n`
        );
        break;
      }
      case 'store': {
        const tsPath = path.join(baseDir, `${kebabName}.store.ts`);
        const reducerName = `${kebabName.replace(/-/g, '')}Reducer`;
        writeFile(
          tsPath,
          `import { Injectable } from 'yaf/core';
import { Store, thunkMiddleware } from 'yaf/store';

export interface ${pascalName}State {}

function ${reducerName}(state: ${pascalName}State, action: Action): ${pascalName}State {
  switch (action.type) {
    default:
      return state;
  }
}

@Injectable()
export class ${pascalName}Store extends Store<${pascalName}State, Action> {
  constructor() {
    super(${reducerName}, {}, [thunkMiddleware]);
  }
}
`
        );
        registerInModule(tsPath, `${pascalName}Store`, 'providers');
        break;
      }

      default:
        console.error(
          `\n${colors.yellow('Unknown schematic:')} "${schematic}". Use component, service, module, or store.\n`
        );
        process.exit(1);
    }
  }

  const [, , command, arg1, arg2] = process.argv;
  if (command === 'new' || command === 'create') {
    runNew(arg1);
  } else if (command === 'generate' || command === 'g') {
    runGenerate(arg1, arg2);
  } else {
    console.log(`
${colors.bold(colors.cyan('YAF CLI'))}
Commands:
${colors.cyan('yaf new ')}          Create a new YAF application
${colors.cyan('yaf g component <path/name>')} Generate & auto-register a component
${colors.cyan('yaf g service <path/name>')}   Generate & auto-register a service
${colors.cyan('yaf g module <path/name>')}    Generate a feature module
${colors.cyan('yaf g store <path/name>')}     Generate & auto-register a Redux store
`);
  }
}

export function runCli(argv = process.argv) {
  const [, , command, arg1, arg2] = argv;

  if (command === 'new' || command === 'create') {
    runNew(arg1);
  } else if (command === 'generate' || command === 'g') {
    runGenerate(arg1, arg2);
  } else if (command === 'check') {
    const ok = runCheck();
    if (!ok) process.exit(1);
  } else {
    console.log(`
${colors.bold(colors.cyan('YAF CLI'))}

Commands:
  ${colors.cyan('yaf new <app-name>')}          Create a new YAF application
  ${colors.cyan('yaf g component <path/name>')} Generate & auto-register a component
  ${colors.cyan('yaf g service <path/name>')}   Generate & auto-register a service
  ${colors.cyan('yaf g module <path/name>')}    Generate a feature module
  ${colors.cyan('yaf g store <path/name>')}     Generate & auto-register a Redux store
  ${colors.cyan('yaf check')}                   Validate and typecheck all component templates
`);
  }
}

runCli();