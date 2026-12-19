### YAF — Yet Another Framework

YAF is a lightweight, compiled TypeScript frontend framework that combines class-and-decorator ergonomics with Proxy-based microtask reactivity and zero-VDOM surgical DOM updates, compiled directly into native Web Components with Shadow DOM encapsulation.

It is HEAVILY inspired by Angular because I do like it the most of all the FE frameworks I've used so far.

**DISCLAIMER: THIS IS NOT MEANT AS A SERIOUS FRAMEWORK TO BE USED, THIS IS AN EXPERIMENT FOR MYSELF TO LEARN HOW THESE THINGS WORK. IT WILL NOT BE GOOD, PERFORMANCE WILL SUCK, BUGS WILL BE PLENTYFULL AND STUFF MIGHT JUST NOT WORK, _DO_ _NOT_ _USE_ _IN_ _PRODUCTION_**

_another disclaimer, although I started implementation fully myself I did need to use AI to help me with some parts (especially the compiler part) because I just couldn't figure it out_

## Core Architecture

- Compile-Time DOM Generation (yaf/vite): A Vite plugin parses @Component decorators, external .html templates, and .scss stylesheets into direct DOM creation and update instructions.
- Proxy Reactivity & Batching (yaf/core): Deep Proxy wrappers intercept property and array mutations, batching DOM updates via queueMicrotask.
- Modular Entry Points: Cleanly separated sub-packages (yaf/core, yaf/router, yaf/store, yaf/http, yaf/vite) with full TypeScript type safety and compile-time template validation.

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
  - EventEmitter
  - bootstrapModule
  - createFeatureModule
  - lifecycle interfaces (OnInit, OnChanges, OnDestroy)
#### yaf/router
  - router
  - router-outlet
  - router-link
  - nested child routes
  - dynamic :params 
  - redirectTo
  - canActivate route guards
  - and lazy loading (loadModule, loadComponent)
#### yaf/store
  - Redux-style Store
  - createStore
  - effectMiddleware
  - createEffectAction
  - and store.connect(this) for automatic component updates
#### yaf/http
  - Injectable HttpClient with typed get/post/put/patch/delete methods
  - Request/response interceptors
  - exponential-backoff retries
  - and hierarchical array-keyed caching
#### yaf/vite
	- Build-time AST transformer
  - template expression compiler
  - ts-morph template type-checker
  - custom element tag validator
  - and state-preserving HMR

## Quick Start Guide

### 1. Components & Templates (yaf/core)

Components pair a TypeScript class with external .html and .scss files. Styles are automatically scoped via Shadow DOM.
```typescript
import { Component, Input, Output, Watch, EventEmitter, OnInit } from 'yaf/core';

@Component({
  selector: 'user-badge',
  templateUrl: './user-badge.component.html',
  styleUrl: './user-badge.component.scss'
})
export class UserBadgeComponent implements OnInit {
  @Input() username = 'Guest';
  @Output() selectUser = new EventEmitter<string>();

  onInit() {
    console.log('Mounted badge for', this.username);
  }

  @Watch('username')
  onUsernameChange(next: string, prev: string) {
    console.log(`Changed from ${prev} to ${next}`);
  }

  notifyParent() {
    this.selectUser.emit(this.username);
  }
}
```

#### Template Syntax

-  Text Interpolation: {{ username }} or expressions like {{ items.length > 0 ? items.length : 'None' }}
- Event Binding: @click="notifyParent" or @selectUser="onSelect($event)"
- Property Binding: [username]="currentUser.name"
- Two-Way Binding: [(value)]="draftText"
- Class & Style Bindings: [class.active]="isSelected" and [style.color]="statusColor"
- Conditionals (*if): *if="!isLoading && user" automatically narrows nullable types (User | null -> User) for all child bindings during ts-morph template type-checking, and skips evaluating child expressions at runtime whenever the condition is falsy
- Keyed Loops: *for="item of items; trackBy: item.id"

### 2. Modules & Dependency Injection (yaf/core)

Organize components, singleton services, and sub-routes into @Module classes:
```typescript
import { Module, bootstrapModule, createFeatureModule } from 'yaf/core';

@Module({
  declarations: [FeatureComponent],
  providers: [FeatureService],
  routes: [
    { path: '', component: FeatureComponent }
  ]
})
export class FeatureModule {
  static forChild(basePath: string) {
    return createFeatureModule(FeatureModule, basePath);
  }
}

@Module({
  declarations: [AppComponent],
  imports: [FeatureModule.forChild('/feature')],
  bootstrap: AppComponent
})
export class AppModule {}

bootstrapModule(AppModule);
```

### 3. Routing (yaf/router)

Supports nested outlets, dynamic parameters (:id), redirects, guards, and lazy modules:
```typescript
const routes = [
  { path: '/', component: HomeComponent },
  { path: '/old-path', redirectTo: '/', pathMatch: 'full' },
  {
    path: '/items/:id',
    component: ItemDetailComponent,
    canActivate: (to) => Boolean(to.params.id) || '/'
  }
];
```
Use <router-outlet></router-outlet> to render matched components and <router-link to="/items/1">Item 1</router-link> for SPA navigation with automatic .active class toggling.

#### 4. Global Redux Store (yaf/store)

Create @Injectable() stores with reducers, middleware, and async side effects:
```typescript
import { Injectable } from 'yaf/core';
import { Store, thunkMiddleware, createAsyncAction } from 'yaf/store';

@Injectable()
export class AppStore extends Store<AppState, AppAction> {
  constructor() {
    super(appReducer, initialState, [thunkMiddleware]);
  }
}
```
Call this.store.connect(this) inside a component's onInit() to automatically schedule batched DOM updates whenever store state changes.

#### 5. HTTP Client (yaf/http)

Inject HttpClient anywhere for typed requests, retries, and prefix-invalidated caching:
- CacheKey (string | readonly (string | number | boolean | null | undefined)[]): Pass an array tuple like ['tasks', 'list', filter] to cache each query parameter combination separately.
- Targeted Cache Invalidation (invalidateCache):
	- Array prefix match: http.invalidateCache(['tasks', 'list']) clears all cached list queries (['tasks', 'list', 'all'], ['tasks', 'list', 'active']) while preserving single-item caches (['tasks', 'detail', '1']).
	- Exact string match: http.invalidateCache('tasks:all') clears only that exact key.
	- RegExp match: http.invalidateCache(/^tasks:/) clears all keys matching the pattern.

```typescript
// Cache by hierarchical key + retry transient failures
const users = await this.http.get<User[]>('/api/users', {
  params: { role: 'admin', page: 1 },
  cacheKey: ['users', 'list', 'admin', 1],
  cacheTtlMs: 30_000,
  retry: { count: 2, delayMs: 300, backoffFactor: 2 }
});

// Invalidate all cached user lists after a mutation
await this.http.post('/api/users', newUser);
this.http.invalidateCache(['users', 'list']);
```

##### Avoiding CORS Issues in Development (Vite Dev Proxy)

When calling external APIs during local development—especially when using request interceptors that attach custom headers—browsers may block requests due to CORS preflight rules. Configure Vite's server.proxy in vite.config.ts to forward local /api requests through the dev server:
```typescript
import { defineConfig } from 'vite';
import { YafPLugin } from 'yaf/vite';

export default defineConfig({
  plugins: [YafPLugin()],
  optimizeDeps: {
    exclude: ['yaf']
  },
  server: {
    proxy: {
      '/api': {
        target: 'https://your-api-domain.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      }
    }
  }
});
```
Then configure HttpClient to target the relative /api prefix:
```typescript
this.http.configure({
  baseUrl: '/api'
});
```