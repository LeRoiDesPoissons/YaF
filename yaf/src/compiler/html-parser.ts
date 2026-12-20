import { ParsedElement, ParsedNode } from './types';

const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr'
]);

function getLineCol(src: string, index: number): { line: number; column: number } {
  let line = 1;
  let lastNewline = -1;
  for (let k = 0; k < index; k++) {
    if (src[k] === '\n') {
      line++;
      lastNewline = k;
    }
  }
  return { line, column: index - lastNewline };
}

export function parseTemplateHTML(html: string): ParsedNode[] {
  const cleaned = html.replace(/<!--[\s\S]*?-->/g, m => m.replace(/[^\n]/g, ' '));
  const root: ParsedElement = {
    type: 'element',
    tagName: 'root',
    attributes: new Map(),
    children: []
  };
  const stack: ParsedElement[] = [root];

  let i = 0;
  const len = cleaned.length;

  while (i < len) {
    if (cleaned[i] !== '<') {
      const nextTag = cleaned.indexOf('<', i);
      const end = nextTag === -1 ? len : nextTag;
      const text = cleaned.slice(i, end);
      if (text.trim()) {
        const loc = getLineCol(cleaned, i);
        stack[stack.length - 1].children.push({ type: 'text', text, ...loc });
      }
      i = end;
      continue;
    }

    if (cleaned[i + 1] === '/') {
      const closeEnd = cleaned.indexOf('>', i + 2);
      if (closeEnd === -1) break;
      if (stack.length > 1) stack.pop();
      i = closeEnd + 1;
      continue;
    }

    const tagStart = i;
    let j = i + 1;
    while (j < len && /[a-zA-Z0-9-]/.test(cleaned[j])) j++;
    const tagName = cleaned.slice(i + 1, j).toLowerCase();

    if (!tagName) {
      const loc = getLineCol(cleaned, i);
      stack[stack.length - 1].children.push({ type: 'text', text: '<', ...loc });
      i++;
      continue;
    }

    const attrs = new Map<string, string>();
    let isSelfClosing = false;

    while (j < len) {
      while (j < len && /\s/.test(cleaned[j])) j++;
      if (j >= len) break;

      if (cleaned[j] === '>') {
        j++;
        break;
      }
      if (cleaned[j] === '/' && cleaned[j + 1] === '>') {
        isSelfClosing = true;
        j += 2;
        break;
      }

      const nameStart = j;
      while (j < len && !/[\s=/>]/.test(cleaned[j])) j++;
      const attrName = cleaned.slice(nameStart, j);

      while (j < len && /\s/.test(cleaned[j])) j++;
      let attrVal = '';

      if (cleaned[j] === '=') {
        j++;
        while (j < len && /\s/.test(cleaned[j])) j++;
        if (cleaned[j] === '"' || cleaned[j] === "'") {
          const quote = cleaned[j++];
          const valStart = j;
          while (j < len && cleaned[j] !== quote) j++;
          attrVal = cleaned.slice(valStart, j);
          if (j < len) j++;
        } else {
          const valStart = j;
          while (j < len && !/[\s>]/.test(cleaned[j])) j++;
          attrVal = cleaned.slice(valStart, j);
        }
      }

      if (attrName) {
        attrs.set(attrName, attrVal);
      }
    }

    const loc = getLineCol(cleaned, tagStart);
    const el: ParsedElement = {
      type: 'element',
      tagName,
      attributes: attrs,
      children: [],
      ...loc
    };

    stack[stack.length - 1].children.push(el);

    if (!isSelfClosing && !VOID_TAGS.has(el.tagName)) {
      stack.push(el);
    }

    i = j;
  }

  return root.children;
}
