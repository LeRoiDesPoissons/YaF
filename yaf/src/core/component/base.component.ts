import { EventEmitter } from "./helpers/event-emitter";
import { hmrRegistry } from "./hmr";
import { scheduleUpdate } from "./scheduler";
import { OnInit, OnDestroy, OnChanges } from "./types";

function createReactive<T extends object>(
  target: T,
  onMutate: () => void,
  onPropChange?: (prop: string, newVal: any, oldVal: any) => void
): T {
  return new Proxy(target, {
    get(obj, prop) {
      const val = Reflect.get(obj, prop, obj);
      if (
        typeof val === 'object' &&
        val !== null &&
        !(val instanceof EventEmitter) &&
        !(val instanceof Node) &&
        !(val instanceof Map) &&
        !(val instanceof Set) &&
        !('_validators' in val) &&
        !('controls' in val)
      ) {
        return createReactive(val, onMutate);
      }
      return val;
    },
    set(obj, prop, value) {
      const oldVal = Reflect.get(obj, prop, obj);
      const result = Reflect.set(obj, prop, value, obj);
      if (oldVal !== value) {
        if (onPropChange && typeof prop === 'string') {
          onPropChange(prop, value, oldVal);
        }
        onMutate();
      }
      return result;
    }
  });
}

export abstract class BaseComponent extends HTMLElement {
  public __proxy: any;
  public __root: ShadowRoot;
  public __triggerUpdate: () => void;
  public __keyedPools = new Map<string, Map<any, { el: HTMLElement; update: (item: any) => void }>>();
  private __pendingChanges: Record<string, { prev: any; current: any }> = {};
  private __isInitialized = false;

  constructor() {
    super();
    this.__root = this.attachShadow({ mode: 'open' });
    this.__triggerUpdate = () => scheduleUpdate(() => this.__runUpdateCycle());

    this.__proxy = createReactive(this, this.__triggerUpdate, (prop, newVal, oldVal) => {
      const watchers: Map<string, string[]> | undefined = (this as any).__watchers;
      const handlers = watchers?.get(prop);
      if (handlers) {
        handlers.forEach(method => (this.__proxy as any)[method](newVal, oldVal));
      }
    });

    const outputs: string[] = (this as any).__outputs || [];
    outputs.forEach(prop => {
      (this as any)[prop] = new EventEmitter(this, prop);
    });
  }

  public __recordInputChange(prop: string, prev: any, current: any) {
    this.__pendingChanges[prop] = { prev, current };
    this.__triggerUpdate();
  }

  public connectedCallback() {
    for (const key of Object.keys(this)) {
      const val = (this as any)[key];
      if (val && typeof val === 'object' && 'emit' in val) {
        val.host = this;
        val.eventName = key;
      }
    }

    const tag = this.tagName.toLowerCase();
    if (!hmrRegistry.has(tag)) hmrRegistry.set(tag, new Set());
    hmrRegistry.get(tag)!.add(this);

    this.__mount();

    if (!this.__isInitialized) {
      this.__isInitialized = true;
      (this.__proxy as Partial<OnInit>).onInit?.();
    }

    this.__flushChanges();
    this.__update();
  }

  public disconnectedCallback() {
    hmrRegistry.get(this.tagName.toLowerCase())?.delete(this);
    (this.__proxy as Partial<OnDestroy>).onDestroy?.();
  }

  public __runUpdateCycle() {
    this.__flushChanges();
    this.__update();
  }

  private __flushChanges() {
    if (Object.keys(this.__pendingChanges).length > 0) {
      const changes = this.__pendingChanges;
      this.__pendingChanges = {};
      (this.__proxy as Partial<OnChanges>).onChanges?.(changes);
    }
  }

  abstract __mount(): void;
  abstract __update(): void;
}