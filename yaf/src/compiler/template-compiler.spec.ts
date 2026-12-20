import { describe, it, expect } from 'vitest';
import { compileTemplate } from './template-compiler';
import { typeCheckTemplate } from './typecheck';

describe('compileTemplate & typeCheckTemplate', () => {
  it('escapes backticks in interpolated text and supports multiline interpolations', () => {
    const { updateCode } = compileTemplate('<p>Use `code` {{ \n name \n }}</p>');
    expect(updateCode).toContain('`Use \\`code\\` ${ctx.name}`');
  });

  it('isolates nested *for pools per outer row', () => {
    const { updateCode } = compileTemplate(
      '<ul><li *for="g of groups"><span *for="i of g.items">{{ i }}</span></li></ul>'
    );
    expect(updateCode).toContain('new Map()');
    expect(updateCode).not.toMatch(/__reconcileList\(\s*this\.__keyedPools,\s*'pool_7'/);
  });

  it('compiles @click count++ and arrow handlers cleanly', () => {
    const inc = compileTemplate('<button @click="count++">+</button>').mountCode;
    expect(inc).toContain('ctx.count++;');
    const arrow = compileTemplate('<button @click="() => save()">Save</button>').mountCode;
    expect(arrow).toContain('(() => ctx.save())($event)');
  });

  it('typechecks index as i, duplicate *for variable names, and $event.target', () => {
    const code = 'export class TestComp { items = [1, 2]; onIn(v: string) {} }';
    const html = `
      <div *for="x of items; index as i">{{ x }} {{ i }}</div>
      <div *for="x of items">{{ x }}</div>
      <input @input="onIn($event.target.value)" />
    `;
    const errors = typeCheckTemplate('test.component.ts', code, 'TestComp', html);
    expect(errors).toEqual([]);
  });
});
