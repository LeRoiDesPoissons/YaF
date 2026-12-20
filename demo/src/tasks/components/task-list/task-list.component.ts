import { Component, OnMount, Observe } from '@leroidespoissons/yaf/core';
import { Form, FormField, Validators } from '@leroidespoissons/yaf/forms';
import { TaskFilter, TasksStore } from '../../task.store';


@Component({
  selector: 'task-list-page',
  templateUrl: './task-list.component.html',
  styleUrl: './task-list.component.scss'
})
export class TaskListComponent implements OnMount {
  taskForm = new Form({
    title: new FormField('', [Validators.required, Validators.minLength(3)])
  });

  selectedFilter: TaskFilter = 'all';

  constructor(private store: TasksStore) {}

  onMount() {
    this.store.connect(this);
    if (this.store.getState().items.length === 0) {
      this.store.dispatch(this.store.loadTasks('all'));
    }
  }

  @Observe('selectedFilter')
  onFilterChanged(nextFilter: TaskFilter) {
    this.store.dispatch(this.store.loadTasks(nextFilter));
  }

  get state() {
    return this.store.getState();
  }

  setFilter(filter: TaskFilter) {
    this.selectedFilter = filter;
  }

  async submitTask() {
    this.taskForm.markAllAsTouched();
    if (this.taskForm.invalid) return;

    await this.store.dispatch(this.store.addTask(this.taskForm.value.title.trim()));
    this.taskForm.reset({ title: '' });
  }

  handleToggle(event: CustomEvent<number>) {
    this.store.dispatch({ type: 'tasks/toggle', payload: event.detail });
  }

  handleRemove(event: CustomEvent<number>) {
    this.store.dispatch({ type: 'tasks/remove', payload: event.detail });
  }
}
