export interface RetryConfig {
  count: number;
  delayMs?: number;
  backoffFactor?: number;
  retryOnStatus?: number[];
}