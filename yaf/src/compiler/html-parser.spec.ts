import { describe, it, expect } from 'vitest';
import { parseTemplateHTML } from './html-parser';

describe('parseTemplateHTML', () => {
  it('handles > inside quoted attributes and tracks line/column', () => {
    const html = `<div *if="count > 0" @click="x => select(x)">\n  <span>Hello</span>\n</div>`;
    const nodes = parseTemplateHTML(html);

    expect(nodes).toHaveLength(1);
    const div = nodes[0];
    expect(div.type).toBe('element');
    if (div.type === 'element') {
      expect(div.attributes.get('*if')).toBe('count > 0');
      expect(div.attributes.get('@click')).toBe('x => select(x)');
      expect(div.line).toBe(1);
      expect(div.column).toBe(1);
      expect(div.children[0].line).toBe(2);
    }
  });

  it('handles void elements without consuming siblings', () => {
    const nodes = parseTemplateHTML(`<input type="text"><br><p>Next</p>`);
    expect(nodes).toHaveLength(3);
  });
});
