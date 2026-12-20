import { Action, Dispatch, Middleware } from "../types";

export const effectActionMiddleware: Middleware<unknown, Action> =
  ({ dispatch, getState }) =>
  next =>
  action => {
    if (typeof action === 'function') {
      return (action as (d: Dispatch<unknown, Action>, g: () => unknown) => unknown)(
        dispatch,
        getState
      );
    }
    return next(action);
  };