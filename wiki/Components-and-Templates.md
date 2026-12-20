# Components & Templates

YAF components are compiled at build time into native Web Components (`HTMLElement` subclasses) with open Shadow DOM encapsulation and direct, zero-VDOM DOM update functions.

## Defining a Component

```typescript
import { Component, Prop, Emit, Emitter } from 'yaf/core';

@Component({
  selector: 'task-card',
  templateUrl: './task-card.component.html',
  styleUrl: './task-card.component.scss'
})
export class TaskCardComponent {
  @Prop() task!: { id: number; title: string; completed: boolean };
  @Emit() toggle = new Emitter<number>();
  @Emit() remove = new Emitter<number>();

  onToggle() {
    this.toggle.emit(this.task.id);
  }
}
```

> [!TIP]
> Custom element selectors must contain a hyphen (e.g. `app-header`, `task-card`). Every component used in a template must be listed in a `@Module({ declarations: [...] })`.

## Template Syntax Reference

### Text Interpolation & Pipes

```html
<h1>Hello, {{ user.name }}!</h1>
<p>Count: {{ items.length > 0 ? items.length : 'None' }}</p>
<p>Total: {{ price | currency:'EUR':'de-DE' }}</p>
<p>Title: {{ title | uppercase }}</p>
```

- Multiline interpolations, comparisons (`<`, `>`), backticks, and HTML entities (`&amp;`, `&nbsp;`, `&#39;`) are supported.

### Property & Attribute Bindings

```html
<!-- DOM property or child @Prop() binding -->
<task-card [task]="item"></task-card>
<button [disabled]="form.invalid">Submit</button>
<input [readonly]="isLocked" />

<!-- Explicit HTML attribute binding -->
<button [attr.aria-label]="buttonLabel" [attr.data-id]="item.id">Save</button>
```

### Event Bindings

```html
<!-- Method reference (automatically receives $event) -->
<button @click="submitTask">Add</button>

<!-- Explicit call with $event or arguments -->
<task-card @remove="handleRemove($event)"></task-card>
<button @click="setFilter('active')">Active</button>

<!-- Inline statements & arrow functions -->
<button @click="count++">Increment</button>
<button @click="() => select(item)">Select</button>
```

### Two-Way Binding

```html
<input [(value)]="draftText" />
<input type="checkbox" [(checked)]="isDone" />

<!-- Custom component with @Prop() count and @Emit() countChange -->
<app-counter [(count)]="total"></app-counter>
```

### Class & Style Bindings

```html
<button [class.active]="selectedFilter === 'all'">All</button>
<span [style.color]="statusColor" [style.background-color]="bgColor">Status</span>
```

### Conditionals (`*if` / `*else`)

```html
<p *if="state.loading">Loading tasks...</p>
<p *else>Loaded {{ state.items.length }} tasks.</p>
```

### Keyed & Nested Loops (`*for`)

```html
<ul>
  <task-card
    *for="item of state.items; index as i; trackBy: item.id"
    [task]="item"
    [attr.data-index]="i">
  </task-card>
</ul>
```

Nested `*for` loops automatically isolate their keyed DOM pools per outer row:

```html
<section *for="group of groups; trackBy: group.id">
  <h3>{{ group.name }}</h3>
  <span *for="tag of group.tags; trackBy: tag">{{ tag }}</span>
</section>
```

### Inline SVG

`<svg>` and its child elements are automatically created with `document.createElementNS('http://www.w3.org/2000/svg', ...)` while preserving camelCase SVG tag names.

## Content Projection (`<slot>`)

```html
<!-- ui-card.component.html -->
<div class="card">
  <header><slot name="header"></slot></header>
  <div class="body"><slot></slot></div>
</div>
```

```html
<ui-card>
  <span slot="header">My Tasks</span>
  <p>Projected body content</p>
</ui-card>
```

## Host Bindings & Host Listeners

Use `@Reflect()` and `@On()` to bind state and listeners directly to the component's host element:

```typescript
import { Component, Reflect, On } from 'yaf/core';

@Component({
  selector: 'app-pill',
  templateUrl: './pill.component.html'
})
export class PillComponent {
  @Reflect('class.selected') selected = false;
  @Reflect('attr.aria-pressed') pressed = false;
  @Reflect('style.opacity') opacity = '1';

  @On('click')
  toggle() {
    this.selected = !this.selected;
    this.pressed = this.selected;
  }
}
```
