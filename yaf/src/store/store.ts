import { Action, ConnectableComponent, Dispatch, Listener, Reducer, Middleware, EffectAction, NextDispatch } from "./types";

/**
 * Redux-style predictable state container with middleware support and automatic component updates.
 *
 * @typeParam S State shape.
 * @typeParam A Action union type.
 */
export class Store<S, A extends Action = Action> {
  private state: S;
  private listeners = new Set<Listener<S>>();
  private dispatchFn: NextDispatch;

  constructor(
    private reducer: Reducer<S, A>,
    initialState: S,
    middlewares: Middleware<S, A>[] = []
  ) {
    this.state = initialState;

    const baseDispatch: NextDispatch = (action: unknown) => {
      const prevState = this.state;
      const nextState = this.reducer(prevState, action as A);

      if (nextState !== prevState) {
        this.state = nextState;
        const snapshot = Array.from(this.listeners);
        for (const listener of snapshot) {
          listener(nextState, prevState);
        }
      }
    };

    const api = {
      getState: () => this.state,
      dispatch: (<R = void>(action: A | EffectAction<R, S, A>) =>
        this.dispatch(action)) as Dispatch<S, A>
    };

    const chain = middlewares.map(mw => mw(api));
    this.dispatchFn = chain.reduceRight<NextDispatch>(
      (next, mw) => mw(next),
      baseDispatch
    );
  }

  /** Returns the current state snapshot. */
  public getState(): S {
    return this.state;
  }

  /** Dispatches a plain action or an {@link EffectAction} through the middleware chain. */
  public dispatch<R = void>(action: A | EffectAction<R, S, A>): R {
    return this.dispatchFn(action) as R;
  }

  /** Subscribes to a derived state slice and invokes `callback` whenever the selected reference changes. */
  public select<T>(selector: (state: S) => T, callback: (slice: T) => void): () => void {
    let currentSlice = selector(this.state);
    callback(currentSlice);

    return this.subscribe(nextState => {
      const nextSlice = selector(nextState);
      if (nextSlice !== currentSlice) {
        currentSlice = nextSlice;
        callback(nextSlice);
      }
    });
  }

  /** Subscribes a listener invoked on every state transition; returns an unsubscribe function. */
  public subscribe(listener: Listener<S>): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Connects a component so store state changes schedule batched DOM updates and clean up on unmount. */
  public connect(component: object): () => void {
    const target = component as ConnectableComponent;
    const unsubscribe = this.subscribe(() => {
      target.__triggerUpdate?.();
    });

    if (typeof target.__registerCleanup === 'function') {
      target.__registerCleanup(unsubscribe);
    } else if (typeof target.disconnectedCallback === 'function') {
      const origDisconnected = target.disconnectedCallback.bind(target);
      target.disconnectedCallback = () => {
        unsubscribe();
        origDisconnected();
      };
    }

    return unsubscribe;
  }
}
