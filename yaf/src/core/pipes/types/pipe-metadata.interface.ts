/**
 * Metadata passed to `@Pipe({ ... })`.
 */
export interface PipeMetadata {
  /**
   * Template pipe name used after `|` in interpolations.
   * @example `'truncate'`
   */
  name: string;
}
