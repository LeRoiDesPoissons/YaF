# HTTP Client (`yaf/http`)

`HttpClient` is an `@Injectable()` fetch wrapper with typed methods, interceptors, exponential-backoff retries, request timeouts, and hierarchical `CacheKey` caching.

## Configuration & Interceptors

```typescript
import { Injectable } from 'yaf/core';
import { HttpClient } from 'yaf/http';

@Injectable()
export class TaskApiService {
  constructor(private http: HttpClient) {
    this.http.configure({
      baseUrl: '/api',
      headers: { 'X-Client': 'YAF' }
    });

    this.http.addRequestInterceptor(config => ({
      ...config,
      headers: { ...config.headers, Authorization: `Bearer ${getToken()}` }
    }));

    this.http.addResponseInterceptor(response => {
      if (response.status === 401) {
        // handle unauthorized
      }
      return response;
    });
  }
}
```

## Typed Requests, Caching & Retries

```typescript
const tasks = await this.http.get<Task[]>('/todos', {
  params: { _limit: 10, completed: false },
  cacheKey: ['tasks', 'list', filter],
  cacheTtlMs: 30_000,
  timeoutMs: 5_000,
  retry: { count: 2, delayMs: 250, backoffFactor: 2 }
});
```

- **Hierarchical Cache Invalidation**: Calling `invalidateCache(['tasks', 'list'])` clears every cached and in-flight key starting with `['tasks', 'list', ...]`, while keeping `['tasks', 'detail', id]` intact. In-flight requests that finish after invalidation never write stale data back into the cache.
- **Native Body Support**: `FormData`, `Blob`, `URLSearchParams`, `ArrayBuffer`, `ReadableStream`, and strings are sent as-is; plain objects are JSON-serialized with `Content-Type: application/json`.
- **JSON & Empty Responses**: Handles `application/json`, `+json` media types (e.g. `application/problem+json`), `204`/`205`, and empty JSON bodies cleanly.
- **Error Handling**: Non-2xx responses throw `HttpError` with `status`, `statusText`, `data`, and `url`.

```typescript
import { HttpError } from 'yaf/http';

try {
  await this.http.post('/todos', { title: 'New Task' });
  this.http.invalidateCache(['tasks', 'list']);
} catch (err) {
  if (err instanceof HttpError) {
    console.error(err.status, err.data);
  }
}
```
