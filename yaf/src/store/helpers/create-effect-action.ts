import { EffectAction } from "../types";

export function createEffectAction<Arg, Returned, S = any>(
  typePrefix: string,
  payloadCreator: (arg: Arg, api: { getState: () => S; dispatch: any }) => Promise<Returned>
) {
  const pendingType = `${typePrefix}/pending` as const;
  const fulfilledType = `${typePrefix}/fulfilled` as const;
  const rejectedType = `${typePrefix}/rejected` as const;

  const creator = (arg: Arg): EffectAction<Promise<Returned>, S> => {
    return async (dispatch, getState) => {
      dispatch({ type: pendingType, payload: arg });
      try {
        const result = await payloadCreator(arg, { getState, dispatch });
        dispatch({ type: fulfilledType, payload: result });
        return result;
      } catch (err: any) {
        dispatch({ type: rejectedType, payload: err?.message || String(err) });
        throw err;
      }
    };
  };

  creator.pending = pendingType;
  creator.fulfilled = fulfilledType;
  creator.rejected = rejectedType;

  return creator;
}