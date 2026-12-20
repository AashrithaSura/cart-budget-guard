import { useEffect, useReducer } from 'react';
import { loadState, saveState, shopReducer } from '../state/shopReducer.js';

export function useShopState() {
  const [state, dispatch] = useReducer(shopReducer, undefined, () => loadState());

  useEffect(() => {
    saveState(state);
  }, [state]);

  return [state, dispatch];
}
