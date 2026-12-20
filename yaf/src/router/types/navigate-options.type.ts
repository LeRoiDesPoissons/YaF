/**
 * Map of query string parameters. `null` and `undefined` values are omitted
 * (or removed when `mergeQuery` is `true`).
 *
 * @example `{ filter: 'active', page: 2 }`
 */
export type QueryParams = Record<string, string | number | boolean | null | undefined>;

/**
 * Options for {@link RouterService.navigate}.
 */
export interface NavigateOptions {
  /**
   * Query string parameters to append or merge onto the target URL.
   * @example `{ filter: 'active', page: 2 }`
   */
  query?: QueryParams;
  /**
   * When `true`, replaces the current history entry instead of pushing a new one.
   */
  replace?: boolean;
  /**
   * When `true`, merges `query` with the current URL's existing query parameters.
   * Setting a key to `null` or `undefined` removes it.
   */
  mergeQuery?: boolean;
}
