# Reactivity & Lifecycle

YAF combines **Proxy-based component reactivity** with **fine-grained reactive primitives** (`ref`, `derived`, `effect`, `resource`) and microtask batching.

## Component Proxy Reactivity

Every `@Component()` instance is wrapped in a deep reactive `Proxy` (`this.__proxy`). Mutating properties or nested objects/arrays inside component methods automatically schedules a batched DOM update via `queueMicrotask`:

```typescript
export class CounterComponent {
  count = 0;
  items: string[] = [];

  increment() {
    this.count++;
    this.items.push(`Item ${this.count}`);
    // Both mutations coalesce into a single microtask DOM update
  }
}
```

## Fine-Grained Reactive Primitives

Import from `yaf/core`:

### `ref(initialValue)`

```typescript
import { ref } from 'yaf/core';

const count = ref(0);
count();                 // 0 (tracked read)
count.value;             // 0 (tracked getter)
count.set(5);            // notifies subscribers
count.update(n => n + 1); // 6
```

### `derived(compute)`

Lazily evaluated, memoized computed value. Automatically cleans up stale conditional dependencies:

```typescript
import { ref, derived } from 'yaf/core';

const price = ref(20);
const qty = ref(3);
const total = derived(() => price() * qty());
```

### `effect(fn)`

Runs immediately and re-runs whenever tracked dependencies change. Returns a `stop()` function that disposes the effect and unsubscribes from all dependencies:

```typescript
import { effect } from 'yaf/core';

const stop = effect(() => {
  console.log('Total is now:', total());
  return () => console.log('Cleaning up previous run');
});

stop(); // Unsubscribes and runs final cleanup
```

### `resource(fetcher, immediate?)`

Manages async data with reactive `data()`, `loading()`, `error()`, `reload()`, and `abort()`:

```typescript
import { resource } from 'yaf/core';

const users = resource(signal => http.get<User[]>('/users', { signal }));
// users.loading(), users.data(), users.error()
// users.reload(), users.abort()
```

## Component Lifecycle Hooks

Implement `OnChanges`, `OnMount`, and `OnUnmount` from `yaf/core`:

```typescript
import { Component, Prop, Observe, OnChanges, OnMount, OnUnmount, SimpleChange } from 'yaf/core';

@Component({
  selector: 'user-profile',
  templateUrl: './user-profile.component.html'
})
export class UserProfileComponent implements OnChanges, OnMount, OnUnmount {
  @Prop() userId = '';

  onChanges(changes: Record<string, SimpleChange>) {
    // Runs before onMount() on initial attachment and whenever @Prop() inputs change
    console.log('userId changed:', changes.userId?.prev, '->', changes.userId?.current);
  }

  onMount() {
    // Runs when attached to the DOM (and again if re-attached via *if)
  }

  @Observe('userId')
  onUserIdChanged(next: string, prev: string) {
    // Fires on both internal writes and parent @Prop() updates
  }

  onUnmount() {
    // Runs when removed from the DOM; reactive subscriptions & store connections are cleaned up automatically
  }
}
```
