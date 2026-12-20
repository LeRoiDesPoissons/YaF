import { Module, createFeatureModule } from '@leroidespoissons/yaf/core';
import { TaskCardComponent, TaskDetailComponent, TaskListComponent } from './components';
import { TasksStore } from './task.store';

@Module({
  declarations: [
    TaskListComponent, 
    TaskCardComponent, 
    TaskDetailComponent,
],
  providers: [TasksStore],
  routes: [
    // Visiting `/tasks` without `:id` redirects cleanly to `/`
    { path: '', redirectTo: '/', pathMatch: 'full' },
    // Guard ensures `:id` is numeric before activating the route
    {
      path: '/:id',
      component: TaskDetailComponent,
      canActivate: (to) => /^\d+$/.test(to.params.id) || '/'
    }
  ]
})
export class TasksModule {
  static forChild(basePath: string) {
    return createFeatureModule(TasksModule, basePath);
  }
}
