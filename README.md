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
  - `@Input`, `@Output`, `@Watch`, `@HostBinding`, `@HostListener`
  - `EventEmitter`, `bootstrapModule`, `createFeatureModule`
  - `InjectionToken`, `DIContainer`, and `useValue` / `useClass` / `useFactory` providers
  - Fine-grained reactivity: `signal()`, `computed()`, `effect()`, `resource()`
  - Built-in pipes: `uppercase`, `lowercase`, `json`, `currency`, `date`
  - Lifecycle interfaces (`OnInit`, `OnChanges`, `OnDestroy`)
  - Native `<slot>` content projection
#### yaf/router
  - `Router`, `<router-outlet>`, `<router-link>`
  - Nested child routes, dynamic `:params`, `redirectTo`, `title`, scroll restoration
  - `canActivate` & `canDeactivate` route guards, `resolve` data resolvers
  - `Router.subscribe()` reactive route snapshots
  - Lazy loading (`loadModule`, `loadComponent`)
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
  - Build-time AST transformer & smart expression compiler
  - `ts-morph` control-flow template type-checker (toggleable via `YafPlugin({ typecheck: false })`)
  - Custom element tag validator with `line:column` diagnostics, and state-preserving HMR.

#### yaf/testing
  - `TestBed` and `ComponentFixture` for mounting components, mocking providers,
  - flushing microtasks (`whenStable()`), querying Shadow DOM in Vitest,
  - and `yafTestConfig()` for zero-config Vitest setup.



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

- Text Interpolation: `{{ username }}` or expressions like `{{ items.length > 0 ? items.length : 'None' }}`
- Pipes: `{{ title | uppercase }}`, `{{ price | currency:'EUR' }}`, or custom `@Pipe({ name: 'myPipe' })`
- Event Binding: `@click="notifyParent"` or `@selectUser="onSelect($event)"`
- Property Binding: `[username]="currentUser.name"`
- Two-Way Binding: `[(value)]="draftText"` or `[(checked)]="isDone"`
- Reactive Form Binding: `[formControl]="form.controls.title"`
- Class & Style Bindings: `[class.active]="isSelected"` and `[style.color]="statusColor"`
- Host Bindings & Listeners: `@HostBinding('class.active')`, `@HostBinding('attr.disabled')`, `@HostListener('click')`
- Conditionals: `*if="!isLoading && user"` with optional adjacent `*else` sibling
- Keyed Loops: `*for="item of items; index as i; trackBy: item.id"`

### 2. Reactivity & Dependency Injection (yaf/core)

Alongside Proxy reactivity on component properties, you can use fine-grained signals and async resources:
```typescript
const count = signal(0);
const doubled = computed(() => count() * 2);
const users = resource((signal) => http.get<User[]>('/users', { signal }));
```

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

Supports nested outlets, dynamic `:params`, `redirectTo`, `title`, `canActivate`, `canDeactivate`, `resolve`, scroll restoration, `Router.subscribe()`, and feature module sub-routes via `forChild('/prefix')`:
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

### 7. Devtools & Runtime Diagnostics (yaf/core)

When an app bootstraps via `bootstrapModule()`, YAF attaches `window.__YAF__` for inspecting live state in the browser console:
- `window.__YAF__.components()` — inspect all mounted component instances and their reactive state
- `window.__YAF__.injector` — inspect the root `DIContainer`
- `window.__YAF__.pipes` — inspect registered pipes

Runtime guards automatically warn on duplicate `*for` `trackBy` keys and abort infinite update loops.