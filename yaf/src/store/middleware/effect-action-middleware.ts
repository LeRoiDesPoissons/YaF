import { Middleware } from "../types";

export const effectActionMiddleware: Middleware<any, any> =
  ({ dispatch, getState }) =>
  next =>
  action => {
    if (typeof action === 'function') {
      return action(dispatch, getState);
    }
    return next(action);
  };