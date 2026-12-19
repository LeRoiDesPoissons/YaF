import { Router } from "../../router";
import { Constructor } from "../types";
import { registerModule } from "./helpers";
import { ModuleMetadata } from "./types";

export function bootstrapModule(
  rootModule: Constructor, 
  mountTarget: string | HTMLElement = 'body'
) {
  registerModule(rootModule);

  const meta: ModuleMetadata = (rootModule as any).__moduleMeta;
  if (meta.bootstrap) {
    const selector = (meta.bootstrap as any).__selector;
    const container =
      typeof mountTarget === 'string' ? document.querySelector(mountTarget) : mountTarget;
    if (container && selector) {
      container.innerHTML = `<${selector}></${selector}>`;
    }
  }

  Router.init();
}