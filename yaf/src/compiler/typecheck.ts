import path from 'path';
import { Project,ScriptTarget, ModuleResolutionKind } from 'ts-morph';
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

interface LocalVar {
  name: string;
  listExpr: string;
}

export function typeCheckTemplate(
  tsFilePath: string,
  tsCode: string,
  className: string,
  htmlContent: string
): string[] {
  const checks: string[] = [];
  const allCollectedLocals: LocalVar[] = [];
  const nodes = parseTemplateHTML(htmlContent);

  function resolveExpr(expr: string, locals: LocalVar[]): string {
    const localNames = locals.map(l => l.name);
    return compileExpression(expr, localNames);
  }

  function extract(node: ParsedNode, locals: LocalVar[] = []) {
    if (node.type === 'text') {
      const matches = node.text.matchAll(/\{\{(.*?)\}\}/g);
      for (const m of matches) {
        checks.push(resolveExpr(m[1], locals));
      }
      return;
    }

    if (node.type === 'element') {
      const nextLocals = [...locals];
      const forAttr = node.attributes.get('*for');
      const ifAttr = node.attributes.get('*if');

      if (ifAttr) {
        const compiledIf = resolveExpr(ifAttr, nextLocals);
        checks.push(`if (${compiledIf}) {`);
      }

      if (forAttr) {
        const [loopPart, trackPart] = forAttr.split(';').map(s => s.trim());
        const [itemVar, listExpr] = loopPart.split(' of ').map(s => s.trim());
        const compiledList = compileExpression(listExpr, locals.map(l => l.name));
        
        checks.push(compiledList);
        
        const localVarEntry: LocalVar = { name: itemVar, listExpr: compiledList };
        nextLocals.push(localVarEntry);
        allCollectedLocals.push(localVarEntry);

        if (trackPart && trackPart.startsWith('trackBy:')) {
          const keyExpr = trackPart.replace('trackBy:', '').trim();
          checks.push(resolveExpr(keyExpr, nextLocals));
        }
      }

      for (const [attr, val] of node.attributes.entries()) {
        if (attr === '*for') continue;

        if (attr.startsWith('[') || attr === '*if') {
          checks.push(resolveExpr(val, nextLocals));
        } else if (attr.startsWith('@')) {
          // <-- Replace the old `if (val.includes('(') ... else { ... ($event) }` block with this:
          checks.push(compileExpression(val, nextLocals.map(l => l.name)));
        }
      }

      node.children.forEach(c => extract(c, nextLocals));

      if (ifAttr) {
        checks.push(`}`);
      }
    }
  }

  nodes.forEach(c => extract(c));

  const localDecls = allCollectedLocals
    .map(l => `const ${l.name} = (${l.listExpr})[0];`)
    .join('\n');

  const virtualCode = `
    ${tsCode}
    function __templateTypeCheck(ctx: ${className}, $event: never) {
      ${localDecls}
      ${checks.join('\n')}
    }
  `;

  const sourceFile = getTsProject().createSourceFile(`${tsFilePath}.__check.ts`, virtualCode, {
    overwrite: true
  });

  const diagnostics = sourceFile.getPreEmitDiagnostics().filter(d => {
    const code = d.getCode();
    return code !== 2307 && code !== 1219;
  });

  return diagnostics.map(d => {
    const msg = d.getMessageText();
    return `[Template Type Error] in ${tsFilePath}: ${
      typeof msg === 'string' ? msg : msg.getMessageText()
    }`;
  });
}
