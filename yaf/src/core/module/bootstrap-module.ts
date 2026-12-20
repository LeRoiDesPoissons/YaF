import { Router } from "../../router";
import { attachDevtools } from "../devtools";
import { ComponentConstructor, Constructor } from "../types";
import { registerModule } from "./helpers";
import { ModuleConstructor } from "./types";

export function bootstrapModule(
  rootModule: Constructor,
  mountTarget: string | HTMLElement = 'body'
) {
  attachDevtools();
  registerModule(rootModule);

  const meta = (rootModule as ModuleConstructor).__moduleMeta;
  if (meta?.bootstrap) {
    const selector = (meta.bootstrap as ComponentConstructor).__selector;
    const container =
      typeof mountTarget === 'string' ? document.querySelector(mountTarget) : mountTarget;
    if (container && selector) {
      container.innerHTML = `<${selector}></${selector}>`;
    }
  }

  Router.init();
}