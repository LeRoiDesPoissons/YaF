import { Action } from "./action.interface";

export type EffectAction<R, S, A extends Action = Action> = (
  dispatch: (action: A | EffectAction<any, S, A>) => any,
  getState: () => S
) => R;