import { Action } from "./action.interface";

export type EffectAction<R, S, A extends Action = Action> = (
  dispatch: <Res = void>(action: A | EffectAction<Res, S, A>) => Res,
  getState: () => S
) => R;