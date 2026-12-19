import { BaseComponent } from "../core";
import { Action, Dispatch, Listener, Reducer, Middleware, EffectAction } from "./types";

export class Store<S, A extends Action = Action> {
  private state: S;
  private listeners = new Set<Listener<S>>();
  private dispatchFn: (action: any) => any;

  constructor(
    private reducer: Reducer<S, A>,
    initialState: S,
    middlewares: Middleware<S, A>[] = []
  ) {
    this.state = initialState;

    const baseDispatch = (action: A) => {
      const prevState = this.state;
      const nextState = this.reducer(prevState, action);

      if (nextState !== prevState) {
        this.state = nextState;
        this.listeners.forEach(listener => listener(this.state, prevState));
      }
    };

    const api = {
      getState: () => this.state,
      dispatch: (<R = void>(action: A | EffectAction<R, S, A>) =>
        this.dispatch(action)) as Dispatch<S, A>
    };

    const chain = middlewares.map(mw => mw(api));
    this.dispatchFn = chain.reduceRight<(action: any) => any>(
      (next, mw) => mw(next),
      baseDispatch
    );
  }

  public getState(): S {
    return this.state;
  }

  public dispatch<R = void>(action: A | EffectAction<R, S, A>): R {
    return this.dispatchFn(action);
  }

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

  public subscribe(listener: Listener<S>): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public connect(component: any): () => void {
    const unsubscribe = this.subscribe(() => {
      component.__triggerUpdate?.();
    });

    if (typeof component.disconnectedCallback === 'function') {
      const origDisconnected = component.disconnectedCallback.bind(component);
      component.disconnectedCallback = () => {
        unsubscribe();
        origDisconnected();
      };
    }

    return unsubscribe;
  }
}