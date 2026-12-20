import * as parser from '@babel/parser';
import traverseModule, { NodePath } from '@babel/traverse';
import generateModule from '@babel/generator';
import * as t from '@babel/types';

type TraverseFn = typeof traverseModule;
type GenerateFn = typeof generateModule;

const traverse: TraverseFn =
  (traverseModule as unknown as { default?: TraverseFn }).default ?? traverseModule;
const generate: GenerateFn =
  (generateModule as unknown as { default?: GenerateFn }).default ?? generateModule;

const GLOBALS = new Set([
  'Math', 'Date', 'JSON', 'Array', 'Object', 'String', 'Number', 'Boolean',
  'Error', 'Map', 'Set', 'WeakMap', 'WeakSet', 'Promise', 'RegExp', 'Symbol', 'BigInt', 'Intl',
  'parseInt', 'parseFloat', 'isNaN', 'isFinite',
  'encodeURIComponent', 'decodeURIComponent', 'encodeURI', 'decodeURI', 'atob', 'btoa',
  'console', 'window', 'document', 'globalThis', 'navigator', 'location',
  'localStorage', 'sessionStorage', 'URL', 'URLSearchParams', 'FormData', 'Blob', 'File',
  'Headers', 'Request', 'Response', 'Event', 'CustomEvent', 'HTMLElement',
  'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'fetch', 'crypto', 'structuredClone',
  'undefined', 'null', 'true', 'false', 'NaN', 'Infinity'
]);

function splitPipes(expr: string): string[] {
  const parts: string[] = [];
  let current = '';
  let depth = 0;
  let quote: string | null = null;

  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (quote) {
      current += ch;
      if (ch === quote && expr[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === '(' || ch === '[' || ch === '{') depth++;
    else if (ch === ')' || ch === ']' || ch === '}') depth--;

    if (ch === '|' && depth === 0 && expr[i + 1] !== '|' && expr[i - 1] !== '|') {
      parts.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  parts.push(current.trim());
  return parts;
}

function splitPipeArgs(segment: string): string[] {
  const parts: string[] = [];
  let current = '';
  let depth = 0;
  let ternaryDepth = 0;
  let quote: string | null = null;

  for (let i = 0; i < segment.length; i++) {
    const ch = segment[i];
    if (quote) {
      current += ch;
      if (ch === quote && segment[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === '(' || ch === '[' || ch === '{') depth++;
    else if (ch === ')' || ch === ']' || ch === '}') depth--;

    if (depth === 0 && ch === '?' && segment[i + 1] !== '.' && segment[i + 1] !== '?') {
      ternaryDepth++;
      current += ch;
      continue;
    }

    if (ch === ':' && depth === 0) {
      if (ternaryDepth > 0) {
        ternaryDepth--;
        current += ch;
        continue;
      }
      parts.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  parts.push(current.trim());
  return parts;
}

/**
 * Compiles a template expression (including pipe syntax `a | pipe:arg`) into JavaScript referencing `ctx.*`
 * while preserving local loop variables, `$event`, arrow parameters, and built-in globals.
 */
export function compileExpression(expr: string, localVars: string[] = []): string {
  const trimmed = expr.trim();
  if (!trimmed) return '';

  const pipeSegments = splitPipes(trimmed);
  if (pipeSegments.length > 1) {
    let result = compileExpression(pipeSegments[0], localVars);
    for (let i = 1; i < pipeSegments.length; i++) {
      const [pipeName, ...rawArgs] = splitPipeArgs(pipeSegments[i]);
      const compiledArgs = rawArgs.map(arg => compileExpression(arg, localVars));
      const argsList = [result, ...compiledArgs].join(', ');
      result = `__pipe(${JSON.stringify(pipeName)}, ${argsList})`;
    }
    return result;
  }

  const localSet = new Set([...localVars, '$event', 'ctx', '__pipe']);

  const ast = parser.parse(`(${trimmed})`, {
    sourceType: 'module',
    plugins: ['typescript']
  });

  traverse(ast, {
    Identifier(path: NodePath<t.Identifier>) {
      const name: string = path.node.name;

      if (localSet.has(name) || GLOBALS.has(name) || path.scope.hasBinding(name)) return;

      if (path.findParent(p => p.isTSType())) return;

      if (!path.isReferencedIdentifier()) return;

      if (
        path.parentPath.isMemberExpression() &&
        path.parentPath.node.property === path.node &&
        !path.parentPath.node.computed
      ) {
        return;
      }

      if (
        path.parentPath.isObjectProperty() &&
        path.parentPath.node.key === path.node &&
        !path.parentPath.node.computed
      ) {
        return;
      }

      path.replaceWith(t.memberExpression(t.identifier('ctx'), t.identifier(name)));
      path.skip();
    }
  });

  const stmt = ast.program.body[0] as t.ExpressionStatement;
  return generate(stmt.expression).code;
}
