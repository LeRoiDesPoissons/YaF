import { ref } from "./ref";
import { ResourceState } from "./types";

/**
 * Wraps an async `fetcher` in reactive `data`, `loading`, and `error` refs with built-in abort support.
 *
 * @param fetcher Async loader receiving an `AbortSignal` cancelled on `reload()` or `abort()`.
 * @param immediate Whether to trigger the initial load immediately (defaults to `true`).
 * @example
 * ```ts
 * const users = resource((signal) => http.get<User[]>('/users', { signal }));
 * ```
 */
export function resource<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  immediate = true
): ResourceState<T> {
  const data = ref<T | undefined>(undefined);
  const loading = ref<boolean>(false);
  const error = ref<unknown>(null);
  let controller: AbortController | null = null;

  const abort = () => {
    if (controller) {
      controller.abort();
      controller = null;
      loading.set(false);
    }
  };

  const reload = async () => {
    if (controller) {
      controller.abort();
    }
    const nextController = new AbortController();
    controller = nextController;
    loading.set(true);
    error.set(null);

    try {
      const result = await fetcher(nextController.signal);
      if (!nextController.signal.aborted) {
        data.set(result);
      }
    } catch (err: unknown) {
      if (!nextController.signal.aborted) {
        error.set(err);
      }
    } finally {
      if (controller === nextController) {
        loading.set(false);
      }
    }
  };

  if (immediate) {
    void reload();
  }

  return { data, loading, error, reload, abort };
}
