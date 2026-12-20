import { hmrRegistry } from "./hmr-registry";

export function __hmrUpdate(selector: string, newMount: () => void, newUpdate: () => void) {
  const instances = hmrRegistry.get(selector);
  if (!instances) return;
  instances.forEach(instance => {
    instance.__mount = newMount;
    instance.__update = newUpdate;
    instance.__keyedPools.clear();
    instance.__root.innerHTML = '';
    instance.__mount();
    instance.__runUpdateCycle();
  });
}
