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

  it('preserves < inside {{ }} interpolations without hanging or splitting', () => {
    const nodes = parseTemplateHTML(`<span>{{ count < 10 && a<b }}</span>`);
    expect(nodes).toHaveLength(1);
    const span = nodes[0];
    expect(span.type).toBe('element');
    if (span.type === 'element') {
      expect(span.children).toHaveLength(1);
      expect(span.children[0]).toMatchObject({ type: 'text', text: '{{ count < 10 && a<b }}' });
    }
  });

  it('does not hang on stray slashes in tag attributes and decodes HTML entities', () => {
    const nodes = parseTemplateHTML(`<div / class="ok">A &amp; B</div>`);
    expect(nodes).toHaveLength(1);
    const div = nodes[0];
    if (div.type === 'element') {
      expect(div.attributes.get('class')).toBe('ok');
      expect(div.children[0]).toMatchObject({ type: 'text', text: 'A & B' });
    }
  });
});
