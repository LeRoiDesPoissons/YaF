import { Emitter } from "./helpers/emitter";
import { hmrRegistry } from "./hmr";
import { cleanupSubscriber, reactiveContext, Subscriber, trackSubscriber } from "../reactivity/reactive-context";
import { scheduleUpdate } from "./scheduler";
import { KeyedPoolEntry, OnMount, OnUnmount, OnChanges, SimpleChange } from "./types";

const IS_REACTIVE_PROXY = Symbol('yaf.isReactiveProxy');

interface ComponentInternal extends BaseComponent {
  __watchers?: Map<string, string[]>;
  __hostBindings?: Map<string, string>;
  __hostListeners?: Array<{ eventName: string; methodKey: string }>;
  [key: string]: unknown;
}

function isNonReactiveObject(val: object): boolean {
  if (IS_REACTIVE_PROXY in val) return true;
  if (
    val instanceof Emitter ||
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
    ArrayBuffer.isView(val)
  ) {
    return true;
  }
  if (typeof URL !== 'undefined' && val instanceof URL) return true;
  if (typeof URLSearchParams !== 'undefined' && val instanceof URLSearchParams) return true;
  if (typeof FormData !== 'undefined' && val instanceof FormData) return true;
  if (typeof Blob !== 'undefined' && val instanceof Blob) return true;
  if (typeof AbortController !== 'undefined' && val instanceof AbortController) return true;
  if (typeof AbortSignal !== 'undefined' && val instanceof AbortSignal) return true;

  const rec = val as Record<string, unknown>;
  if ('_validators' in rec && typeof rec.setValue === 'function') return true;
  if ('controls' in rec && typeof rec.markAllAsTouched === 'function') return true;
  if (typeof rec.getState === 'function' && typeof rec.dispatch === 'function') return true;
  if (typeof rec.request === 'function' && typeof rec.invalidateCache === 'function') return true;

  return false;
}

function createReactive<T extends object>(
  target: T,
  onMutate: () => void,
  onPropChange?: (prop: string, newVal: unknown, oldVal: unknown) => void,
  cache = new WeakMap<object, object>()
): T {
  if (IS_REACTIVE_PROXY in target) return target;
  const existing = cache.get(target);
  if (existing) return existing as T;

  const isHostElement = target instanceof HTMLElement;
  const propSubscribers = new Map<PropertyKey, Set<Subscriber>>();

  const track = (prop: PropertyKey) => {
    if (!reactiveContext.current) return;
    let subs = propSubscribers.get(prop);
    if (!subs) {
      subs = new Set();
      propSubscribers.set(prop, subs);
    }
    trackSubscriber(subs);
  };

  const trigger = (prop: PropertyKey) => {
    const subs = propSubscribers.get(prop);
    if (subs) {
      Array.from(subs).forEach(fn => fn());
    }
  };

  const proxy = new Proxy(target, {
    has(obj, prop) {
      if (prop === IS_REACTIVE_PROXY) return true;
      return Reflect.has(obj, prop);
    },
    get(obj, prop, receiver) {
      if (prop === IS_REACTIVE_PROXY) return true;
      track(prop);
      const val = Reflect.get(obj, prop, isHostElement ? obj : receiver);
      if (typeof val === 'object' && val !== null && !isNonReactiveObject(val)) {
        return createReactive(val, onMutate, undefined, cache);
      }
      return val;
    },
    set(obj, prop, value) {
      const oldVal = Reflect.get(obj, prop, obj);
      const result = Reflect.set(obj, prop, value, obj);
      if (!Object.is(oldVal, value)) {
        if (onPropChange && typeof prop === 'string') {
          onPropChange(prop, value, oldVal);
        }
        trigger(prop);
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
        trigger(prop);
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
  public __triggerUpdate: Subscriber;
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
    const trigger: Subscriber = () => scheduleUpdate(this.__boundUpdate);
    trigger.deps = new Set();
    this.__triggerUpdate = trigger;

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
  }

  public __registerCleanup(fn: () => void) {
    this.__cleanups.push(fn);
  }

  public __recordInputChange(prop: string, prev: unknown, current: unknown) {
    this.__pendingChanges[prop] = { prev, current };
    const watchers = (this as unknown as ComponentInternal).__watchers;
    const handlers = watchers?.get(prop);
    if (handlers) {
      const proxyRecord = this.__proxy as unknown as Record<string, unknown>;
      handlers.forEach(method => {
        const fn = proxyRecord[method];
        if (typeof fn === 'function') {
          (fn as (n: unknown, o: unknown) => void).call(this.__proxy, current, prev);
        }
      });
    }
    this.__triggerUpdate();
  }

  public connectedCallback() {
    const internal = this as unknown as Record<string, unknown>;
    for (const key of Object.keys(this)) {
      const val = internal[key];
      if (val instanceof Emitter) {
        val.host = this;
        val.eventName = key;
      }
    }

    const tag = this.tagName.toLowerCase();
    if (!hmrRegistry.has(tag)) hmrRegistry.set(tag, new Set());
    hmrRegistry.get(tag)!.add(this);

    if (!this.__isMounted) {
      this.__isMounted = true;
      this.__mount();
    }

    this.__flushChanges();

    if (!this.__isInitialized) {
      this.__isInitialized = true;
      (this.__proxy as Partial<OnMount>).onMount?.();
    }

    const hostListeners = (this as unknown as ComponentInternal).__hostListeners;
    if (hostListeners) {
      const proxyRecord = this.__proxy as unknown as Record<string, unknown>;
      for (const { eventName, methodKey } of hostListeners) {
        const listener = (event: Event) => {
          const fn = proxyRecord[methodKey];
          if (typeof fn === 'function') {
            (fn as (e: Event) => void).call(this.__proxy, event);
          }
        };
        this.addEventListener(eventName, listener);
        this.__registerCleanup(() => this.removeEventListener(eventName, listener));
      }
    }

    this.__runReactiveUpdate();
  }

  public disconnectedCallback() {
    hmrRegistry.get(this.tagName.toLowerCase())?.delete(this);
    cleanupSubscriber(this.__triggerUpdate);
    const cleanups = this.__cleanups.splice(0);
    cleanups.forEach(fn => fn());
    this.__isInitialized = false;
    (this.__proxy as Partial<OnUnmount>).onUnmount?.();
  }

  public __runUpdateCycle() {
    if (!this.__isMounted || !this.isConnected) return;
    this.__flushChanges();
    this.__runReactiveUpdate();
  }

  private __runReactiveUpdate() {
    cleanupSubscriber(this.__triggerUpdate);
    reactiveContext.runWith(this.__triggerUpdate, () => {
      this.__applyHostBindings();
      this.__update();
    });
  }

  private __applyHostBindings() {
    const bindings = (this as unknown as ComponentInternal).__hostBindings;
    if (!bindings) return;
    const proxyRecord = this.__proxy as unknown as Record<string, unknown>;
    const hostRecord = this as unknown as Record<string, unknown>;

    for (const [propKey, hostTarget] of bindings.entries()) {
      const value = proxyRecord[propKey];
      if (hostTarget.startsWith('class.')) {
        this.classList.toggle(hostTarget.slice(6), Boolean(value));
      } else if (hostTarget.startsWith('attr.')) {
        const attrName = hostTarget.slice(5);
        if (value === null || value === undefined || value === false) {
          this.removeAttribute(attrName);
        } else {
          this.setAttribute(attrName, value === true ? '' : String(value));
        }
      } else if (hostTarget.startsWith('style.')) {
        const styleProp = hostTarget.slice(6);
        this.style.setProperty(styleProp, value == null ? '' : String(value));
      } else {
        hostRecord[hostTarget] = value;
      }
    }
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
