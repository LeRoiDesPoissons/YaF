import { Module } from '@leroidespoissons/yaf/core';
import { TaskApiService } from './core/api.service';
import { AppComponent } from './app.component';
import { TasksModule } from './tasks/tasks.module';
import { TaskListComponent } from './tasks/components';
import { UiCardComponent } from './shared/ui-card/ui-card.component';

@Module({
  declarations: [AppComponent, UiCardComponent],
  imports: [TasksModule.forChild('/tasks')],
  providers: [TaskApiService],
  routes: [
    { path: '/', component: TaskListComponent },
    { path: '*', redirectTo: '/' }
  ],
  bootstrap: AppComponent
})
export class AppModule {}
