# Reactive Forms (`yaf/forms`)

`yaf/forms` provides strongly typed `Form`, `FormField`, and `Validators` that bind directly to inputs, checkboxes, and selects via `[formControl]`.

## Creating a Form

```typescript
import { Component } from 'yaf/core';
import { Form, FormField, Validators } from 'yaf/forms';

@Component({
  selector: 'signup-form',
  templateUrl: './signup-form.component.html'
})
export class SignupFormComponent {
  form = new Form({
    title: new FormField('', [Validators.required, Validators.minLength(3)]),
    email: new FormField('', [Validators.required, Validators.email]),
    subscribe: new FormField(false)
  });

  submit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    console.log(this.form.value); // { title: string, email: string, subscribe: boolean }
    this.form.reset();
  }
}
```

## Binding in Templates (`[formControl]`)

```html
<input [formControl]="form.controls.title" placeholder="Task title" />
<p *if="form.controls.title.touched && form.controls.title.invalid" class="error">
  Please enter at least 3 characters.
</p>

<input type="checkbox" [formControl]="form.controls.subscribe" />
<button @click="submit" [disabled]="form.invalid">Submit</button>
```

`[formControl]` listens to `input`, `change`, and `blur` events AND subscribes to `FormField.onChange()`, so programmatic `setValue()`, `reset()`, and `markAllAsTouched()` automatically update the DOM.

## Built-in & Custom Validators

| Validator | Behavior |
| :--- | :--- |
| `Validators.required` | Rejects `null`, `undefined`, empty/whitespace strings, and empty arrays |
| `Validators.minLength(min)` | Checks `String(value).length >= min` (skips `null`/`undefined`/`''`) |
| `Validators.maxLength(max)` | Checks `String(value).length <= max` |
| `Validators.pattern(regex)` | Tests `regex.test(String(value))` |
| `Validators.email` | Basic email format check |

Custom validators are plain functions returning `ValidationErrors | null`:

```typescript
import { ValidatorFn } from 'yaf/forms';

const noSpaces: ValidatorFn = (value) =>
  typeof value === 'string' && value.includes(' ') ? { noSpaces: true } : null;
```
