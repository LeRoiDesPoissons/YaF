# Testing (`yaf/testing`)

YAF integrates with **Vitest** and **happy-dom** via `yafTestConfig()` (from `yaf/vite`) and `TestHarness` / `ComponentFixture` (from `yaf/testing`).

## Configuring Vitest

```typescript
// vite.config.ts
import { defineConfig } from 'vitest/config';
import { YafPlugin, yafTestConfig } from 'yaf/vite';

export default defineConfig({
  plugins: [YafPlugin()],
  test: yafTestConfig()
});
```

## Component Unit Tests

`TestHarness.configureTestingModule()` supports full `Provider` definitions (`useValue`, `useClass`, `useFactory`, `InjectionToken`) and automatically resets `Injector`, registered modules, and `Router` state before each test:

```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TestHarness } from 'yaf/testing';
import { TaskListComponent } from './task-list.component';
import { TaskApiService } from '../../../core/api.service';
import { TasksStore } from '../../task.store';

describe('TaskListComponent', () => {
  const mockApi = {
    getTasks: vi.fn().mockResolvedValue([{ id: 1, title: 'Ship YAF', completed: false }])
  };

  beforeEach(() => {
    TestHarness.configureTestingModule({
      declarations: [TaskListComponent],
      providers: [
        { provide: TaskApiService, useValue: mockApi },
        TasksStore
      ]
    });
  });

  it('loads tasks and validates form input', async () => {
    const fixture = TestHarness.createComponent(TaskListComponent);
    await fixture.whenStable();

    expect(mockApi.getTasks).toHaveBeenCalledWith('all');

    const input = fixture.query<HTMLInputElement>('input')!;
    input.value = 'Write wiki docs';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(fixture.componentInstance.taskForm.valid).toBe(true);
    expect(fixture.shadowRoot.textContent).toContain('Ship YAF');
  });
});
```

## `ComponentFixture` API

- `fixture.componentInstance` — Reactive `__proxy` of the mounted component
- `fixture.element` — Host `HTMLElement`
- `fixture.shadowRoot` — Component's open `ShadowRoot`
- `fixture.whenStable()` — Awaits microtask and macrotask update flushes
- `fixture.query(selector)` / `fixture.queryAll(selector)` — Queries inside `shadowRoot`
- `fixture.destroy()` — Removes the element from `document.body`
