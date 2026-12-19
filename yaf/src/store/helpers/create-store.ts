import { Store } from "../store";
import { Action, Reducer, Middleware } from "../types";

export function createStore<S, A extends Action = Action>(
  reducer: Reducer<S, A>,
  initialState: S,
  middlewares: Middleware<S, A>[] = []
): Store<S, A> {
  return new Store(reducer, initialState, middlewares);
}