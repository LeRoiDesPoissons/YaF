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

      const forAttr = node.attributes.get('*for');
      if (forAttr) {
        const parts = forAttr.split(';').map(s => s.trim()).filter(Boolean);
        const [itemVar, listExpr] = parts[0].split(' of ').map(s => s.trim());
        let indexVar = '__idx';
        let trackExprRaw: string | undefined;

        for (let p = 1; p < parts.length; p++) {
          const part = parts[p];
          if (part.startsWith('trackBy:')) {
            trackExprRaw = part.replace('trackBy:', '').trim();
          } else if (part.startsWith('index as ')) {
            indexVar = part.replace('index as ', '').trim();
          }
        }

        const nextLocals = [...localVars, itemVar, indexVar];
        const compiledList = compileExpression(listExpr, localVars);
        const keyExpr = trackExprRaw
          ? compileExpression(trackExprRaw, nextLocals)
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
            (${itemVar}, ${indexVar}) => ${keyExpr},
            (__initItem, __initIdx) => {
              let ${itemVar} = __initItem;
              let ${indexVar} = __initIdx;
              ${rowMount.join('\n')}
              return {
                el: ${rowRootVar},
                update: (__nextItem, __nextIdx) => {
                  ${itemVar} = __nextItem;
                  ${indexVar} = __nextIdx;
                  ${rowUpdate.join('\n')}
                }
              };
            }
          );
        `);
        return;
      }

      const ifAttr = node.attributes.get('*if');
      if (ifAttr) {
        const anchorRef = `${prefix}anchor_${idCounter++}`;
        const compiledCond = compileExpression(ifAttr, localVars);
        mOut.push(`${decl}${anchorRef} = document.createComment('*if');`);
        mOut.push(`${parentExpr}.appendChild(${anchorRef});`);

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

      if (node.attributes.has('*else')) {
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
      if (attr === '*for' || attr === '*if' || attr === '*else') continue;

      if (attr.startsWith('@')) {

        const eventName = attr.slice(1);
        const handler = val.includes('(') || val.includes('=')
          ? compileExpression(val, localVars)
          : `${compileExpression(val, localVars)}($event)`;
        mOut.push(`${elRef}.addEventListener('${eventName}', ($event) => { ${handler}; });`);
      } else if (attr.startsWith('[(') && attr.endsWith(')]')) {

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

        const className = attr.slice(7, -1);
        const condExpr = compileExpression(val, localVars);
        uOut.push(`${elRef}.classList.toggle('${className}', Boolean(${condExpr}));`);
      } else if (attr.startsWith('[style.') && attr.endsWith(']')) {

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

    compileChildren(node.children, elRef, mOut, uOut, localVars, prefix);
  }

  function compileChildren(
    children: ParsedNode[],
    parentExpr: string,
    mOut: string[],
    uOut: string[],
    localVars: string[],
    prefix: string
  ) {
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      if (child.type === 'element' && child.attributes.has('*if')) {
        const nextSibling = children[i + 1];
        if (nextSibling && nextSibling.type === 'element' && nextSibling.attributes.has('*else')) {
          const anchorRef = `${prefix}anchor_${idCounter++}`;
          const ifElRef = `${prefix}el_${idCounter++}`;
          const elseElRef = `${prefix}el_${idCounter++}`;
          const decl = prefix ? '' : 'const ';
          const compiledCond = compileExpression(child.attributes.get('*if')!, localVars);

          mOut.push(`${decl}${anchorRef} = document.createComment('*if/*else');`);
          mOut.push(`${parentExpr}.appendChild(${anchorRef});`);

          const ifUpdate: string[] = [];
          const elseUpdate: string[] = [];
          buildSingleElement(child, ifElRef, 'null', mOut, ifUpdate, localVars, prefix);
          buildSingleElement(nextSibling, elseElRef, 'null', mOut, elseUpdate, localVars, prefix);

          uOut.push(`
            if (${compiledCond}) {
              if (${elseElRef}.parentNode) ${elseElRef}.parentNode.removeChild(${elseElRef});
              ${ifUpdate.join('\n')}
              if (!${ifElRef}.parentNode) ${anchorRef}.after(${ifElRef});
            } else {
              if (${ifElRef}.parentNode) ${ifElRef}.parentNode.removeChild(${ifElRef});
              ${elseUpdate.join('\n')}
              if (!${elseElRef}.parentNode) ${anchorRef}.after(${elseElRef});
            }
          `);
          i++; 
          continue;
        }
      }
      compileSubtree(child, parentExpr, mOut, uOut, localVars, prefix);
    }
  }

  compileChildren(nodes, 'this.__root', mountLines, updateLines, [], 'this._nodes.');
  return {
    mountCode: mountLines.join('\n'),
    updateCode: updateLines.join('\n')
  };
}
