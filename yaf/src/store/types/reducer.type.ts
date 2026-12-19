import { Action } from "./action.interface";

export type Reducer<S, A extends Action = Action> = (state: S, action: A) => S;