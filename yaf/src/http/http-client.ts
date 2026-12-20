import { Injectable } from "../core";
import { HttpError } from "./helpers";
import { RequestInterceptor, ResponseInterceptor, HttpRequestOptions, HttpRequestConfig, RetryConfig, CacheKey } from "./types";

interface CacheEntry {
  segments: string[];
  data: unknown;
  expiresAt: number;
}

interface InFlightEntry {
  segments: string[];
  promise: Promise<unknown>;
  invalidated: boolean;
}

const DEFAULT_RETRY_STATUSES = new Set([408, 429, 500, 502, 503, 504]);
const DEFAULT_CACHE_TTL_MS = 60_000;
const MAX_CACHE_ENTRIES = 500;

/**
 * Injectable HTTP client with typed methods, request/response interceptors,
 * exponential-backoff retries, and bounded hierarchical `CacheKey` caching.
 */
@Injectable()
export class HttpClient {
  private baseUrl = '';
  private defaultHeaders: Record<string, string> = {
    Accept: 'application/json'
  };
  private requestInterceptors: RequestInterceptor[] = [];
  private responseInterceptors: ResponseInterceptor[] = [];

  private cache = new Map<string, CacheEntry>();
  private inFlight = new Map<string, InFlightEntry>();

  /** Configures a default `baseUrl` and/or default request `headers` for all requests. */
  public configure(options: { baseUrl?: string; headers?: Record<string, string> }) {
    if (options.baseUrl !== undefined) {
      this.baseUrl = options.baseUrl.replace(/\/$/, '');
    }
    if (options.headers) {
      this.defaultHeaders = { ...this.defaultHeaders, ...options.headers };
    }
  }

  /** Registers an async or sync interceptor invoked before each HTTP attempt. */
  public addRequestInterceptor(interceptor: RequestInterceptor) {
    this.requestInterceptors.push(interceptor);
  }

  /** Registers an async or sync interceptor invoked on each raw `Response`. */
  public addResponseInterceptor(interceptor: ResponseInterceptor) {
    this.responseInterceptors.push(interceptor);
  }

  /** Invalidates cached and in-flight entries matching a key, hierarchical array prefix, or `RegExp`. */
  public invalidateCache(matcher: CacheKey | RegExp): void {
    if (matcher instanceof RegExp) {
      for (const key of this.cache.keys()) {
        if (matcher.test(key)) this.cache.delete(key);
      }
      for (const [key, entry] of this.inFlight.entries()) {
        if (matcher.test(key)) {
          entry.invalidated = true;
          this.inFlight.delete(key);
        }
      }
      return;
    }

    const targetSegments = this.normalizeKeySegments(matcher);
    const isArrayPrefix = Array.isArray(matcher);

    for (const [serializedKey, entry] of this.cache.entries()) {
      if (this.matchesSegments(entry.segments, targetSegments, isArrayPrefix)) {
        this.cache.delete(serializedKey);
      }
    }

    for (const [serializedKey, entry] of this.inFlight.entries()) {
      if (this.matchesSegments(entry.segments, targetSegments, isArrayPrefix)) {
        entry.invalidated = true;
        this.inFlight.delete(serializedKey);
      }
    }
  }

  /** Clears all cached responses and marks all in-flight cached requests as invalidated. */
  public clearCache(): void {
    this.cache.clear();
    for (const entry of this.inFlight.values()) {
      entry.invalidated = true;
    }
    this.inFlight.clear();
  }

  public get<T>(url: string, options?: HttpRequestOptions): Promise<T> {
    return this.request<T>({ method: 'GET', url, ...options });
  }

  public post<T, B = unknown>(url: string, body?: B, options?: HttpRequestOptions): Promise<T> {
    return this.request<T>({ method: 'POST', url, body, ...options });
  }

  public put<T, B = unknown>(url: string, body?: B, options?: HttpRequestOptions): Promise<T> {
    return this.request<T>({ method: 'PUT', url, body, ...options });
  }

  public patch<T, B = unknown>(url: string, body?: B, options?: HttpRequestOptions): Promise<T> {
    return this.request<T>({ method: 'PATCH', url, body, ...options });
  }

  public delete<T = void>(url: string, options?: HttpRequestOptions): Promise<T> {
    return this.request<T>({ method: 'DELETE', url, ...options });
  }

  public async request<T>(initialConfig: HttpRequestConfig): Promise<T> {
    const rawCacheKey = initialConfig.method === 'GET' ? initialConfig.cacheKey : undefined;
    const segments = rawCacheKey !== undefined ? this.normalizeKeySegments(rawCacheKey) : undefined;
    const serializedKey = segments ? JSON.stringify(segments) : undefined;

    if (serializedKey && segments && !initialConfig.forceRefresh) {
      const cached = this.cache.get(serializedKey);
      if (cached && cached.expiresAt > Date.now()) {
        return cached.data as T;
      }
      if (cached) {
        this.cache.delete(serializedKey);
      }

      if (!initialConfig.signal) {
        const existingFlight = this.inFlight.get(serializedKey);
        if (existingFlight) {
          return existingFlight.promise as Promise<T>;
        }
      }
    }

    const flightEntry: InFlightEntry | null =
      serializedKey && segments
        ? { segments, promise: Promise.resolve(), invalidated: false }
        : null;

    const executePromise = this.executeWithRetry<T>(initialConfig).then(data => {
      if (serializedKey && segments && flightEntry && !flightEntry.invalidated) {
        const ttl = initialConfig.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS;
        if (ttl > 0) {
          this.setCacheEntry(serializedKey, {
            segments,
            data,
            expiresAt: Date.now() + ttl
          });
        }
      }
      return data;
    });

    if (serializedKey && flightEntry && !initialConfig.signal) {
      flightEntry.promise = executePromise;
      this.inFlight.set(serializedKey, flightEntry);
      executePromise.finally(() => {
        if (this.inFlight.get(serializedKey) === flightEntry) {
          this.inFlight.delete(serializedKey);
        }
      });
    }

    return executePromise;
  }

  private setCacheEntry(key: string, entry: CacheEntry) {
    if (this.cache.size >= MAX_CACHE_ENTRIES) {
      const now = Date.now();
      for (const [k, v] of this.cache.entries()) {
        if (v.expiresAt <= now) this.cache.delete(k);
      }
      if (this.cache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = this.cache.keys().next().value;
        if (oldestKey !== undefined) this.cache.delete(oldestKey);
      }
    }
    this.cache.set(key, entry);
  }

  private normalizeKeySegments(key: CacheKey): string[] {
    if (Array.isArray(key)) {
      return key.map(part => String(part ?? ''));
    }
    return [String(key)];
  }

  private matchesSegments(
    entrySegments: string[],
    targetSegments: string[],
    allowPrefix: boolean
  ): boolean {
    if (allowPrefix) {
      if (targetSegments.length > entrySegments.length) return false;
      return targetSegments.every((seg, idx) => entrySegments[idx] === seg);
    }
    return (
      entrySegments.length === targetSegments.length &&
      targetSegments.every((seg, idx) => entrySegments[idx] === seg)
    );
  }

  private buildUrl(url: string, params?: HttpRequestOptions['params']): string {
    const base = url.startsWith('http://') || url.startsWith('https://')
      ? url
      : `${this.baseUrl}${url.startsWith('/') ? url : `/${url}`}`;

    if (!params) return base;

    const searchParams = new URLSearchParams();
    for (const [key, val] of Object.entries(params)) {
      if (val !== undefined) {
        searchParams.set(key, String(val));
      }
    }

    const qs = searchParams.toString();
    return qs ? `${base}${base.includes('?') ? '&' : '?'}${qs}` : base;
  }

  private normalizeRetryConfig(retry?: number | RetryConfig): RetryConfig {
    if (!retry) return { count: 0 };
    if (typeof retry === 'number') {
      return { count: retry, delayMs: 300, backoffFactor: 2 };
    }
    return {
      count: retry.count,
      delayMs: retry.delayMs ?? 300,
      backoffFactor: retry.backoffFactor ?? 2,
      retryOnStatus: retry.retryOnStatus
    };
  }

  private shouldRetry(err: unknown, policy: RetryConfig): boolean {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return false;
    }

    if (err instanceof HttpError) {
      const allowedStatuses = policy.retryOnStatus
        ? new Set(policy.retryOnStatus)
        : DEFAULT_RETRY_STATUSES;
      return allowedStatuses.has(err.status);
    }

    return err instanceof TypeError;
  }

  private sleep(ms: number, signal?: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(new DOMException('Aborted', 'AbortError'));
        return;
      }
      const timer = setTimeout(() => {
        signal?.removeEventListener('abort', onAbort);
        resolve();
      }, ms);
      const onAbort = () => {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      };
      signal?.addEventListener('abort', onAbort, { once: true });
    });
  }

  private isNativeBodyInit(body: unknown): body is BodyInit {
    if (typeof body === 'string') return true;
    if (typeof FormData !== 'undefined' && body instanceof FormData) return true;
    if (typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams) return true;
    if (typeof Blob !== 'undefined' && body instanceof Blob) return true;
    if (body instanceof ArrayBuffer || ArrayBuffer.isView(body)) return true;
    if (typeof ReadableStream !== 'undefined' && body instanceof ReadableStream) return true;
    return false;
  }

  private async executeSingleAttempt<T>(initialConfig: HttpRequestConfig): Promise<T> {
    let config: HttpRequestConfig = {
      ...initialConfig,
      headers: { ...this.defaultHeaders, ...initialConfig.headers }
    };

    for (const interceptor of this.requestInterceptors) {
      config = await interceptor(config);
    }

    const fullUrl = this.buildUrl(config.url, config.params);
    const headers: Record<string, string> = { ...config.headers };

    let serializedBody: BodyInit | undefined;
    if (config.body !== undefined && config.body !== null) {
      if (this.isNativeBodyInit(config.body)) {
        serializedBody = config.body;
      } else {
        const hasContentType = Object.keys(headers).some(k => k.toLowerCase() === 'content-type');
        if (!hasContentType) {
          headers['Content-Type'] = 'application/json';
        }
        serializedBody = JSON.stringify(config.body);
      }
    }

    const controller = new AbortController();
    const timeoutId = config.timeoutMs
      ? setTimeout(() => controller.abort(), config.timeoutMs)
      : undefined;

    const onExternalAbort = () => controller.abort();
    if (config.signal) {
      if (config.signal.aborted) {
        controller.abort();
      } else {
        config.signal.addEventListener('abort', onExternalAbort, { once: true });
      }
    }

    try {
      let response = await fetch(fullUrl, {
        method: config.method,
        headers,
        body: serializedBody,
        signal: controller.signal
      });

      for (const interceptor of this.responseInterceptors) {
        response = await interceptor(response);
      }

      if (response.status === 204 || response.status === 205) {
        return undefined as T;
      }

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      const isJson = contentType.includes('application/json') || contentType.includes('+json');
      const rawText = await response.text();
      const data = isJson ? (rawText ? JSON.parse(rawText) : undefined) : rawText;

      if (!response.ok) {
        throw new HttpError(response.status, response.statusText, data, fullUrl);
      }

      return data as T;
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      config.signal?.removeEventListener('abort', onExternalAbort);
    }
  }

  private async executeWithRetry<T>(initialConfig: HttpRequestConfig): Promise<T> {
    const retryPolicy = this.normalizeRetryConfig(initialConfig.retry);
    let attempt = 0;

    while (true) {
      try {
        return await this.executeSingleAttempt<T>(initialConfig);
      } catch (err: unknown) {
        const canRetry = attempt < retryPolicy.count && this.shouldRetry(err, retryPolicy);
        if (!canRetry) {
          throw err;
        }

        const backoff =
          (retryPolicy.delayMs ?? 300) * Math.pow(retryPolicy.backoffFactor ?? 2, attempt);
        attempt++;
        await this.sleep(backoff, initialConfig.signal);
      }
    }
  }
}
