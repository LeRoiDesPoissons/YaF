import { Action } from "./action.interface";
import { EffectAction } from "./effect-action.type";

export type Dispatch<S, A extends Action = Action> = <R = void>(
  action: A | EffectAction<R, S, A>
) => R;