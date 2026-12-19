import { Action } from "./action.interface";
import { Dispatch } from "./dispatch.type";

export type Middleware<S, A extends Action = Action> = (api: {
  getState: () => S;
  dispatch: Dispatch<S, A>;
}) => (next: (action: any) => any) => (action: any) => any;