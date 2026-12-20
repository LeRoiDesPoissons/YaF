import { describe, it, expect } from 'vitest';
import { Form } from './form';
import { FormField } from './form-field';
import { Validators } from './validators';

describe('Form & FormField', () => {
  it('validates fields and resets to initial values', () => {
    const form = new Form({
      title: new FormField('Initial', [Validators.required, Validators.minLength(3)]),
      done: new FormField(false)
    });

    expect(form.valid).toBe(true);
    form.get('title').setValue('Hi');
    expect(form.valid).toBe(false);

    form.reset();
    expect(form.value).toEqual({ title: 'Initial', done: false });
    expect(form.valid).toBe(true);
  });
});
