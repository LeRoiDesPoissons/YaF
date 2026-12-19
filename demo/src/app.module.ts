import { Module } from 'yaf/core';
import { TaskApiService } from './core/api.service';
import { AppComponent } from './app.component';
import { TasksModule } from './tasks/tasks.module';
import { TaskListComponent } from './tasks/components';

@Module({
  declarations: [AppComponent],
  imports: [TasksModule.forChild('/tasks')],
  providers: [TaskApiService],
  routes: [
    { path: '/', component: TaskListComponent },
    { path: '*', redirectTo: '/' }
  ],
  bootstrap: AppComponent
})
export class AppModule {}
