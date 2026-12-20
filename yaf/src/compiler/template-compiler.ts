import { parseTemplateHTML } from './html-parser';
import { compileExpression } from './expression-compiler';
import { ParsedElement, ParsedNode } from './types';

const DOM_PROP_MAP: Record<string, string> = {
  readonly: 'readOnly',
  colspan: 'colSpan',
  rowspan: 'rowSpan',
  tabindex: 'tabIndex',
  for: 'htmlFor',
  maxlength: 'maxLength',
  minlength: 'minLength',
  contenteditable: 'contentEditable'
};

function escapeTemplateLiteral(str: string): string {
  return str.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
}

function compileInterpolation(text: string, localVars: string[]): string {
  let result = '`';
  let lastIndex = 0;
  const regex = /\{\{([\s\S]*?)\}\}/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    result += escapeTemplateLiteral(text.slice(lastIndex, match.index));
    result += `\${${compileExpression(match[1], localVars)}}`;
    lastIndex = regex.lastIndex;
  }
  result += escapeTemplateLiteral(text.slice(lastIndex));
  result += '`';
  return result;
}

function compileEventHandler(rawVal: string, localVars: string[]): string {
  const trimmed = rawVal.trim();
  const compiled = compileExpression(trimmed, localVars);
  if (/^[a-zA-Z_$][\w$.]*$/.test(trimmed)) {
    return `${compiled}($event)`;
  }
  if (/^(async\s*)?(\([^)]*\)|[a-zA-Z_$][\w$]*)\s*=>/.test(trimmed)) {
    return `(${compiled})($event)`;
  }
  return compiled;
}

/**
 * Compiles a YAF HTML template into direct DOM `mountCode` and reactive `updateCode` statements.
 */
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
    prefix = 'this._nodes.',
    poolsExpr = 'this.__keyedPools',
    inSvg = false
  ) {
    if (node.type === 'text') {
      const tRef = `${prefix}t_${idCounter++}`;
      const decl = prefix ? '' : 'const ';

      if (node.text.includes('{{')) {
        const expr = compileInterpolation(node.text, localVars);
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
        const ofIdx = parts[0].indexOf(' of ');
        const itemVar = parts[0].slice(0, ofIdx).trim().replace(/^let\s+/, '');
        const listExpr = parts[0].slice(ofIdx + 4).trim();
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
        const rowPoolsVar = `__rowPools_${idCounter++}`;

        mOut.push(`${decl}${anchorRef} = document.createComment('*for');`);
        mOut.push(`${parentExpr}.appendChild(${anchorRef});`);

        const rowMount: string[] = [];
        const rowUpdate: string[] = [];
        const rowRootVar = `row_${idCounter++}`;

        buildSingleElement(node, rowRootVar, 'null', rowMount, rowUpdate, nextLocals, '', rowPoolsVar, inSvg);

        uOut.push(`
          __reconcileList(
            ${poolsExpr},
            '${poolId}',
            ${anchorRef},
            ${compiledList} || [],
            (${itemVar}, ${indexVar}) => ${keyExpr},
            (__initItem, __initIdx) => {
              let ${itemVar} = __initItem;
              let ${indexVar} = __initIdx;
              const ${rowPoolsVar} = new Map();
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
        buildSingleElement(node, elRef, 'null', mOut, childUpdate, localVars, prefix, poolsExpr, inSvg);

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

      buildSingleElement(node, elRef, parentExpr, mOut, uOut, localVars, prefix, poolsExpr, inSvg);
    }
  }

  function buildSingleElement(
    node: ParsedElement,
    elRef: string,
    parentExpr: string,
    mOut: string[],
    uOut: string[],
    localVars: string[],
    prefix = 'this._nodes.',
    poolsExpr = 'this.__keyedPools',
    inSvg = false
  ) {
    const isSvg = inSvg || node.tagName.toLowerCase() === 'svg';
    const decl = elRef.startsWith('this._nodes.') ? '' : 'const ';
    if (isSvg) {
      mOut.push(`${decl}${elRef} = document.createElementNS('http://www.w3.org/2000/svg', '${node.tagName}');`);
    } else {
      mOut.push(`${decl}${elRef} = document.createElement('${node.tagName}');`);
    }

    const postChildUpdates: string[] = [];

    for (const [attr, val] of node.attributes.entries()) {
      if (attr === '*for' || attr === '*if' || attr === '*else') continue;

      if (attr.startsWith('@')) {
        const eventName = attr.slice(1);
        const handler = compileEventHandler(val, localVars);
        mOut.push(`${elRef}.addEventListener('${eventName}', ($event) => { ${handler}; });`);
      } else if (attr.startsWith('[(') && attr.endsWith(')]')) {
        const propName = attr.slice(2, -2);
        const targetExpr = compileExpression(val, localVars);
        const normalizedVal =
          propName === 'checked'
            ? `Boolean(${targetExpr})`
            : propName === 'value'
            ? `(${targetExpr} ?? '')`
            : targetExpr;
        const targetOut = node.tagName === 'select' && propName === 'value' ? postChildUpdates : uOut;
        targetOut.push(`if (${elRef}['${propName}'] !== ${normalizedVal}) { ${elRef}['${propName}'] = ${normalizedVal}; }`);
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
        const valVar = `__s_${idCounter++}`;
        if (styleProp.includes('-')) {
          uOut.push(`const ${valVar} = ${styleExpr}; ${elRef}.style.setProperty('${styleProp}', ${valVar} == null ? '' : String(${valVar}));`);
        } else {
          uOut.push(`const ${valVar} = ${styleExpr}; if (${elRef}.style['${styleProp}'] !== ${valVar}) { ${elRef}.style['${styleProp}'] = ${valVar}; }`);
        }
      } else if (attr.startsWith('[attr.') && attr.endsWith(']')) {
        const attrName = attr.slice(6, -1);
        const attrExpr = compileExpression(val, localVars);
        const valVar = `__a_${idCounter++}`;
        uOut.push(`const ${valVar} = ${attrExpr}; if (${valVar} === null || ${valVar} === undefined || ${valVar} === false) { ${elRef}.removeAttribute('${attrName}'); } else { ${elRef}.setAttribute('${attrName}', ${valVar} === true ? '' : String(${valVar})); }`);
      } else if (attr === '[formControl]') {
        const ctrlExpr = compileExpression(val, localVars);
        const boundVar = `__fcBound_${idCounter++}`;
        uOut.push(`
          if (${ctrlExpr}) {
            if (!${elRef}.${boundVar} && typeof ${ctrlExpr}.onChange === 'function') {
              ${elRef}.${boundVar} = true;
              const __unsub = ${ctrlExpr}.onChange(() => this.__triggerUpdate());
              this.__registerCleanup(__unsub);
            }
            const prop = ${elRef}.type === 'checkbox' ? 'checked' : 'value';
            const expected = prop === 'checked' ? Boolean(${ctrlExpr}.value) : (${ctrlExpr}.value ?? '');
            if (${elRef}[prop] !== expected) {
              ${elRef}[prop] = expected;
            }
          }
        `);
        const onInputCode = `
          const ctrl = ${ctrlExpr};
          if (!ctrl) return;
          const nextVal = ${elRef}.type === 'checkbox' ? ${elRef}.checked : ${elRef}.value;
          ctrl.setValue(nextVal);
          this.__triggerUpdate();
        `;
        mOut.push(`
          ${elRef}.addEventListener('input', () => { ${onInputCode} });
          ${elRef}.addEventListener('change', () => { ${onInputCode} });
          ${elRef}.addEventListener('blur', () => {
            const ctrl = ${ctrlExpr};
            if (ctrl) {
              ctrl.markAsTouched();
              this.__triggerUpdate();
            }
          });
        `);
      } else if (attr.startsWith('[') && attr.endsWith(']')) {
        const rawPropName = attr.slice(1, -1);
        const propName = DOM_PROP_MAP[rawPropName] ?? rawPropName;
        const propExpr = compileExpression(val, localVars);
        const valVar = `__p_${idCounter++}`;
        const targetOut = node.tagName === 'select' && propName === 'value' ? postChildUpdates : uOut;
        targetOut.push(`const ${valVar} = ${propExpr}; if (${elRef}['${propName}'] !== ${valVar}) { ${elRef}['${propName}'] = ${valVar}; }`);
      } else {
        mOut.push(`${elRef}.setAttribute('${attr}', ${JSON.stringify(val)});`);
      }
    }

    if (parentExpr !== 'null') {
      mOut.push(`${parentExpr}.appendChild(${elRef});`);
    }

    compileChildren(node.children, elRef, mOut, uOut, localVars, prefix, poolsExpr, isSvg);
    if (postChildUpdates.length > 0) {
      uOut.push(...postChildUpdates);
    }
  }

  function compileChildren(
    children: ParsedNode[],
    parentExpr: string,
    mOut: string[],
    uOut: string[],
    localVars: string[],
    prefix: string,
    poolsExpr: string,
    inSvg: boolean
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
          buildSingleElement(child, ifElRef, 'null', mOut, ifUpdate, localVars, prefix, poolsExpr, inSvg);
          buildSingleElement(nextSibling, elseElRef, 'null', mOut, elseUpdate, localVars, prefix, poolsExpr, inSvg);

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
      compileSubtree(child, parentExpr, mOut, uOut, localVars, prefix, poolsExpr, inSvg);
    }
  }

  compileChildren(nodes, 'this.__root', mountLines, updateLines, [], 'this._nodes.', 'this.__keyedPools', false);
  return {
    mountCode: mountLines.join('\n'),
    updateCode: updateLines.join('\n')
  };
}
