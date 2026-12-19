import { Component, OnInit, Watch } from 'yaf/core';
import { TasksStore, TaskFilter } from '../../task.store';

@Component({
  selector: 'task-list-page',
  templateUrl: './task-list.component.html',
  styleUrl: './task-list.component.scss'
})
export class TaskListComponent implements OnInit {
  draft = '';
  selectedFilter: TaskFilter = 'all';

  constructor(private store: TasksStore) {}

  onInit() {
    this.store.connect(this);
    if (this.store.getState().items.length === 0) {
      this.store.dispatch(this.store.loadTasks('all'));
    }
  }

  // Watcher automatically fetches filtered list whenever `selectedFilter` changes
  @Watch('selectedFilter')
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
    if (!this.draft.trim()) return;
    await this.store.dispatch(this.store.addTask(this.draft.trim()));
    this.draft = '';
  }

  handleToggle(event: CustomEvent<number>) {
    this.store.dispatch({ type: 'tasks/toggle', payload: event.detail });
  }

  handleRemove(event: CustomEvent<number>) {
    this.store.dispatch({ type: 'tasks/remove', payload: event.detail });
  }
}
