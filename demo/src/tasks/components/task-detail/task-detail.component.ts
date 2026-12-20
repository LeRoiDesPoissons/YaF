import { Component, Prop, OnMount, OnChanges } from '@leroidespoissons/yaf/core';
import { TaskApiService, Task } from '../../../core/api.service';

@Component({
  selector: 'task-detail-page',
  templateUrl: './task-detail.component.html'
})
export class TaskDetailComponent implements OnMount, OnChanges {
  @Prop() id = '';
  task: Task | null = null;
  loading = false;

  constructor(private api: TaskApiService) {}

  onMount() {
    this.fetchDetail();
  }

  onChanges(changes: Record<string, { prev: any; current: any }>) {
    if (changes.id && changes.id.prev) {
      this.fetchDetail();
    }
  }

  private async fetchDetail() {
    if (!this.id) return;
    this.loading = true;
    try {
      this.task = await this.api.getTaskById(this.id);
    } finally {
      this.loading = false;
    }
  }
}
