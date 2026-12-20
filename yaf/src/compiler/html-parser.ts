import { ParsedElement, ParsedNode } from './types';

const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr'
]);

const ENTITY_MAP: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00A0'
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g, (match, entity: string) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      const code = parseInt(entity.slice(2), 16);
      return Number.isNaN(code) ? match : String.fromCodePoint(code);
    }
    if (entity.startsWith('#')) {
      const code = parseInt(entity.slice(1), 10);
      return Number.isNaN(code) ? match : String.fromCodePoint(code);
    }
    return ENTITY_MAP[entity] ?? match;
  });
}

function buildLineOffsets(src: string): number[] {
  const offsets = [0];
  for (let k = 0; k < src.length; k++) {
    if (src[k] === '\n') offsets.push(k + 1);
  }
  return offsets;
}

function getLineCol(offsets: number[], index: number): { line: number; column: number } {
  let lo = 0;
  let hi = offsets.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (offsets[mid] <= index) lo = mid + 1;
    else hi = mid - 1;
  }
  const lineIdx = Math.max(0, hi);
  return { line: lineIdx + 1, column: index - offsets[lineIdx] + 1 };
}

function findNextTagStart(src: string, start: number): number {
  const len = src.length;
  let i = start;
  while (i < len) {
    if (src[i] === '{' && src[i + 1] === '{') {
      i += 2;
      let quote: string | null = null;
      while (i < len) {
        const ch = src[i];
        if (quote) {
          if (ch === quote && src[i - 1] !== '\\') quote = null;
          i++;
          continue;
        }
        if (ch === '"' || ch === "'" || ch === '`') {
          quote = ch;
          i++;
          continue;
        }
        if (ch === '}' && src[i + 1] === '}') {
          i += 2;
          break;
        }
        i++;
      }
      continue;
    }
    if (src[i] === '<') return i;
    i++;
  }
  return len;
}

/**
 * Parses a YAF component HTML template into a lightweight AST with 1-based line and column locations.
 */
export function parseTemplateHTML(html: string): ParsedNode[] {
  const cleaned = html.replace(/<!--[\s\S]*?-->/g, m => m.replace(/[^\n]/g, ' '));
  const lineOffsets = buildLineOffsets(cleaned);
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
      const end = findNextTagStart(cleaned, i);
      const rawText = cleaned.slice(i, end);
      if (rawText.trim()) {
        const loc = getLineCol(lineOffsets, i);
        const text = rawText.includes('{{') ? rawText : decodeEntities(rawText);
        stack[stack.length - 1].children.push({ type: 'text', text, ...loc });
      }
      i = end;
      continue;
    }

    if (cleaned[i + 1] === '/') {
      const closeEnd = cleaned.indexOf('>', i + 2);
      if (closeEnd === -1) break;
      const closeName = cleaned.slice(i + 2, closeEnd).trim().toLowerCase();
      for (let s = stack.length - 1; s >= 1; s--) {
        if (stack[s].tagName.toLowerCase() === closeName) {
          stack.length = s;
          break;
        }
      }
      i = closeEnd + 1;
      continue;
    }

    const tagStart = i;
    let j = i + 1;
    while (j < len && /[a-zA-Z0-9-]/.test(cleaned[j])) j++;
    const rawTagName = cleaned.slice(i + 1, j);
    const inSvg = stack.some(el => el.tagName.toLowerCase() === 'svg');
    const tagName = inSvg ? rawTagName : rawTagName.toLowerCase();

    if (!tagName) {
      const loc = getLineCol(lineOffsets, i);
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
      if (cleaned[j] === '/') {
        j++;
        continue;
      }

      const nameStart = j;
      while (j < len && !/[\s=/>]/.test(cleaned[j])) j++;
      const attrName = cleaned.slice(nameStart, j);

      if (!attrName) {
        j++;
        continue;
      }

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

      attrs.set(attrName, attrVal);
    }

    const loc = getLineCol(lineOffsets, tagStart);
    const el: ParsedElement = {
      type: 'element',
      tagName,
      attributes: attrs,
      children: [],
      ...loc
    };

    stack[stack.length - 1].children.push(el);

    if (!isSelfClosing && !VOID_TAGS.has(el.tagName.toLowerCase())) {
      stack.push(el);
    }

    i = j;
  }

  return root.children;
}
