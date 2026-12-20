# Routing

`yaf/router` provides a history-based client router with `<router-outlet>`, `<router-link>`, `CurrentNavigation`, dynamic `:params`, query parameters, guards, resolvers, and lazy loading.

## Defining Routes

```typescript
import { Route } from 'yaf/router';

export const routes: Route[] = [
  { path: '/', component: TaskListComponent, title: 'Tasks' },
  {
    path: '/tasks/:id',
    title: 'Task Detail',
    component: TaskDetailComponent,
    canActivate: (to) => /^\d+$/.test(to.params.id) || '/',
    canDeactivate: (comp) => !(comp as TaskDetailComponent).hasUnsavedChanges,
    resolve: {
      task: (to) => api.getTaskById(to.params.id)
    }
  },
  {
    path: '/admin',
    loadModule: () => import('./admin/admin.module')
  },
  {
    path: '/settings',
    loadComponent: () => import('./settings.component').then(m => m.SettingsComponent)
  },
  { path: '*', redirectTo: '/' }
];
```

## Outlets & Declarative Links

```html
<nav>
  <router-link to="/">Tasks</router-link>
  <router-link to="/tasks" [query]="{ filter: 'active', page: 1 }">Active</router-link>
  <router-link [to]="'/tasks/' + task.id">{{ task.title }}</router-link>
</nav>

<main>
  <router-outlet></router-outlet>
</main>
```

`<router-link>` automatically:
- Updates its inner `<a href>` with serialized query parameters (so Cmd/Ctrl+click opens in a new tab).
- Toggles the `active` CSS class on exact or prefix matches.
- Supports `replace` and `merge-query` / `[mergeQuery]` attributes.

## Programmatic Navigation & Query Params

```typescript
import { Router } from 'yaf/router';

// Standard navigation
await Router.navigate('/tasks/42');

// With query parameters
await Router.navigate('/tasks', { query: { filter: 'active', page: 2 } });

// Merge with existing query params and remove a key with null/undefined
await Router.navigate('/tasks', {
  query: { page: 3, filter: null },
  mergeQuery: true,
  replace: true
});
```

> [!NOTE]
> `Router.navigate()` runs `canDeactivate`, `canActivate`, and `resolve` **before** mutating `window.history`, so blocked navigations never leave a stale URL in the address bar.

## Consuming Route & Query Params (`CurrentNavigation`)

Inject `CurrentNavigation` in any component to read `query`, `params`, `data`, and `snapshot` reactively **without `@Prop()`**:

```typescript
import { Component } from 'yaf/core';
import { CurrentNavigation } from 'yaf/router';

@Component({
  selector: 'task-list-page',
  templateUrl: './task-list.component.html'
})
export class TaskListComponent {
  constructor(public nav: CurrentNavigation) {}

  get activeFilter() {
    return this.nav.getQuery('filter') ?? 'all';
  }

  get taskId() {
    return this.nav.getParam('id');
  }
}
```

Because `Router.current` is backed by a reactive `ref()`, reading `nav.query`, `nav.params`, or `nav.data` inside templates or `effect()` automatically triggers updates whenever the URL or query string changes.
