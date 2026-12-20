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
  'Error', 'Map', 'Set', 'Promise', 'RegExp', 'Symbol', 'BigInt', 'Intl',
  'parseInt', 'parseFloat', 'isNaN', 'isFinite', 'encodeURIComponent', 'decodeURIComponent',
  'console', 'window', 'document', 'undefined', 'null', 'true', 'false', 'NaN', 'Infinity'
]);

export function compileExpression(expr: string, localVars: string[] = []): string {
  const trimmed = expr.trim();
  if (!trimmed) return '';

  const localSet = new Set([...localVars, '$event', 'ctx']);

  // Parse as an expression by wrapping in parentheses
  const ast = parser.parse(`(${trimmed})`, {
    sourceType: 'module',
    plugins: ['typescript']
  });

  traverse(ast, {
    Identifier(path: NodePath<t.Identifier>) {
      const name: string = path.node.name;

      // Skip local loop vars (*for item), $event, ctx, JS globals, and lexical bindings (e.g. arrow fn params)
      if (localSet.has(name) || GLOBALS.has(name) || path.scope.hasBinding(name)) return;

      // Skip binding identifiers themselves (e.g. parameter declarations in arrow functions)
      if (!path.isReferencedIdentifier()) return;

      // Skip property access keys: in `user.name`, rewrite `user` -> `ctx.user`, NOT `.name`
      if (
        path.parentPath.isMemberExpression() &&
        path.parentPath.node.property === path.node &&
        !path.parentPath.node.computed
      ) {
        return;
      }

      // Skip object literal keys: `{ active: isActive }` -> `{ active: ctx.isActive }`
      if (
        path.parentPath.isObjectProperty() &&
        path.parentPath.node.key === path.node &&
        !path.parentPath.node.computed
      ) {
        return;
      }

      // Rewrite `foo` -> `ctx.foo`
      path.replaceWith(t.memberExpression(t.identifier('ctx'), t.identifier(name)));
      path.skip();
    }
  });

  const stmt = ast.program.body[0] as t.ExpressionStatement;
  return generate(stmt.expression).code;
}
