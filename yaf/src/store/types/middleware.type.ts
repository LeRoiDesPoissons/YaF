import { Action } from "./action.interface";
import { Dispatch } from "./dispatch.type";
import { NextDispatch } from "./next-dispatch.type";

export type Middleware<S, A extends Action = Action> = (api: {
  getState: () => S;
  dispatch: Dispatch<S, A>;
}) => (next: NextDispatch) => (action: unknown) => unknown;