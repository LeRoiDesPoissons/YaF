import { Injectable } from '@leroidespoissons/yaf/core';
import { Store, effectActionMiddleware, createEffectAction } from '@leroidespoissons/yaf/store';
import { TaskApiService, Task } from '../core/api.service';

export type TaskFilter = 'all' | 'completed' | 'active';

export interface TasksState {
  items: Task[];
  filter: TaskFilter;
  loading: boolean;
  error: string | null;
}

const initialState: TasksState = {
  items: [],
  filter: 'all',
  loading: false,
  error: null
};

function tasksReducer(state: TasksState, action: any): TasksState {
  switch (action.type) {
    case 'tasks/load/pending':
    case 'tasks/add/pending':
      return { ...state, loading: true, error: null };

    case 'tasks/load/fulfilled':
      return { ...state, loading: false, items: action.payload };

    case 'tasks/add/fulfilled':
      return { ...state, loading: false, items: [action.payload, ...state.items] };

    case 'tasks/load/rejected':
    case 'tasks/add/rejected':
      return { ...state, loading: false, error: action.payload };

    case 'tasks/toggle':
      return {
        ...state,
        items: state.items.map(t =>
          t.id === action.payload ? { ...t, completed: !t.completed } : t
        )
      };

    case 'tasks/remove':
      return {
        ...state,
        items: state.items.filter(t => t.id !== action.payload)
      };

    case 'tasks/setFilter':
      return { ...state, filter: action.payload };

    default:
      return state;
  }
}

@Injectable()
export class TasksStore extends Store<TasksState, any> {
  public loadTasks;
  public addTask;

  constructor(private api: TaskApiService) {
    super(tasksReducer, initialState, [effectActionMiddleware]);

    this.loadTasks = createEffectAction<TaskFilter, Task[]>(
      'tasks/load',
      async (filter, { dispatch }) => {
        dispatch({ type: 'tasks/setFilter', payload: filter });
        return await this.api.getTasks(filter);
      }
    );

    this.addTask = createEffectAction<string, Task>(
      'tasks/add',
      async (title) => await this.api.createTask(title)
    );
  }
}