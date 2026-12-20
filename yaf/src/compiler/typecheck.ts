import path from 'path';
import { Project, ScriptTarget, ModuleResolutionKind } from 'ts-morph';
import { parseTemplateHTML } from './html-parser';
import { compileExpression } from './expression-compiler';
import { ParsedNode } from './types';

let tsProject: Project | null = null;

function getTsProject(): Project {
  if (!tsProject) {
    const tsConfigPath = path.resolve(process.cwd(), 'tsconfig.json');
    tsProject = new Project({
      tsConfigFilePath: tsConfigPath,
      skipAddingFilesFromTsConfig: true,
      compilerOptions: {
        target: ScriptTarget.ES2022,
        moduleResolution: ModuleResolutionKind.Bundler,
        lib: ['lib.es2022.d.ts', 'lib.dom.d.ts'],
        strict: true,
        experimentalDecorators: true
      }
    });
  }
  return tsProject;
}

/**
 * Typechecks a component's HTML template expressions against its TypeScript class using `ts-morph`.
 *
 * @returns An array of formatted diagnostic messages (empty when valid).
 */
export function typeCheckTemplate(
  tsFilePath: string,
  tsCode: string,
  className: string,
  htmlContent: string
): string[] {
  const checks: string[] = [];
  const nodes = parseTemplateHTML(htmlContent);

  function resolveExpr(expr: string, localNames: string[]): string {
    return compileExpression(expr, localNames);
  }

  function extractChildren(children: ParsedNode[], locals: string[]) {
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      if (child.type === 'element' && child.attributes.has('*if')) {
        const nextSibling = children[i + 1];
        if (nextSibling && nextSibling.type === 'element' && nextSibling.attributes.has('*else')) {
          const compiledIf = resolveExpr(child.attributes.get('*if')!, locals);
          checks.push(`if (${compiledIf}) {`);
          extractElementBody(child, locals);
          checks.push(`} else {`);
          extractElementBody(nextSibling, locals);
          checks.push(`}`);
          i++;
          continue;
        }
      }
      extract(child, locals);
    }
  }

  function extractElementBody(node: ParsedNode & { type: 'element' }, locals: string[]) {
    const nextLocals = [...locals];
    const forAttr = node.attributes.get('*for');
    let openedForBlock = false;

    if (forAttr) {
      const parts = forAttr.split(';').map(s => s.trim()).filter(Boolean);
      const ofIdx = parts[0].indexOf(' of ');
      const itemVar = parts[0].slice(0, ofIdx).trim().replace(/^let\s+/, '');
      const listExpr = parts[0].slice(ofIdx + 4).trim();
      const compiledList = resolveExpr(listExpr, locals);

      let indexVar: string | undefined;
      let trackExprRaw: string | undefined;
      for (let p = 1; p < parts.length; p++) {
        const part = parts[p];
        if (part.startsWith('trackBy:')) {
          trackExprRaw = part.replace('trackBy:', '').trim();
        } else if (part.startsWith('index as ')) {
          indexVar = part.replace('index as ', '').trim();
        }
      }

      checks.push(`for (const ${itemVar} of (${compiledList} || [])) {`);
      openedForBlock = true;
      nextLocals.push(itemVar);
      if (indexVar) {
        checks.push(`const ${indexVar}: number = 0; void ${indexVar};`);
        nextLocals.push(indexVar);
      }
      if (trackExprRaw) {
        checks.push(`void (${resolveExpr(trackExprRaw, nextLocals)});`);
      }
    }

    for (const [attr, val] of node.attributes.entries()) {
      if (attr === '*for' || attr === '*if' || attr === '*else') continue;

      if (attr.startsWith('[')) {
        checks.push(`void (${resolveExpr(val, nextLocals)});`);
      } else if (attr.startsWith('@')) {
        checks.push(`void (${resolveExpr(val, nextLocals)});`);
      }
    }

    extractChildren(node.children, nextLocals);

    if (openedForBlock) {
      checks.push(`}`);
    }
  }

  function extract(node: ParsedNode, locals: string[] = []) {
    if (node.type === 'text') {
      const matches = node.text.matchAll(/\{\{([\s\S]*?)\}\}/g);
      for (const m of matches) {
        checks.push(`void (${resolveExpr(m[1], locals)});`);
      }
      return;
    }

    if (node.type === 'element') {
      const ifAttr = node.attributes.get('*if');
      if (ifAttr) {
        const compiledIf = resolveExpr(ifAttr, locals);
        checks.push(`if (${compiledIf}) {`);
        extractElementBody(node, locals);
        checks.push(`}`);
        return;
      }
      extractElementBody(node, locals);
    }
  }

  extractChildren(nodes, []);

  const virtualCode = `
    ${tsCode}
    declare function __pipe(name: string, value: unknown, ...args: unknown[]): unknown;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    function __templateTypeCheck(ctx: ${className}, $event: any) {
      ${checks.join('\n')}
    }
  `;

  const sourceFile = getTsProject().createSourceFile(`${tsFilePath}.__check.ts`, virtualCode, {
    overwrite: true
  });

  const diagnostics = sourceFile.getPreEmitDiagnostics().filter(d => {
    const code = d.getCode();
    return code !== 2307 && code !== 1219 && code !== 6059;
  });

  return diagnostics.map(d => {
    const msg = d.getMessageText();
    return `[Template Type Error] in ${tsFilePath}: ${
      typeof msg === 'string' ? msg : msg.getMessageText()
    }`;
  });
}
