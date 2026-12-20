/**
 * Options for {@link YafPlugin}.
 */
export interface YafPluginOptions {
  /**
   * Enables `ts-morph` template typechecking during Vite builds (defaults to `true`).
   * @example `YafPlugin({ typecheck: false })`
   */
  typecheck?: boolean;
}
