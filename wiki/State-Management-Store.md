# State Management (`yaf/store`)

YAF ships a lightweight Redux-style `Store` with middleware, async `createEffectAction()` helpers, and `store.connect(this)` for automatic component updates.

## Defining a Store

```typescript
import { Injectable } from 'yaf/core';
import { Store, Action, effectActionMiddleware, createEffectAction } from 'yaf/store';
import { TaskApiService, Task } from '../core/api.service';

export interface TasksState {
  items: Task[];
  loading: boolean;
  error: string | null;
}

const initialState: TasksState = {
  items: [],
  loading: false,
  error: null
};

function tasksReducer(state: TasksState, action: Action): TasksState {
  switch (action.type) {
    case 'tasks/load/pending':
      return { ...state, loading: true, error: null };
    case 'tasks/load/fulfilled':
      return { ...state, loading: false, items: action.payload as Task[] };
    case 'tasks/load/rejected':
      return { ...state, loading: false, error: action.payload as string };
    default:
      return state;
  }
}

@Injectable()
export class TasksStore extends Store<TasksState, Action> {
  public loadTasks;

  constructor(private api: TaskApiService) {
    super(tasksReducer, initialState, [effectActionMiddleware]);

    this.loadTasks = createEffectAction<'all' | 'active', Task[]>(
      'tasks/load',
      async (filter) => await this.api.getTasks(filter)
    );
  }
}
```

## Connecting a Component

Call `this.store.connect(this)` inside `onMount()`. YAF automatically schedules batched updates on state changes and unsubscribes when the component unmounts:

```typescript
@Component({
  selector: 'task-list-page',
  templateUrl: './task-list.component.html'
})
export class TaskListComponent implements OnMount {
  constructor(private store: TasksStore) {}

  onMount() {
    this.store.connect(this);
    this.store.dispatch(this.store.loadTasks('all'));
  }

  get state() {
    return this.store.getState();
  }
}
```

## Slice Subscriptions (`select`)

```typescript
const unsubscribe = store.select(
  state => state.items.length,
  count => console.log('Task count:', count)
);
```

## Standalone Store Factory

```typescript
import { createStore, effectActionMiddleware } from 'yaf/store';

const counterStore = createStore(counterReducer, { count: 0 }, [effectActionMiddleware]);
```
