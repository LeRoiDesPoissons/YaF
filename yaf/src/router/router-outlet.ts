import { Router } from "./router";


export class RouterOutlet extends HTMLElement {
  public depth = 0;
  public currentTag = '';

  public connectedCallback() {
    this.depth = this.computeDepth();
    Router.registerOutlet(this);
  }

  public disconnectedCallback() {
    Router.unregisterOutlet(this);
  }

  private computeDepth(): number {
    let depth = 0;
    let node: Node | null = this;
    while (node) {
      const root = node.getRootNode();
      if (root instanceof ShadowRoot) {

        if (root.host.parentElement?.tagName.toLowerCase() === 'router-outlet') {
          depth++;
        }
        node = root.host;
      } else {
        break;
      }
    }
    return depth;
  }
}