/**
 * Exponential-backoff retry policy for {@link HttpClient}.
 */
export interface RetryConfig {
  /**
   * Maximum number of retry attempts after the initial failure.
   * @example `2`
   */
  count: number;
  /**
   * Initial backoff delay in milliseconds before the first retry (defaults to `300`).
   * @example `250`
   */
  delayMs?: number;
  /**
   * Multiplier applied to `delayMs` on each subsequent retry (defaults to `2`).
   * @example `2`
   */
  backoffFactor?: number;
  /**
   * HTTP status codes eligible for retry (defaults to `[408, 429, 500, 502, 503, 504]`).
   * @example `[502, 503, 504]`
   */
  retryOnStatus?: number[];
}
