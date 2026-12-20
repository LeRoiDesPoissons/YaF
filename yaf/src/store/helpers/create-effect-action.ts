import { Dispatch, EffectAction } from "../types";

/**
 * Creates an async action creator that automatically dispatches `<prefix>/pending`,
 * `<prefix>/fulfilled`, and `<prefix>/rejected` lifecycle actions.
 */
export function createEffectAction<Arg, Returned, S = unknown>(
  typePrefix: string,
  payloadCreator: (arg: Arg, api: { getState: () => S; dispatch: Dispatch<S> }) => Promise<Returned>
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
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        dispatch({ type: rejectedType, payload: message });
        throw err;
      }
    };
  };

  creator.pending = pendingType;
  creator.fulfilled = fulfilledType;
  creator.rejected = rejectedType;

  return creator;
}