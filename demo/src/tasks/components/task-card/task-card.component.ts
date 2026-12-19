import { Component, Input, Output, EventEmitter } from 'yaf/core';
import { Task } from '../../../core/api.service';

@Component({
  selector: 'task-card',
  templateUrl: './task-card.component.html'
})
export class TaskCardComponent {
  @Input() task!: Task;
  @Output() toggle = new EventEmitter<number>();
  @Output() remove = new EventEmitter<number>();

  onToggle() {
    this.toggle.emit(this.task.id);
  }

  onRemove() {
    this.remove.emit(this.task.id);
  }
}