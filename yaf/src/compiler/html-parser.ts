import { ParsedElement, ParsedNode } from './types';

const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr'
]);

export function parseTemplateHTML(html: string): ParsedNode[] {
  const cleaned = html.replace(/<!--[\s\S]*?-->/g, '');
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
        stack[stack.length - 1].children.push({ type: 'text', text });
      }
      i = end;
      continue;
    }

    // Closing tag: </tagName>
    if (cleaned[i + 1] === '/') {
      const closeEnd = cleaned.indexOf('>', i + 2);
      if (closeEnd === -1) break;
      if (stack.length > 1) stack.pop();
      i = closeEnd + 1;
      continue;
    }

    // Opening tag: <tagName ...>
    let j = i + 1;
    while (j < len && /[a-zA-Z0-9-]/.test(cleaned[j])) j++;
    const tagName = cleaned.slice(i + 1, j).toLowerCase();

    if (!tagName) {
      // Stray '<' treated as text
      stack[stack.length - 1].children.push({ type: 'text', text: '<' });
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

      // Parse attribute name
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
          if (j < len) j++; // skip closing quote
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

    const el: ParsedElement = {
      type: 'element',
      tagName,
      attributes: attrs,
      children: []
    };

    stack[stack.length - 1].children.push(el);

    if (!isSelfClosing && !VOID_TAGS.has(el.tagName)) {
      stack.push(el);
    }

    i = j;
  }

  return root.children;
}