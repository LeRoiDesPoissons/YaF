# Pipes (`yaf/core`)

Pipes transform values directly inside template interpolations (`{{ expr | pipeName:arg1:arg2 }}`).

## Built-in Pipes

| Pipe | Usage Example | Output |
| :--- | :--- | :--- |
| `uppercase` | `{{ 'yaf' \| uppercase }}` | `YAF` |
| `lowercase` | `{{ 'YAF' \| lowercase }}` | `yaf` |
| `json` | `{{ user \| json }}` | Pretty-printed JSON (safe on circular refs) |
| `currency` | `{{ 19.99 \| currency:'EUR':'de-DE' }}` | `19,99 €` (formatters are memoized) |
| `date` | `{{ createdAt \| date:'en-US' }}` | Formatted date (supports `Date`, ISO string, or epoch `number`) |

## Creating a Custom Pipe

Generate a pipe with `yaf g pipe shared/truncate` or create one manually:

```typescript
import { Pipe, PipeTransform } from 'yaf/core';

@Pipe({ name: 'truncate' })
export class TruncatePipe implements PipeTransform {
  transform(value: unknown, maxLength = 20): string {
    const str = String(value ?? '');
    return str.length > maxLength ? `${str.slice(0, maxLength)}…` : str;
  }
}
```

Import the pipe module once (e.g. in `app.module.ts`) so `@Pipe()` registers it in `pipeRegistry`, then use it in any template:

```html
<p>{{ task.title | truncate:30 }}</p>
```
