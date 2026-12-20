import { EventEmitter } from "./helpers/event-emitter";
import { hmrRegistry } from "./hmr";
import { scheduleUpdate } from "./scheduler";
import { KeyedPoolEntry, OnInit, OnDestroy, OnChanges, SimpleChange } from "./types";

interface ComponentInternal extends BaseComponent {
  __watchers?: Map<string, string[]>;
  __outputs?: string[];
  [key: string]: unknown;
}

function isNonReactiveObject(val: object): boolean {
  return (
    val instanceof EventEmitter ||
    val instanceof Node ||
    val instanceof Map ||
    val instanceof Set ||
    val instanceof WeakMap ||
    val instanceof WeakSet ||
    val instanceof Date ||
    val instanceof RegExp ||
    val instanceof Promise ||
    val instanceof Error ||
    val instanceof ArrayBuffer ||
    ArrayBuffer.isView(val) ||
    '_validators' in val ||
    'controls' in val
  );
}

function createReactive<T extends object>(
  target: T,
  onMutate: () => void,
  onPropChange?: (prop: string, newVal: unknown, oldVal: unknown) => void,
  cache = new WeakMap<object, object>()
): T {
  const existing = cache.get(target);
  if (existing) return existing as T;

  const isHostElement = target instanceof HTMLElement;

  const proxy = new Proxy(target, {
    get(obj, prop, receiver) {
      const val = Reflect.get(obj, prop, isHostElement ? obj : receiver);
      if (typeof val === 'object' && val !== null && !isNonReactiveObject(val)) {
        return createReactive(val, onMutate, undefined, cache);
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
    },
    deleteProperty(obj, prop) {
      const hadKey = Object.prototype.hasOwnProperty.call(obj, prop);
      const oldVal = Reflect.get(obj, prop, obj);
      const result = Reflect.deleteProperty(obj, prop);
      if (hadKey && result) {
        if (onPropChange && typeof prop === 'string') {
          onPropChange(prop, undefined, oldVal);
        }
        onMutate();
      }
      return result;
    }
  });

  cache.set(target, proxy);
  return proxy;
}

export abstract class BaseComponent extends HTMLElement {
  public __proxy: this;
  public __root: ShadowRoot;
  public __triggerUpdate: () => void;
  public __keyedPools = new Map<string, Map<unknown, KeyedPoolEntry>>();
  private __pendingChanges: Record<string, SimpleChange> = {};
  private __isInitialized = false;
  private __isMounted = false;
  private __cleanups: Array<() => void> = [];
  private __boundUpdate: () => void;

  constructor() {
    super();
    this.__root = this.attachShadow({ mode: 'open' });
    this.__boundUpdate = () => this.__runUpdateCycle();
    this.__triggerUpdate = () => scheduleUpdate(this.__boundUpdate);

    this.__proxy = createReactive(this, this.__triggerUpdate, (prop, newVal, oldVal) => {
      const watchers = (this as unknown as ComponentInternal).__watchers;
      const handlers = watchers?.get(prop);
      if (handlers) {
        const proxyRecord = this.__proxy as unknown as Record<string, unknown>;
        handlers.forEach(method => {
          const fn = proxyRecord[method];
          if (typeof fn === 'function') {
            (fn as (n: unknown, o: unknown) => void).call(this.__proxy, newVal, oldVal);
          }
        });
      }
    });

    const internal = this as unknown as ComponentInternal;
    const outputs: string[] = internal.__outputs || [];
    outputs.forEach(prop => {
      internal[prop] = new EventEmitter(this, prop);
    });
  }

  public __registerCleanup(fn: () => void) {
    this.__cleanups.push(fn);
  }

  public __recordInputChange(prop: string, prev: unknown, current: unknown) {
    this.__pendingChanges[prop] = { prev, current };
    this.__triggerUpdate();
  }

  public connectedCallback() {
    const internal = this as unknown as Record<string, unknown>;
    for (const key of Object.keys(this)) {
      const val = internal[key];
      if (val && typeof val === 'object' && 'emit' in val) {
        const emitter = val as { host?: HTMLElement; eventName?: string };
        emitter.host = this;
        emitter.eventName = key;
      }
    }

    const tag = this.tagName.toLowerCase();
    if (!hmrRegistry.has(tag)) hmrRegistry.set(tag, new Set());
    hmrRegistry.get(tag)!.add(this);

    if (!this.__isMounted) {
      this.__isMounted = true;
      this.__mount();
    }

    if (!this.__isInitialized) {
      this.__isInitialized = true;
      (this.__proxy as Partial<OnInit>).onInit?.();
    }

    this.__flushChanges();
    this.__update();
  }

  public disconnectedCallback() {
    hmrRegistry.get(this.tagName.toLowerCase())?.delete(this);
    const cleanups = this.__cleanups.splice(0);
    cleanups.forEach(fn => fn());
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