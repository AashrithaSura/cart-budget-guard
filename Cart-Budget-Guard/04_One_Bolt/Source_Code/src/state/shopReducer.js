import { COUPONS, isValidBudget } from '../lib/budget.js';
import { PRODUCTS_BY_ID } from '../data/products.js';

export const STORAGE_KEY = 'aangan-budget-guard-v1';
export const STORAGE_VERSION = 1;

export function createInitialState() {
  return {
    cart: [],
    saved: [],
    budget: null,
    coupon: null,
  };
}

function getStock(product) {
  return Number.isFinite(product.stock) ? product.stock : Infinity;
}

function clampQuantity(quantity, stock) {
  const numeric = Number(quantity);
  const base = Number.isFinite(numeric) ? Math.trunc(numeric) : 1;
  return Math.min(Math.max(base, 1), stock);
}

function addItem(state, productId, quantity = 1) {
  const product = PRODUCTS_BY_ID[productId];
  if (!product) return state;

  const stock = getStock(product);
  const addQuantity = clampQuantity(quantity, stock);
  const saved = state.saved.includes(productId)
    ? state.saved.filter((id) => id !== productId)
    : state.saved;

  const existing = state.cart.find((entry) => entry.productId === productId);
  if (existing) {
    const nextQuantity = Math.min(stock, existing.quantity + addQuantity);
    if (nextQuantity === existing.quantity && saved === state.saved) return state;
    return {
      ...state,
      cart: state.cart.map((entry) =>
        entry.productId === productId ? { ...entry, quantity: nextQuantity } : entry,
      ),
      saved,
    };
  }

  return {
    ...state,
    cart: [...state.cart, { productId, quantity: addQuantity }],
    saved,
  };
}

export function shopReducer(state, action) {
  switch (action?.type) {
    case 'ADD_ITEM':
      return addItem(state, action.productId, action.quantity ?? 1);

    case 'SET_QUANTITY': {
      const product = PRODUCTS_BY_ID[action.productId];
      if (!product) return state;

      const requested = Math.trunc(Number(action.quantity));
      if (!Number.isFinite(requested)) return state;
      if (requested <= 0) {
        return shopReducer(state, { type: 'REMOVE_ITEM', productId: action.productId });
      }

      const quantity = clampQuantity(requested, getStock(product));
      const exists = state.cart.some((entry) => entry.productId === action.productId);
      if (!exists) return addItem(state, action.productId, quantity);
      if (state.cart.find((entry) => entry.productId === action.productId).quantity === quantity) {
        return state;
      }
      return {
        ...state,
        cart: state.cart.map((entry) =>
          entry.productId === action.productId ? { ...entry, quantity } : entry,
        ),
      };
    }

    case 'REMOVE_ITEM': {
      if (!state.cart.some((entry) => entry.productId === action.productId)) return state;
      return { ...state, cart: state.cart.filter((entry) => entry.productId !== action.productId) };
    }

    case 'SAVE_FOR_LATER': {
      if (!state.cart.some((entry) => entry.productId === action.productId)) return state;
      return {
        ...state,
        cart: state.cart.filter((entry) => entry.productId !== action.productId),
        saved: state.saved.includes(action.productId)
          ? state.saved
          : [...state.saved, action.productId],
      };
    }

    case 'MOVE_TO_CART': {
      if (!PRODUCTS_BY_ID[action.productId]) return state;
      const added = addItem(state, action.productId, 1);
      return {
        ...added,
        saved: added.saved.filter((id) => id !== action.productId),
      };
    }

    case 'REMOVE_SAVED': {
      if (!state.saved.includes(action.productId)) return state;
      return { ...state, saved: state.saved.filter((id) => id !== action.productId) };
    }

    case 'SET_BUDGET': {
      if (!isValidBudget(action.amount)) return state;
      if (state.budget === action.amount) return state;
      return { ...state, budget: action.amount };
    }

    case 'REMOVE_BUDGET': {
      if (state.budget === null) return state;
      return { ...state, budget: null };
    }

    case 'SET_COUPON': {
      let nextCoupon = null;
      if (action.code !== null && action.code !== undefined) {
        if (!COUPONS[action.code]) return state;
        nextCoupon = action.code;
      }
      if (state.coupon === nextCoupon) return state;
      return { ...state, coupon: nextCoupon };
    }

    default:
      return state;
  }
}

export function sanitizeState(raw) {
  const base = createInitialState();
  if (!raw || typeof raw !== 'object') return base;

  const cart = [];
  const inCart = new Set();
  if (Array.isArray(raw.cart)) {
    for (const entry of raw.cart) {
      if (!entry || typeof entry !== 'object') continue;
      const product = PRODUCTS_BY_ID[entry.productId];
      if (!product || inCart.has(entry.productId)) continue;
      const numeric = Number(entry.quantity);
      if (!Number.isFinite(numeric) || numeric <= 0) continue;
      cart.push({
        productId: entry.productId,
        quantity: clampQuantity(numeric, getStock(product)),
      });
      inCart.add(entry.productId);
    }
  }

  const saved = [];
  const inSaved = new Set();
  if (Array.isArray(raw.saved)) {
    for (const id of raw.saved) {
      if (typeof id !== 'string' || !PRODUCTS_BY_ID[id]) continue;
      if (inCart.has(id) || inSaved.has(id)) continue;
      saved.push(id);
      inSaved.add(id);
    }
  }

  const budget = isValidBudget(raw.budget) ? raw.budget : null;
  const coupon =
    typeof raw.coupon === 'string' && COUPONS[raw.coupon] ? raw.coupon : null;

  return { cart, saved, budget, coupon };
}

function resolveStorage(storage) {
  if (storage !== undefined) return storage;
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function serializeState(state) {
  return JSON.stringify({ version: STORAGE_VERSION, state });
}

export function loadState(storage) {
  const target = resolveStorage(storage);
  if (!target) return createInitialState();
  try {
    const raw = target.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    return sanitizeState(parsed && typeof parsed === 'object' && 'state' in parsed ? parsed.state : parsed);
  } catch {
    return createInitialState();
  }
}

export function saveState(state, storage) {
  const target = resolveStorage(storage);
  if (!target) return;
  try {
    target.setItem(STORAGE_KEY, serializeState(state));
  } catch {
    // Storage may be unavailable or full; the in-memory cart still works.
  }
}
