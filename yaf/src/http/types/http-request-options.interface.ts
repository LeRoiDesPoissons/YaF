import { CacheKey } from "./cache-key.type";
import { RetryConfig } from "./retry-config.interface";

/**
 * Per-request options for {@link HttpClient} methods (`get`, `post`, `put`, `patch`, `delete`).
 */
export interface HttpRequestOptions {
  /**
   * Additional request headers merged with `HttpClient` defaults.
   * @example `{ Authorization: 'Bearer token' }`
   */
  headers?: Record<string, string>;
  /**
   * Query string parameters appended to the URL (`undefined` values are omitted).
   * @example `{ _limit: 10, completed: true }`
   */
  params?: Record<string, string | number | boolean | undefined>;
  /**
   * Request timeout in milliseconds before aborting.
   * @example `5000`
   */
  timeoutMs?: number;
  /**
   * External `AbortSignal` to cancel the request.
   */
  signal?: AbortSignal;
  /**
   * Cache key (string or hierarchical tuple) for `GET` response caching and prefix invalidation.
   * @example `['tasks', 'list', filter]`
   */
  cacheKey?: CacheKey;
  /**
   * Cache time-to-live in milliseconds (defaults to `60_000`).
   * @example `30_000`
   */
  cacheTtlMs?: number;
  /**
   * When `true`, bypasses cached responses and forces a fresh network request.
   */
  forceRefresh?: boolean;
  /**
   * Retry count or detailed exponential-backoff {@link RetryConfig}.
   * @example `{ count: 2, delayMs: 250, backoffFactor: 2 }`
   */
  retry?: number | RetryConfig;
}
