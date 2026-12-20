import { hmrRegistry } from "../component/hmr";
import { Injector } from "../di";
import { pipeRegistry } from "../pipes";

export function attachDevtools(): void {
  if (typeof window === 'undefined') return;
  const globalWindow = window as unknown as Record<string, unknown>;
  globalWindow.__YAF__ = {
    components: () => {
      const result: Record<string, unknown[]> = {};
      for (const [tag, instances] of hmrRegistry.entries()) {
        result[tag] = Array.from(instances).map(inst => inst.__proxy);
      }
      return result;
    },
    injector: Injector,
    pipes: pipeRegistry
  };
}
