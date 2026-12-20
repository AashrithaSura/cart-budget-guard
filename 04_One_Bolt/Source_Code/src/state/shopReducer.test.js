import { describe, expect, it } from 'vitest';
import {
  STORAGE_KEY,
  STORAGE_VERSION,
  createInitialState,
  loadState,
  sanitizeState,
  saveState,
  shopReducer,
} from './shopReducer.js';

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}

describe('shopReducer', () => {
  it('adds items, increments existing quantities, and caps at stock', () => {
    let state = createInitialState();
    state = shopReducer(state, { type: 'ADD_ITEM', productId: 'terra-bottle' });
    expect(state.cart).toEqual([{ productId: 'terra-bottle', quantity: 1 }]);

    state = shopReducer(state, { type: 'ADD_ITEM', productId: 'terra-bottle', quantity: 3 });
    expect(state.cart[0].quantity).toBe(4);

    state = shopReducer(state, { type: 'SET_QUANTITY', productId: 'terra-bottle', quantity: 500 });
    expect(state.cart[0].quantity).toBe(12);

    state = shopReducer(state, { type: 'SET_QUANTITY', productId: 'terra-bottle', quantity: -2 });
    expect(state.cart).toEqual([]);
  });

  it('moves items between the cart and saved for later in both directions', () => {
    let state = shopReducer(createInitialState(), {
      type: 'ADD_ITEM',
      productId: 'brew-pour-over',
    });
    state = shopReducer(state, { type: 'ADD_ITEM', productId: 'botanica-hand-cream' });

    state = shopReducer(state, { type: 'SAVE_FOR_LATER', productId: 'botanica-hand-cream' });
    expect(state.cart).toEqual([{ productId: 'brew-pour-over', quantity: 1 }]);
    expect(state.saved).toEqual(['botanica-hand-cream']);

    state = shopReducer(state, { type: 'SAVE_FOR_LATER', productId: 'botanica-hand-cream' });
    expect(state.saved).toEqual(['botanica-hand-cream']);

    state = shopReducer(state, { type: 'MOVE_TO_CART', productId: 'botanica-hand-cream' });
    expect(state.cart).toEqual([
      { productId: 'brew-pour-over', quantity: 1 },
      { productId: 'botanica-hand-cream', quantity: 1 },
    ]);
    expect(state.saved).toEqual([]);

    state = shopReducer(state, { type: 'MOVE_TO_CART', productId: 'botanica-hand-cream' });
    expect(state.cart.find((item) => item.productId === 'botanica-hand-cream').quantity).toBe(2);
    expect(state.saved).toEqual([]);

    state = shopReducer(state, { type: 'SAVE_FOR_LATER', productId: 'botanica-hand-cream' });
    state = shopReducer(state, { type: 'REMOVE_SAVED', productId: 'botanica-hand-cream' });
    expect(state.saved).toEqual([]);
  });

  it('moves a saved product into the cart when added from the shop', () => {
    let state = { ...createInitialState(), saved: ['halo-desk-lamp'] };
    state = shopReducer(state, { type: 'ADD_ITEM', productId: 'halo-desk-lamp' });
    expect(state.cart).toEqual([{ productId: 'halo-desk-lamp', quantity: 1 }]);
    expect(state.saved).toEqual([]);
  });

  it('only stores valid budgets and known coupons', () => {
    let state = createInitialState();
    state = shopReducer(state, { type: 'SET_BUDGET', amount: 50 });
    expect(state.budget).toBeNull();
    state = shopReducer(state, { type: 'SET_BUDGET', amount: 1000 });
    expect(state.budget).toBe(1000);
    state = shopReducer(state, { type: 'SET_BUDGET', amount: 1000.5 });
    expect(state.budget).toBe(1000);
    state = shopReducer(state, { type: 'REMOVE_BUDGET' });
    expect(state.budget).toBeNull();

    state = shopReducer(state, { type: 'SET_COUPON', code: 'NOPE' });
    expect(state.coupon).toBeNull();
    state = shopReducer(state, { type: 'SET_COUPON', code: 'KORA10' });
    expect(state.coupon).toBe('KORA10');
    state = shopReducer(state, { type: 'SET_COUPON', code: null });
    expect(state.coupon).toBeNull();
  });

  it('returns the same state for unknown actions and products', () => {
    const state = createInitialState();
    expect(shopReducer(state, { type: 'UNKNOWN' })).toBe(state);
    expect(shopReducer(state, { type: 'ADD_ITEM', productId: 'missing' })).toBe(state);
  });
});

describe('sanitizeState', () => {
  it('drops corrupt entries, caps quantities, dedupes, and validates budget and coupon', () => {
    const sanitized = sanitizeState({
      cart: [
        { productId: 'terra-bottle', quantity: 99 },
        { productId: 'terra-bottle', quantity: 2 },
        { productId: 'nope', quantity: 2 },
        { productId: 'halo-desk-lamp', quantity: 0 },
        { productId: 'cloud-linen-throw', quantity: '2' },
        null,
      ],
      saved: ['aurelia-headphones', 'terra-bottle', 'aurelia-headphones', 'missing', 42],
      budget: 2000,
      coupon: 'KORA10',
    });

    expect(sanitized).toEqual({
      cart: [
        { productId: 'terra-bottle', quantity: 12 },
        { productId: 'cloud-linen-throw', quantity: 2 },
      ],
      saved: ['aurelia-headphones'],
      budget: 2000,
      coupon: 'KORA10',
    });
  });

  it('falls back to safe defaults for non-objects and invalid fields', () => {
    expect(sanitizeState(null)).toEqual(createInitialState());
    expect(sanitizeState('oops')).toEqual(createInitialState());
    expect(sanitizeState({ cart: 'bad', saved: 'bad', budget: 12, coupon: 'X' })).toEqual(
      createInitialState(),
    );
  });
});

describe('persistence helpers', () => {
  it('round-trips state with a versioned envelope', () => {
    const storage = memoryStorage();
    const state = {
      cart: [{ productId: 'brew-pour-over', quantity: 2 }],
      saved: ['botanica-hand-cream'],
      budget: 1500,
      coupon: 'KORA10',
    };
    saveState(state, storage);
    const envelope = JSON.parse(storage.getItem(STORAGE_KEY));
    expect(envelope).toEqual({ version: STORAGE_VERSION, state });
    expect(loadState(storage)).toEqual(state);
  });

  it('recovers from missing, malformed, or corrupted storage', () => {
    expect(loadState(memoryStorage())).toEqual(createInitialState());
    expect(loadState(memoryStorage({ [STORAGE_KEY]: '{not json' }))).toEqual(createInitialState());
    expect(
      loadState(
        memoryStorage({
          [STORAGE_KEY]: JSON.stringify({ version: 1, state: { cart: [{ productId: 'missing', quantity: 2 }], budget: '1000' } }),
        }),
      ),
    ).toEqual(createInitialState());
  });

  it('accepts legacy unwrapped state and survives a throwing storage', () => {
    const legacy = JSON.stringify({
      ...createInitialState(),
      cart: [{ productId: 'halo-desk-lamp', quantity: 1 }],
    });
    expect(loadState(memoryStorage({ [STORAGE_KEY]: legacy })).cart).toHaveLength(1);

    const broken = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(loadState(broken)).toEqual(createInitialState());
    expect(() => saveState(createInitialState(), broken)).not.toThrow();
  });
});
