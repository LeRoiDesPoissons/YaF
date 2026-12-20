import { parseTemplateHTML } from './html-parser';
import { compileExpression } from './expression-compiler';
import { ParsedElement, ParsedNode } from './types';

export function compileTemplate(html: string): { mountCode: string; updateCode: string } {
  const nodes = parseTemplateHTML(html);
  const mountLines: string[] = [];
  const updateLines: string[] = [];
  let idCounter = 0;

  function compileSubtree(
    node: ParsedNode,
    parentExpr: string,
    mOut: string[],
    uOut: string[],
    localVars: string[] = [],
    prefix = 'this._nodes.'
  ) {
    if (node.type === 'text') {
      const tRef = `${prefix}t_${idCounter++}`;
      const decl = prefix ? '' : 'const ';

      if (node.text.includes('{{')) {
        const expr =
          '`' +
          node.text.replace(/\{\{(.*?)\}\}/g, (_: string, code: string) => {
            return `\${${compileExpression(code, localVars)}}`;
          }) +
          '`';
        const valVar = `__v_${idCounter++}`;
        mOut.push(`${decl}${tRef} = document.createTextNode('');`);
        mOut.push(`${parentExpr}.appendChild(${tRef});`);
        uOut.push(`const ${valVar} = ${expr}; if (${tRef}.nodeValue !== ${valVar}) { ${tRef}.nodeValue = ${valVar}; }`);
      } else {
        mOut.push(`${parentExpr}.appendChild(document.createTextNode(${JSON.stringify(node.text)}));`);
      }
      return;
    }

    if (node.type === 'element') {
      const elRef = `${prefix}el_${idCounter++}`;
      const decl = prefix ? '' : 'const ';

      // 1. Keyed *for="item of items; trackBy: item.id"
      const forAttr = node.attributes.get('*for');
      if (forAttr) {
        const [loopPart, trackPart] = forAttr.split(';').map(s => s.trim());
        const [itemVar, listExpr] = loopPart.split(' of ').map(s => s.trim());
        const nextLocals = [...localVars, itemVar];
        const compiledList = compileExpression(listExpr, localVars);
        const keyExpr = trackPart
          ? compileExpression(trackPart.replace('trackBy:', '').trim(), nextLocals)
          : itemVar;

        const anchorRef = `${prefix}anchor_${idCounter++}`;
        const poolId = `pool_${idCounter++}`;

        mOut.push(`${decl}${anchorRef} = document.createComment('*for');`);
        mOut.push(`${parentExpr}.appendChild(${anchorRef});`);

        const rowMount: string[] = [];
        const rowUpdate: string[] = [];
        const rowRootVar = `row_${idCounter++}`;

        buildSingleElement(node, rowRootVar, 'null', rowMount, rowUpdate, nextLocals, '');

        uOut.push(`
          __reconcileList(
            this.__keyedPools,
            '${poolId}',
            ${anchorRef},
            ${compiledList} || [],
            (${itemVar}) => ${keyExpr},
            (__initItem) => {
              let ${itemVar} = __initItem;
              ${rowMount.join('\n')}
              return {
                el: ${rowRootVar},
                update: (__nextItem) => {
                  ${itemVar} = __nextItem;
                  ${rowUpdate.join('\n')}
                }
              };
            }
          );
        `);
        return;
      }

      // 2. Conditional *if="!loading && task"
      const ifAttr = node.attributes.get('*if');
      if (ifAttr) {
        const anchorRef = `${prefix}anchor_${idCounter++}`;
        const compiledCond = compileExpression(ifAttr, localVars);
        mOut.push(`${decl}${anchorRef} = document.createComment('*if');`);
        mOut.push(`${parentExpr}.appendChild(${anchorRef});`);

        // Collect child updates separately so they ONLY run when `compiledCond` is truthy!
        const childUpdate: string[] = [];
        buildSingleElement(node, elRef, 'null', mOut, childUpdate, localVars, prefix);

        uOut.push(`
          if (${compiledCond}) {
            ${childUpdate.join('\n')}
            if (!${elRef}.parentNode) ${anchorRef}.after(${elRef});
          } else if (${elRef}.parentNode) {
            ${elRef}.parentNode.removeChild(${elRef});
          }
        `);
        return;
      }

      buildSingleElement(node, elRef, parentExpr, mOut, uOut, localVars, prefix);
    }
  }

  function buildSingleElement(
    node: ParsedElement,
    elRef: string,
    parentExpr: string,
    mOut: string[],
    uOut: string[],
    localVars: string[],
    prefix = 'this._nodes.'
  ) {
    const decl = elRef.startsWith('this._nodes.') ? '' : 'const ';
    mOut.push(`${decl}${elRef} = document.createElement('${node.tagName}');`);

    for (const [attr, val] of node.attributes.entries()) {
      if (attr === '*for' || attr === '*if') continue;

      if (attr.startsWith('@')) {
        // Event binding: @click="count++" or @remove="removeTodo($event)"
        const eventName = attr.slice(1);
        const handler = val.includes('(') || val.includes('=')
          ? compileExpression(val, localVars)
          : `${compileExpression(val, localVars)}($event)`;
        mOut.push(`${elRef}.addEventListener('${eventName}', ($event) => { ${handler}; });`);
      } else if (attr.startsWith('[(') && attr.endsWith(')]')) {
        // Two-way binding: [(value)]="draft" or [(checked)]="isDone"
        const propName = attr.slice(2, -2);
        const targetExpr = compileExpression(val, localVars);
        const normalizedVal = propName === 'checked' ? `Boolean(${targetExpr})` : `(${targetExpr} ?? '')`;
        uOut.push(`if (${elRef}['${propName}'] !== ${normalizedVal}) { ${elRef}['${propName}'] = ${normalizedVal}; }`);
        const eventName = propName === 'checked' ? 'change' : propName === 'value' ? 'input' : `${propName}Change`;
        mOut.push(`
          ${elRef}.addEventListener('${eventName}', ($event) => {
            const nextVal = $event instanceof CustomEvent ? $event.detail : $event.target['${propName}'];
            ${targetExpr} = nextVal;
          });
        `);
      } else if (attr.startsWith('[class.') && attr.endsWith(']')) {
        // Conditional class binding: [class.completed]="item.done"
        const className = attr.slice(7, -1);
        const condExpr = compileExpression(val, localVars);
        uOut.push(`${elRef}.classList.toggle('${className}', Boolean(${condExpr}));`);
      } else if (attr.startsWith('[style.') && attr.endsWith(']')) {
        // Dynamic style binding: [style.color]="isUrgent ? 'red' : 'inherit'"
        const styleProp = attr.slice(7, -1);
        const styleExpr = compileExpression(val, localVars);
        uOut.push(`${elRef}.style['${styleProp}'] = ${styleExpr};`);
      } else if (attr === '[formControl]') {
        const ctrlExpr = compileExpression(val, localVars);
        uOut.push(`
          if (${ctrlExpr}) {
            const prop = ${elRef}.type === 'checkbox' ? 'checked' : 'value';
            if (${elRef}[prop] !== ${ctrlExpr}.value) {
              ${elRef}[prop] = ${ctrlExpr}.value ?? '';
            }
          }
        `);
        mOut.push(`
          ${elRef}.addEventListener('input', () => {
            const ctrl = ${ctrlExpr};
            if (!ctrl) return;
            const nextVal = ${elRef}.type === 'checkbox' ? ${elRef}.checked : ${elRef}.value;
            ctrl.setValue(nextVal);
            this.__triggerUpdate();
          });
          ${elRef}.addEventListener('blur', () => {
            const ctrl = ${ctrlExpr};
            if (ctrl) {
              ctrl.markAsTouched();
              this.__triggerUpdate();
            }
          });
        `);
      } else if (attr.startsWith('[') && attr.endsWith(']')) {
        // Property binding: [to]="'/todos/' + item.id"
        const propName = attr.slice(1, -1);
        const propExpr = compileExpression(val, localVars);
        const valVar = `__p_${idCounter++}`;
        uOut.push(`const ${valVar} = ${propExpr}; if (${elRef}['${propName}'] !== ${valVar}) { ${elRef}['${propName}'] = ${valVar}; }`);
      } else {
        mOut.push(`${elRef}.setAttribute('${attr}', ${JSON.stringify(val)});`);
      }
    }

    if (parentExpr !== 'null') {
      mOut.push(`${parentExpr}.appendChild(${elRef});`);
    }

    node.children.forEach(child => compileSubtree(child, elRef, mOut, uOut, localVars, prefix));
  }

  nodes.forEach(child => compileSubtree(child, 'this.__root', mountLines, updateLines));
  return {
    mountCode: mountLines.join('\n'),
    updateCode: updateLines.join('\n')
  };
}
