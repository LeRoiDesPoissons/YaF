import { Injectable } from '@leroidespoissons/yaf/core';
import { HttpClient } from '@leroidespoissons/yaf/http';

export interface Task {
  id: number;
  title: string;
  completed: boolean;
}

@Injectable()
export class TaskApiService {
  constructor(private http: HttpClient) {
    this.http.configure({
      baseUrl: '/api'
    });

    // Request interceptor adding a custom trace header
    this.http.addRequestInterceptor(config => ({
      ...config,
      headers: { ...config.headers, 'X-App-Client': 'YAF-Demo' }
    }));
  }

  getTasks(filter: 'all' | 'completed' | 'active'): Promise<Task[]> {
    const completedParam =
      filter === 'all' ? undefined : filter === 'completed';

    return this.http.get<Task[]>('/todos', {
      params: { _limit: 6, completed: completedParam },
      cacheKey: ['tasks', 'list', filter],
      cacheTtlMs: 30_000,
      retry: { count: 2, delayMs: 250, backoffFactor: 2 }
    });
  }

  getTaskById(id: string): Promise<Task> {
    return this.http.get<Task>(`/todos/${id}`, {
      cacheKey: ['tasks', 'detail', id],
      retry: 2
    });
  }

  async createTask(title: string): Promise<Task> {
    const created = await this.http.post<Task>('/todos', {
      title,
      completed: false
    });
    // Reset only list caches while keeping detail caches intact!
    this.http.invalidateCache(['tasks', 'list']);
    return { ...created, id: Date.now() };
  }
}