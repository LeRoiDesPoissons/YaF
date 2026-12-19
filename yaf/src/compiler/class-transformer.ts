import * as parser from '@babel/parser';
import traverseModule from '@babel/traverse';
import generateModule from '@babel/generator';
import * as t from '@babel/types';

const traverse = (traverseModule as any).default || traverseModule;
const generate = (generateModule as any).default || generateModule;

export interface ComponentMeta {
  selector?: string;
  templateUrl?: string;
  styleUrl?: string;
}

export interface TransformResult {
  isComponent: boolean;
  hasInjectable: boolean;
  className: string;
  meta: ComponentMeta;
  code: string;
}

export function transformComponentClass(sourceCode: string): TransformResult {
  const ast = parser.parse(sourceCode, {
    sourceType: 'module',
    plugins: ['typescript', 'decorators-legacy']
  });

  const meta: ComponentMeta = {};
  let className = '';
  let isComponent = false;
  let hasInjectable = false;

  traverse(ast, {
    ClassDeclaration(classPath: any) {
      const decorators = classPath.node.decorators;
      if (!decorators) return;

      const injDec = decorators.find(
        (d: any) =>
          t.isCallExpression(d.expression) &&
          t.isIdentifier(d.expression.callee, { name: 'Injectable' })
      );
      if (injDec) {
        hasInjectable = true;
        injectConstructorDeps(classPath, false);
      }

      const compDec = decorators.find(
        (d: any) =>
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
            (meta as any)[prop.key.name] = prop.value.value;
          }
        });

        classPath.node.decorators = decorators.filter((d: any) => d !== compDec);
        classPath.node.superClass = t.identifier('BaseComponent');
        injectConstructorDeps(classPath, true);
      }
    }
  });

  return {
    isComponent,
    hasInjectable,
    className,
    meta,
    code: generate(ast).code
  };
}

function injectConstructorDeps(classPath: any, isComponent: boolean) {
  const ctor = classPath.node.body.body.find(
    (m: any): m is t.ClassMethod => t.isClassMethod(m) && m.kind === 'constructor'
  );
  if (!ctor) return;

  const paramTypes: t.Identifier[] = [];
  const paramNames: string[] = [];

  ctor.params.forEach((param: any) => {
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
      (stmt: any) =>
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
    (stmt: any) =>
      t.isExpressionStatement(stmt) &&
      t.isCallExpression(stmt.expression) &&
      t.isSuper(stmt.expression.callee)
  );
  ctor.body.body.splice(superIdx + 1, 0, ...resolveStmts);
}