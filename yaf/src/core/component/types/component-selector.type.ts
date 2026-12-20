/**
 * Custom element tag selector that must contain at least one hyphen (required by the Web Components spec).
 *
 * @example `'app-task-card'`
 */
export type ComponentSelector = `${string}-${string}`;

/**
 * Validates a component selector literal at compile time and produces a human-readable
 * TypeScript error message when the selector is missing a hyphen.
 */
export type ValidComponentSelector<S extends string> =
  S extends `${string}-${string}`
    ? S
    : "Selector must contain a hyphen (e.g. 'app-my-component')";
