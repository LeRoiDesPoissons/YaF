import * as parser from '@babel/parser';
import traverseModule from '@babel/traverse';
import generateModule from '@babel/generator';
import * as t from '@babel/types';

const traverse = (traverseModule as any).default || traverseModule;
const generate = (generateModule as any).default || generateModule;

const GLOBALS = new Set([
  'Math', 'Date', 'JSON', 'Array', 'Object', 'String', 'Number', 'Boolean',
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
    Identifier(path: any) {
      const name: string = path.node.name;

      // Skip local loop vars (*for item), $event, ctx, and JS globals
      if (localSet.has(name) || GLOBALS.has(name)) return;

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
