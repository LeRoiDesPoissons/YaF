import * as parser from '@babel/parser';
import traverseModule, { NodePath } from '@babel/traverse';
import generateModule from '@babel/generator';
import * as t from '@babel/types';
import { ComponentMeta, TransformResult } from './types';

type TraverseFn = typeof traverseModule;
type GenerateFn = typeof generateModule;

const traverse: TraverseFn =
  (traverseModule as unknown as { default?: TraverseFn }).default ?? traverseModule;
const generate: GenerateFn =
  (generateModule as unknown as { default?: GenerateFn }).default ?? generateModule;

export function transformComponentClass(sourceCode: string, filename = 'component.ts'): TransformResult {
  const ast = parser.parse(sourceCode, {
    sourceType: 'module',
    plugins: ['typescript', 'decorators-legacy']
  });

  const meta: ComponentMeta = {};
  let className = '';
  let isComponent = false;
  let hasInjectable = false;

  traverse(ast, {
    ClassDeclaration(classPath: NodePath<t.ClassDeclaration>) {
      const decorators = classPath.node.decorators;
      if (!decorators) return;

      const injDec = decorators.find(
        (d: t.Decorator) =>
          t.isCallExpression(d.expression) &&
          t.isIdentifier(d.expression.callee, { name: 'Injectable' })
      );
      if (injDec) {
        hasInjectable = true;
        injectConstructorDeps(classPath, false);
      }

      const compDec = decorators.find(
        (d: t.Decorator) =>
          t.isCallExpression(d.expression) &&
          t.isIdentifier(d.expression.callee, { name: 'Component' })
      );

      if (compDec && t.isCallExpression(compDec.expression)) {
        isComponent = true;
        className = classPath.node.id!.name;
        const arg = compDec.expression.arguments[0] as t.ObjectExpression;

        arg.properties.forEach(prop => {
          if (
            t.isObjectProperty(prop) &&
            t.isIdentifier(prop.key) &&
            t.isStringLiteral(prop.value)
          ) {
            const key = prop.key.name;
            if (key === 'selector' || key === 'templateUrl' || key === 'styleUrl') {
              meta[key] = prop.value.value;
            }
          }
        });

        classPath.node.decorators = decorators.filter((d: t.Decorator) => d !== compDec);
        classPath.node.superClass = t.identifier('BaseComponent');
        injectConstructorDeps(classPath, true);
      }
    }
  });

  const output = generate(ast, {
    sourceMaps: true,
    sourceFileName: filename
  }, sourceCode);

  return {
    isComponent,
    hasInjectable,
    className,
    meta,
    code: output.code,
    map: output.map
  };
}

function injectConstructorDeps(classPath: NodePath<t.ClassDeclaration>, isComponent: boolean) {
  const ctor = classPath.node.body.body.find(
    (m): m is t.ClassMethod => t.isClassMethod(m) && m.kind === 'constructor'
  );
  if (!ctor) return;

  const paramTypes: t.Identifier[] = [];
  const paramNames: string[] = [];

  ctor.params.forEach(param => {
    const actualParam = t.isTSParameterProperty(param) ? param.parameter : param;
    if (
      t.isIdentifier(actualParam) &&
      actualParam.typeAnnotation &&
      t.isTSTypeAnnotation(actualParam.typeAnnotation) &&
      t.isTSTypeReference(actualParam.typeAnnotation.typeAnnotation) &&
      t.isIdentifier(actualParam.typeAnnotation.typeAnnotation.typeName)
    ) {
      paramTypes.push(t.identifier(actualParam.typeAnnotation.typeAnnotation.typeName.name));
      paramNames.push(actualParam.name);
    }
  });

  if (paramTypes.length === 0) return;

  classPath.node.body.body.unshift(
    t.classProperty(
      t.identifier('__inject'),
      t.arrayExpression(paramTypes),
      null,
      null,
      false,
      true
    )
  );

  if (isComponent) {
    const hasSuper = ctor.body.body.some(
      stmt =>
        t.isExpressionStatement(stmt) &&
        t.isCallExpression(stmt.expression) &&
        t.isSuper(stmt.expression.callee)
    );
    if (!hasSuper) {
      ctor.body.body.unshift(t.expressionStatement(t.callExpression(t.super(), [])));
    }
  }

  const resolveStmts = paramNames.map((name, idx) =>
    t.expressionStatement(
      t.assignmentExpression(
        '=',
        t.memberExpression(t.thisExpression(), t.identifier(name)),
        t.callExpression(
          t.memberExpression(t.identifier('__Injector'), t.identifier('resolve')),
          [paramTypes[idx]]
        )
      )
    )
  );

  const superIdx = ctor.body.body.findIndex(
    stmt =>
      t.isExpressionStatement(stmt) &&
      t.isCallExpression(stmt.expression) &&
      t.isSuper(stmt.expression.callee)
  );
  ctor.body.body.splice(superIdx + 1, 0, ...resolveStmts);
}