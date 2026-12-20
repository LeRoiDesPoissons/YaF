import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TestHarness } from '@leroidespoissons/yaf/testing';
import { TaskListComponent } from './task-list.component';
import { TaskApiService } from '../../../core/api.service';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';
import { TasksStore } from '../../task.store';
import { TaskCardComponent } from '../task-card';

describe('TaskListComponent', () => {
  const mockApi = {
    getTasks: vi.fn().mockResolvedValue([
      { id: 1, title: 'Test YAF Forms', completed: false }
    ]),
    createTask: vi.fn().mockImplementation(async (title: string) => ({
      id: 2,
      title,
      completed: false
    }))
  };

  beforeEach(() => {
    TestHarness.configureTestingModule({
      declarations: [TaskListComponent, TaskCardComponent, UiCardComponent],
      providers: [
        { provide: TaskApiService, useValue: mockApi },
        TasksStore
      ]
    });
  });

  it('loads initial tasks and validates form input', async () => {
    const fixture = TestHarness.createComponent(TaskListComponent);
    await fixture.whenStable();

    expect(mockApi.getTasks).toHaveBeenCalledWith('all');
    expect(fixture.componentInstance.taskForm.invalid).toBe(true);

    // Simulate user typing valid task title
    const input = fixture.query<HTMLInputElement>('input')!;
    input.value = 'Ship YAF 1.0';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(fixture.componentInstance.taskForm.valid).toBe(true);
  });
});
