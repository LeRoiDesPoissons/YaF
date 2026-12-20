import fs from 'fs';
import path from 'path';

const colors = {
  cyan: (s: string) => `\x1b[36m${s}\x1b[0m`,
  green: (s: string) => `\x1b[32m${s}\x1b[0m`,
  yellow: (s: string) => `\x1b[33m${s}\x1b[0m`
};

function writeFile(filePath: string, content: string, dryRun: boolean) {
  const rel = path.relative(process.cwd(), filePath);
  if (dryRun) {
    console.log(`  ${colors.yellow('DRY-RUN CREATE')} ${rel}`);
    return;
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content.trimStart(), 'utf-8');
  console.log(`  ${colors.green('CREATE')} ${rel}`);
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

function toCamelCase(str: string): string {
  const pascal = toPascalCase(str);
  return pascal ? pascal[0].toLowerCase() + pascal.slice(1) : '';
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
  field: 'declarations' | 'providers',
  dryRun: boolean
) {
  const modulePath = findNearestModule(path.dirname(targetFilePath));
  if (!modulePath) {
    console.log(`  ${colors.yellow('SKIP')} No *.module.ts found for ${className}.`);
    return;
  }

  if (dryRun) {
    console.log(
      `  ${colors.yellow('DRY-RUN UPDATE')} ${path.relative(process.cwd(), modulePath)} (${field} += ${className})`
    );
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

export interface GenerateOptions {
  dryRun?: boolean;
  skipTests?: boolean;
  flat?: boolean;
}

export function runGenerate(
  schematic?: string,
  rawName?: string,
  optionsOrDryRun: boolean | GenerateOptions = false
) {
  const options: GenerateOptions =
    typeof optionsOrDryRun === 'boolean' ? { dryRun: optionsOrDryRun } : optionsOrDryRun;
  const dryRun = Boolean(options.dryRun);
  const skipTests = Boolean(options.skipTests);
  const flat = Boolean(options.flat);

  if (!schematic || !rawName) {
    console.error(
      `\nUsage: ${colors.cyan('yaf generate <component|service|module|store|pipe|guard|resolver|interceptor|token> <name> [--dry-run] [--skip-tests] [--flat]')}\n`
    );
    process.exit(1);
  }

  const parsed = path.parse(rawName);
  const kebabName = toKebabCase(parsed.name);
  const pascalName = toPascalCase(parsed.name);
  const camelName = toCamelCase(parsed.name);
  const baseDir = path.resolve(process.cwd(), 'src', parsed.dir);

  switch (schematic) {
    case 'c':
    case 'component': {
      const compDir = flat ? baseDir : path.join(baseDir, kebabName);
      const tsPath = path.join(compDir, `${kebabName}.component.ts`);
      writeFile(
        tsPath,
        `import { Component } from '@leroidespoissons/yaf/core';

@Component({
  selector: 'app-${kebabName}',
  templateUrl: './${kebabName}.component.html',
  styleUrl: './${kebabName}.component.scss'
})
export class ${pascalName}Component {}\n`,
        dryRun
      );
      writeFile(
        path.join(compDir, `${kebabName}.component.html`),
        `<div class="${kebabName}">\n  <p>${kebabName} works!</p>\n</div>\n`,
        dryRun
      );
      writeFile(
        path.join(compDir, `${kebabName}.component.scss`),
        `.${kebabName} {\n  display: block;\n}\n`,
        dryRun
      );
      if (!skipTests) {
        writeFile(
          path.join(compDir, `${kebabName}.component.spec.ts`),
          `import { describe, it, expect, beforeEach } from 'vitest';
import { TestHarness } from '@leroidespoissons/yaf/testing';
import { ${pascalName}Component } from './${kebabName}.component';

describe('${pascalName}Component', () => {
  beforeEach(() => {
    TestHarness.configureTestingModule({
      declarations: [${pascalName}Component]
    });
  });

  it('should render', async () => {
    const fixture = TestHarness.createComponent(${pascalName}Component);
    await fixture.whenStable();
    expect(fixture.shadowRoot.textContent).toContain('${kebabName} works!');
  });
});\n`,
          dryRun
        );
      }
      registerInModule(tsPath, `${pascalName}Component`, 'declarations', dryRun);
      break;
    }

    case 's':
    case 'service': {
      const tsPath = path.join(baseDir, `${kebabName}.service.ts`);
      writeFile(
        tsPath,
        `import { Injectable } from '@leroidespoissons/yaf/core';

@Injectable()
export class ${pascalName}Service {}\n`,
        dryRun
      );
      registerInModule(tsPath, `${pascalName}Service`, 'providers', dryRun);
      break;
    }

    case 'm':
    case 'module': {
      const modDir = path.join(baseDir, kebabName);
      writeFile(
        path.join(modDir, `${kebabName}.module.ts`),
        `import { Module, createFeatureModule } from '@leroidespoissons/yaf/core';

@Module({
  declarations: [],
  providers: [],
  routes: []
})
export class ${pascalName}Module {
  static forChild(basePath: string) {
    return createFeatureModule(${pascalName}Module, basePath);
  }
}\n`,
        dryRun
      );
      break;
    }

    case 'store': {
      const tsPath = path.join(baseDir, `${kebabName}.store.ts`);
      const reducerName = `${kebabName.replace(/-/g, '')}Reducer`;
      writeFile(
        tsPath,
        `import { Injectable } from '@leroidespoissons/yaf/core';
import { Action, Store, effectActionMiddleware } from '@leroidespoissons/yaf/store';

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
    super(${reducerName}, {}, [effectActionMiddleware]);
  }
}\n`,
        dryRun
      );
      registerInModule(tsPath, `${pascalName}Store`, 'providers', dryRun);
      break;
    }

    case 'p':
    case 'pipe': {
      const tsPath = path.join(baseDir, `${kebabName}.pipe.ts`);
      writeFile(
        tsPath,
        `import { Pipe, PipeTransform } from '@leroidespoissons/yaf/core';

@Pipe({ name: '${camelName}' })
export class ${pascalName}Pipe implements PipeTransform {
  transform(value: unknown): unknown {
    return value;
  }
}\n`,
        dryRun
      );
      break;
    }

    case 'guard': {
      const tsPath = path.join(baseDir, `${kebabName}.guard.ts`);
      writeFile(
        tsPath,
        `import { RouteGuardResult, RouteSnapshot } from '@leroidespoissons/yaf/router';

export function ${camelName}Guard(_to: RouteSnapshot): RouteGuardResult {
  return true;
}\n`,
        dryRun
      );
      break;
    }

    case 'r':
    case 'resolver': {
      const tsPath = path.join(baseDir, `${kebabName}.resolver.ts`);
      writeFile(
        tsPath,
        `import { RouteResolver, RouteSnapshot } from '@leroidespoissons/yaf/router';

export const ${camelName}Resolver: RouteResolver = async (_to: RouteSnapshot) => {
  return null;
};\n`,
        dryRun
      );
      break;
    }

    case 'i':
    case 'interceptor': {
      const tsPath = path.join(baseDir, `${kebabName}.interceptor.ts`);
      writeFile(
        tsPath,
        `import { RequestInterceptor } from '@leroidespoissons/yaf/http';

export const ${camelName}Interceptor: RequestInterceptor = (config) => {
  return config;
};\n`,
        dryRun
      );
      break;
    }

    case 't':
    case 'token': {
      const tsPath = path.join(baseDir, `${kebabName}.token.ts`);
      const constName = kebabName.replace(/-/g, '_').toUpperCase();
      writeFile(
        tsPath,
        `import { InjectionToken } from '@leroidespoissons/yaf/core';

export const ${constName} = new InjectionToken<string>('${constName}');\n`,
        dryRun
      );
      break;
    }

    default:
      console.error(
        `\n${colors.yellow('Unknown schematic:')} "${schematic}". Use component, service, module, store, pipe, guard, resolver, interceptor, or token.\n`
      );
      process.exit(1);
  }
}
