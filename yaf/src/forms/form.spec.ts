import { describe, it, expect, vi } from 'vitest';
import { Form } from './form';
import { FormField } from './form-field';
import { Validators } from './validators';

describe('Form & FormField', () => {
  it('validates fields, notifies on markAsTouched, and validates falsy 0', () => {
    const form = new Form({
      title: new FormField('Initial', [Validators.required, Validators.minLength(3)]),
      done: new FormField(false),
      code: new FormField<number>(0, [Validators.minLength(2)])
    });

    expect(form.get('code').invalid).toBe(true);
    expect(form.get('title').valid).toBe(true);

    const listener = vi.fn();
    form.get('title').onChange(listener);
    form.get('title').markAsTouched();
    expect(listener).toHaveBeenCalledTimes(1);

    form.get('title').setValue('Hi');
    expect(form.get('title').valid).toBe(false);

    form.reset();
    expect(form.get('title').value).toBe('Initial');
    expect(form.get('title').valid).toBe(true);
  });
});
