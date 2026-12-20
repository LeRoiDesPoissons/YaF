import { Component, Prop, Emit, Emitter } from '@leroidespoissons/yaf/core';
import { Task } from '../../../core/api.service';

@Component({
  selector: 'task-card',
  templateUrl: './task-card.component.html'
})
export class TaskCardComponent {
  @Prop() task!: Task;
  @Emit() toggle = new Emitter<number>();
  @Emit() remove = new Emitter<number>();

  onToggle() {
    this.toggle.emit(this.task.id);
  }

  onRemove() {
    this.remove.emit(this.task.id);
  }
}