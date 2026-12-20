import { signal } from "./signal";
import { ResourceState } from "./types";

export function resource<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  immediate = true
): ResourceState<T> {
  const data = signal<T | undefined>(undefined);
  const loading = signal<boolean>(false);
  const error = signal<unknown>(null);
  let controller: AbortController | null = null;

  const abort = () => {
    controller?.abort();
    controller = null;
  };

  const reload = async () => {
    abort();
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
