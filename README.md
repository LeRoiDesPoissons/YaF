### YAF — Yet Another Framework

YAF is a lightweight, compiled TypeScript frontend framework that combines class-and-decorator ergonomics with **Proxy-based microtask reactivity and zero-VDOM surgical DOM updates**, compiled directly into native Web Components with Shadow DOM encapsulation.

It is HEAVILY inspired by Angular because I do like it the most of all the FE frameworks I've used so far.

**DISCLAIMER: THIS IS NOT MEANT AS A SERIOUS FRAMEWORK TO BE USED, THIS IS AN EXPERIMENT FOR MYSELF TO LEARN HOW THESE THINGS WORK. IT WILL NOT BE GOOD, PERFORMANCE WILL SUCK, BUGS WILL BE PLENTYFULL AND STUFF MIGHT JUST NOT WORK, _DO_ _NOT_ _USE_ _IN_ _PRODUCTION_**

_another disclaimer, although I started implementation fully myself I did need to use AI to help me with some parts (especially the compiler part) because I just couldn't figure it out_

## Core Architecture

- Compile-Time DOM Generation (yaf/vite): A Vite plugin parses @Component decorators, external .html templates, and .scss stylesheets into direct DOM creation and update instructions.
- Proxy Reactivity & Batching (yaf/core): Deep Proxy wrappers intercept property and array mutations, batching DOM updates via queueMicrotask.
- Modular Entry Points: Cleanly separated sub-packages (yaf/core, yaf/router, yaf/store, yaf/http, yaf/forms, yaf/testing, yaf/vite) plus an integrated CLI (yaf).


## Installation & Setup

### 1. Configure tsconfig.json

Enable experimental decorators and disable useDefineForClassFields so class properties work cleanly with @Input() and @Output() accessors:
Include libs to support features.
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "strict": true,
    "experimentalDecorators": true,
    "useDefineForClassFields": false
  },
  "include": ["src"]
}
```

### 2. Configure vite.config.ts

Add YafPLugin() to your Vite configuration:
```typescript
import { defineConfig } from 'vite';
import { YafPLugin } from 'yaf/vite';

export default defineConfig({
  plugins: [YafPLugin()],
  optimizeDeps: {
    exclude: ['yaf']
  }
});
```

## Package Overview

Sub-package	Purpose
#### yaf/core
  - @Component
  - @Module
  - @Injectable
  - @Input
  - @Output
  - @Watch
  - EventEmitter
  - BootstrapModule
  - CreateFeatureModule
  - Lifecycle interfaces (OnInit, OnChanges, OnDestroy)
  - And <slot> content projection.
#### yaf/router
  - Router
  - Router-outlet
  - Router-link
  - Nested child routes
  - Dynamic :params 
  - RedirectTo
  - CanActivate route guards
  - And lazy loading (loadModule, loadComponent)
#### yaf/store
  - Redux-style Store
  - CreateStore
  - EffectMiddleware
  - CreateEffectAction
  - And store.connect(this) for automatic component updates
#### yaf/http
  - Injectable HttpClient with typed get/post/put/patch/delete methods
  - Request/response interceptors
  - Exponential-backoff retries
  - And hierarchical CacheKey array caching
#### yaf/vite
  - Build-time AST transformer
  - Smart expression compiler
  - Ts-morph control-flow template type-checker
  - Custom element tag validator, and state-preserving HMR.

#### yaf/testing
  - TestBed and ComponentFixture for mounting components, mocking providers, 
  - flushing microtasks (whenStable()), and querying Shadow DOM in Vitest.



## Feature Guide


### 1. Components, Templates & Content Projection (yaf/core)

Components pair a TypeScript class with external .html and .scss files scoped automatically via Shadow DOM. Native <slot> and named <slot name="..."> elements project light-DOM children cleanly:
```html
<!-- ui-card.component.html -->
<div class="card">
  <header><slot name="header"></slot></header>
  <div class="body"><slot></slot></div>
</div>
```

#### Template Syntax

- Text Interpolation: {{ username }} or expressions like {{ items.length > 0 ? items.length : 'None' }}
- Event Binding: @click="notifyParent" or @selectUser="onSelect($event)"
- Property Binding: [username]="currentUser.name"
- Two-Way Binding: [(value)]="draftText"
- Reactive Form Binding: [formControl]="form.controls.title"
- Class & Style Bindings: [class.active]="isSelected" and [style.color]="statusColor"
- Conditionals: *if="!isLoading && user" narrows nullable types during template type-checking and skips evaluating child bindings when falsy.
- Keyed Loops: *for="item of items; trackBy: item.id"

### 2. Routing (yaf/router)

Supports nested outlets, dynamic :params, redirectTo, canActivate guards, and feature module sub-routes via forChild('/prefix'):
```typescript
const routes = [
  { path: '', redirectTo: '/', pathMatch: 'full' },
  {
    path: '/:id',
    component: TaskDetailComponent,
    canActivate: (to) => /^\d+$/.test(to.params.id) || '/'
  }
];
```

### 3. Global Redux Store (yaf/store)

```typescript
@Injectable()
export class AppStore extends Store<AppState, AppAction> {
  constructor() {
    super(appReducer, initialState, [thunkMiddleware]);
  }
}
```
Call this.store.connect(this) inside onInit() to automatically schedule batched DOM updates whenever state changes.

### 4. HTTP Client (yaf/http)

```typescript
const tasks = await this.http.get<Task[]>('/todos', {
  params: { _limit: 6 },
  cacheKey: ['tasks', 'list', filter],
  cacheTtlMs: 30_000,
  retry: { count: 2, delayMs: 250, backoffFactor: 2 }
});

// Invalidate all list query variants while keeping detail caches intact
this.http.invalidateCache(['tasks', 'list']);
```

### 5. Reactive Forms (yaf/forms)

```typescript
form = new FormGroup({
  title: new FormControl('', [Validators.required, Validators.minLength(3)]),
  assigneeEmail: new FormControl('', [Validators.email])
});
```

### 6. Component Unit Testing (yaf/testing)

```typescript
describe('TaskCardComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [TaskCardComponent]
    });
  });

  it('renders task title', async () => {
    const fixture = TestBed.createComponent(TaskCardComponent);
    fixture.componentInstance.task = { id: 1, title: 'Ship YAF v1.0', completed: false };
    await fixture.whenStable();

    expect(fixture.shadowRoot.textContent).toContain('Ship YAF v1.0');
  });
});
```