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

Enable experimental decorators and disable useDefineForClassFields so class properties work cleanly with `@Prop()` and `@Emit()` accessors:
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

Add `YafPlugin()` to your Vite configuration:
```typescript
import { defineConfig } from 'vite';
import { YafPlugin } from 'yaf/vite';

export default defineConfig({
  plugins: [YafPlugin()],
  optimizeDeps: {
    exclude: ['yaf']
  }
});
```

## Package Overview

Sub-package	Purpose
#### yaf/core
  - `@Component`, `@Module`, `@Injectable`, `@Pipe`
  - `@Prop`, `@Emit`, `@Observe`, `@Reflect`, `@On`
  - `Emitter`, `bootstrapModule`, `createFeatureModule`
  - `InjectionToken`, `DIContainer`, and `useValue` / `useClass` / `useFactory` providers
  - Fine-grained reactivity: `ref()`, `derived()`, `effect()`, `resource()`
  - Built-in pipes: `uppercase`, `lowercase`, `json`, `currency`, `date`
  - Lifecycle interfaces (`OnMount`, `OnChanges`, `OnUnmount`)
  - Native `<slot>` content projection
#### yaf/router
  - `Router`, `CurrentNavigation`, `<router-outlet>`, `<router-link>`
  - Query parameters on `Router.navigate()` & `<router-link [query]>` with `mergeQuery` support
  - Nested child routes, dynamic `:params`, `redirectTo`, `title`, scroll restoration
  - `canActivate` & `canDeactivate` route guards, `resolve` data resolvers
  - Reactive `CurrentNavigation` (`nav.query`, `nav.params`, `nav.data`) & `Router.subscribe()`
  - Lazy loading (`loadModule`, `loadComponent`)
#### yaf/store
  - Redux-style `Store`, `createStore`, `effectActionMiddleware`, `createEffectAction`
  - `store.connect(this)` for automatic batched component updates
#### yaf/http
  - Injectable `HttpClient` with typed `get`/`post`/`put`/`patch`/`delete` methods
  - Request/response interceptors, `Blob`/`URLSearchParams`/`FormData` body support, and `+json` / empty-body handling
  - Exponential-backoff retries and bounded hierarchical `CacheKey` caching with race-safe invalidation
#### yaf/vite
  - Build-time AST transformer & smart expression compiler
  - `ts-morph` control-flow template type-checker (toggleable via `YafPlugin({ typecheck: false })`)
  - Custom element tag validator with `line:column` diagnostics, and state-preserving HMR.

#### yaf/testing
  - `TestHarness` and `ComponentFixture` for mounting components, mocking providers,
  - flushing microtasks (`whenStable()`), and querying Shadow DOM in Vitest.
#### yaf CLI
  - `yaf new`, `yaf dev`, `yaf build`, `yaf test`, `yaf check [--watch]`, `yaf doctor`, `yaf routes`
  - `yaf g` schematics: `component`, `service`, `module`, `store`, `pipe`, `guard`, `resolver`, `interceptor`, `token` (with `--dry-run`, `--skip-tests`, `--flat`)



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

- Text Interpolation: `{{ username }}`, multiline expressions, or comparisons like `{{ items.length > 0 ? items.length : 'None' }}` (with HTML entity decoding)
- Pipes: `{{ title | uppercase }}`, `{{ price | currency:'EUR' }}`, or custom `@Pipe({ name: 'myPipe' })`
- Event Binding: `@click="notifyParent"`, `@click="count++"`, `@click="() => save()"`, or `@selectUser="onSelect($event)"`
- Property & Attribute Binding: `[username]="currentUser.name"` and `[attr.aria-label]="label"`
- Two-Way Binding: `[(value)]="draftText"` or `[(checked)]="isDone"`
- Reactive Form Binding: `[formControl]="form.controls.title"` (syncs both DOM events and programmatic `setValue()`/`reset()`/`markAllAsTouched()`)
- Class & Style Bindings: `[class.active]="isSelected"`, `[style.color]="statusColor"`, and kebab-case `[style.background-color]="bg"`
- Inline SVG: `<svg>` and child SVG elements are created with the SVG namespace automatically
- Host Bindings & Listeners: `@Reflect('class.active')`, `@Reflect('attr.disabled')`, `@On('click')`
- Conditionals: `*if="!isLoading && user"` with optional adjacent `*else` sibling
- Keyed & Nested Loops: `*for="item of items; index as i; trackBy: item.id"` (per-row isolated pools for nested `*for`)

### 2. Reactivity, Lifecycle & Dependency Injection (yaf/core)

Alongside Proxy reactivity on component properties, you can use fine-grained refs and async resources with automatic dependency cleanup when effects dispose, branches switch, or components unmount:
```typescript
const count = ref(0);
const doubled = derived(() => count() * 2);
const users = resource((signal) => http.get<User[]>('/users', { signal }));
```

Component lifecycle runs `onChanges()` before `onMount()`, cleans up subscriptions on `onUnmount()`, and re-runs `onMount()` if re-attached (for example when toggling `*if`).

Register custom tokens and providers in `@Module({ providers: [...] })` or child injectors:
```typescript
const API_URL = new InjectionToken<string>('API_URL');

@Module({
  providers: [
    { provide: API_URL, useValue: 'https://api.example.com' }
  ]
})
export class AppModule {}
```

### 3. Routing (yaf/router)

Supports nested outlets, dynamic `:params`, query parameters (`Router.navigate(to, { query, mergeQuery, replace })` and `<router-link [query]>`), `redirectTo`, `title`, `canActivate`, `canDeactivate`, `resolve`, scroll restoration, `CurrentNavigation`, `Router.subscribe()`, and feature module sub-routes via `forChild('/prefix')`:
```typescript
const routes = [
  { path: '', redirectTo: '/', pathMatch: 'full' },
  {
    path: '/:id',
    title: 'Task Detail',
    component: TaskDetailComponent,
    canActivate: (to) => /^\d+$/.test(to.params.id) || '/',
    resolve: { task: (to) => api.getTask(to.params.id) }
  }
];

// Programmatic navigation with query params
Router.navigate('/tasks', { query: { filter: 'active', page: 2 } });
Router.navigate('/tasks', { query: { page: 3 }, mergeQuery: true });
```

```html
<!-- Declarative navigation with query params -->
<router-link to="/tasks" [query]="{ filter: 'active' }">Active Tasks</router-link>
```

Inject `CurrentNavigation` in any component to read `params`, `query`, and `data` reactively without `@Prop()`:
```typescript
@Component({ selector: 'tasks-page', templateUrl: './tasks.component.html' })
export class TasksComponent {
  constructor(public nav: CurrentNavigation) {}

  get filter() {
    return this.nav.getQuery('filter') ?? 'all';
  }
}
```

### 4. Global Redux Store (yaf/store)

```typescript
@Injectable()
export class AppStore extends Store<AppState, AppAction> {
  constructor() {
    super(appReducer, initialState, [effectActionMiddleware]);
  }
}
```
Call `this.store.connect(this)` inside `onMount()` to automatically schedule batched DOM updates whenever state changes.

### 5. HTTP Client (yaf/http)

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

### 6. Reactive Forms (yaf/forms)

```typescript
form = new Form({
  title: new FormField('', [Validators.required, Validators.minLength(3)]),
  assigneeEmail: new FormField('', [Validators.email])
});
```

### 7. Component Unit Testing (yaf/testing)

`TestHarness.configureTestingModule()` supports full `Provider` definitions (`useValue`, `useClass`, `useFactory`, and `InjectionToken`) and automatically resets `Injector`, registered modules, and `Router` state between tests:

```typescript
describe('TaskCardComponent', () => {
  beforeEach(() => {
    TestHarness.configureTestingModule({
      declarations: [TaskCardComponent]
    });
  });

  it('renders task title', async () => {
    const fixture = TestHarness.createComponent(TaskCardComponent);
    fixture.componentInstance.task = { id: 1, title: 'Ship YAF v1.0', completed: false };
    await fixture.whenStable();

    expect(fixture.shadowRoot.textContent).toContain('Ship YAF v1.0');
  });
});
```

### 8. Devtools & Runtime Diagnostics (yaf/core)

When an app bootstraps via `bootstrapModule()`, YAF attaches `window.__YAF__` for inspecting live state in the browser console:
- `window.__YAF__.components()` — inspect all mounted component instances and their reactive state
- `window.__YAF__.injector` — inspect the root `DIContainer`
- `window.__YAF__.pipes` — inspect registered pipes

Runtime guards automatically warn on duplicate `*for` `trackBy` keys and abort infinite update loops.