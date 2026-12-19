export interface ParsedText {
  type: 'text';
  text: string;
}

export interface ParsedElement {
  type: 'element';
  tagName: string;
  attributes: Map<string, string>;
  children: ParsedNode[];
}

export type ParsedNode = ParsedText | ParsedElement;

const VOID_TAGS = new Set(['input', 'img', 'br', 'hr', 'meta', 'link']);

export function parseTemplateHTML(html: string): ParsedNode[] {
  const cleaned = html.replace(/<!--[\s\S]*?-->/g, '');
  const root: ParsedElement = {
    type: 'element',
    tagName: 'root',
    attributes: new Map(),
    children: []
  };
  const stack: ParsedElement[] = [root];

  const tagRegex = /<\/?([a-zA-Z0-9-]+)([^>]*)>|([^<]+)/g;
  let match: RegExpExecArray | null;

  while ((match = tagRegex.exec(cleaned)) !== null) {
    const [full, tagName, rawAttrs, text] = match;

    if (text !== undefined) {
      if (text.trim()) {
        stack[stack.length - 1].children.push({ type: 'text', text });
      }
      continue;
    }

    if (full.startsWith('</')) {
      if (stack.length > 1) stack.pop();
      continue;
    }

    const attrs = new Map<string, string>();
    const cleanRawAttrs = (rawAttrs || '').replace(/\/\s*$/, '');
    const attrRegex = /([^\s=]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s"'>/]+)))?/g;
    let attrMatch: RegExpExecArray | null;
    while ((attrMatch = attrRegex.exec(cleanRawAttrs)) !== null) {
      attrs.set(attrMatch[1], attrMatch[2] ?? attrMatch[3] ?? attrMatch[4] ?? '');
    }

    const el: ParsedElement = {
      type: 'element',
      tagName: tagName.toLowerCase(),
      attributes: attrs,
      children: []
    };

    stack[stack.length - 1].children.push(el);

    const isSelfClosing = full.endsWith('/>') || VOID_TAGS.has(el.tagName);
    if (!isSelfClosing) {
      stack.push(el);
    }
  }

  return root.children;
}