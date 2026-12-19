import { CacheKey } from "./cache-key.type";
import { RetryConfig } from "./retry-config.interface";

export interface HttpRequestOptions {
  headers?: Record<string, string>;
  params?: Record<string, string | number | boolean | undefined>;
  timeoutMs?: number;
  signal?: AbortSignal;
  cacheKey?: CacheKey;
  cacheTtlMs?: number;
  forceRefresh?: boolean;
  retry?: number | RetryConfig;
}