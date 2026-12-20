# Modules & Dependency Injection

YAF organizes applications into `@Module()` classes and resolves services through a hierarchical `DIContainer` (`Injector`).

## Declaring a Root Module

```typescript
import { Module } from 'yaf/core';
import { AppComponent } from './app.component';
import { TaskApiService } from './core/api.service';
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
```

Bootstrap in `src/main.ts`:

```typescript
import { bootstrapModule } from 'yaf/core';
import { AppModule } from './app.module';

bootstrapModule(AppModule, 'body');
```

## Feature Modules (`forChild`)

Use `createFeatureModule()` to mount a module's routes under a URL prefix:

```typescript
import { Module, createFeatureModule } from 'yaf/core';
import { TaskDetailComponent } from './components';
import { TasksStore } from './task.store';

@Module({
  declarations: [TaskDetailComponent],
  providers: [TasksStore],
  routes: [
    { path: '', redirectTo: '/', pathMatch: 'full' },
    { path: '/:id', component: TaskDetailComponent }
  ]
})
export class TasksModule {
  static forChild(basePath: string) {
    return createFeatureModule(TasksModule, basePath);
  }
}
```

## Services & `@Injectable()`

Decorate services with `@Injectable()` so the YAF compiler emits constructor dependency metadata:

```typescript
import { Injectable } from 'yaf/core';
import { HttpClient } from 'yaf/http';

@Injectable()
export class TaskApiService {
  constructor(private http: HttpClient) {}
}
```

Inject services into components via constructor parameters (both parameter properties like `private api: TaskApiService` and plain parameters `api: TaskApiService` are supported):

```typescript
@Component({
  selector: 'task-detail',
  templateUrl: './task-detail.component.html'
})
export class TaskDetailComponent {
  constructor(private api: TaskApiService) {}
}
```

## Injection Tokens & Provider Types

YAF supports class, value, class-override, and factory providers:

```typescript
import { InjectionToken, Module } from 'yaf/core';

export const API_URL = new InjectionToken<string>('API_URL');
export const LOGGER = new InjectionToken<{ log(msg: string): void }>('LOGGER');

@Module({
  providers: [
    // Class provider
    TaskApiService,
    // Value provider
    { provide: API_URL, useValue: 'https://api.example.com' },
    // Class override provider
    { provide: BaseLogger, useClass: ConsoleLogger },
    // Factory provider with dependencies
    {
      provide: LOGGER,
      deps: [API_URL],
      useFactory: (url: string) => ({ log: (msg: string) => console.log(`[${url}]`, msg) })
    }
  ]
})
export class AppModule {}
```

## Child Containers & Circular Dependency Detection

```typescript
import { DIContainer, Injector } from 'yaf/core';

const child = Injector.createChild([
  { provide: API_URL, useValue: 'https://staging.example.com' }
]);

const url = child.resolve(API_URL);
```

Circular constructor dependencies throw a descriptive `[yaf/di] Circular dependency detected: A -> B -> A` error.
