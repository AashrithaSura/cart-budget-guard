import { describe, expect, it } from 'vitest';
import {
  BUDGET_LIMITS,
  BUDGET_STATES,
  calculateCart,
  evaluateBudget,
  formatINR,
  formatPercent,
  getBudgetCopy,
  getDiscountPercent,
  isValidBudget,
  parseBudgetInput,
} from './budget.js';
import { PRODUCTS_BY_ID } from '../data/products.js';

const syntheticCatalog = {
  small: { price: 100, mrp: 120, stock: 10 },
  justUnderFree: { price: 498, mrp: 600, stock: 5 },
  freeBoundary: { price: 499, mrp: 600, stock: 5 },
  couponDropsBelowFree: { price: 520, mrp: 650, stock: 5 },
  big: { price: 2999, mrp: 3999, stock: 3 },
  limited: { price: 250, mrp: 300, stock: 2 },
};

describe('formatINR and formatPercent', () => {
  it('formats rupees with Indian digit grouping', () => {
    expect(formatINR(0)).toBe('₹0');
    expect(formatINR(240)).toBe('₹240');
    expect(formatINR(1000)).toBe('₹1,000');
    expect(formatINR(100000)).toBe('₹1,00,000');
    expect(formatINR(1000000)).toBe('₹10,00,000');
  });

  it('formats percentages as whole numbers or one decimal place', () => {
    expect(formatPercent(80)).toBe('80');
    expect(formatPercent(79.98)).toBe('80');
    expect(formatPercent(79.94)).toBe('79.9');
    expect(formatPercent(124)).toBe('124');
    expect(formatPercent(Number.NaN)).toBe('0');
  });
});

describe('parseBudgetInput', () => {
  it.each([
    ['1000', 1000],
    ['1,000', 1000],
    ['1,00,000', 100000],
    ['₹1,000', 1000],
    ['₹ 2,500', 2500],
    [' 5000 ', 5000],
    ['100', 100],
    ['1000000', 1000000],
    [2000, 2000],
  ])('accepts %j as %i', (raw, expected) => {
    expect(parseBudgetInput(raw)).toEqual({ ok: true, value: expected });
  });

  it.each([
    ['', 'Enter a budget amount.'],
    ['   ', 'Enter a budget amount.'],
    [null, 'Enter a budget amount.'],
    [undefined, 'Enter a budget amount.'],
    ['abc', 'Enter a whole rupee amount, like 1,000.'],
    ['1000.50', 'Enter a whole rupee amount, like 1,000.'],
    ['-500', 'Enter a whole rupee amount, like 1,000.'],
    ['1 000', 'Enter a whole rupee amount, like 1,000.'],
    ['1e3', 'Enter a whole rupee amount, like 1,000.'],
    ['₹', 'Enter a whole rupee amount, like 1,000.'],
    ['99', 'Set a budget of at least ₹100.'],
    ['0', 'Set a budget of at least ₹100.'],
    ['1000001', 'Keep your budget at ₹10,00,000 or less.'],
    ['999999999999999999999999', 'Enter a whole rupee amount, like 1,000.'],
  ])('rejects %j with a helpful message', (raw, error) => {
    expect(parseBudgetInput(raw)).toEqual({ ok: false, error });
  });

  it('validates numeric budgets by range and integer type', () => {
    expect(isValidBudget(BUDGET_LIMITS.min)).toBe(true);
    expect(isValidBudget(BUDGET_LIMITS.max)).toBe(true);
    expect(isValidBudget(99)).toBe(false);
    expect(isValidBudget(1000001)).toBe(false);
    expect(isValidBudget(1000.5)).toBe(false);
    expect(isValidBudget('1000')).toBe(false);
    expect(isValidBudget(null)).toBe(false);
  });
});

describe('evaluateBudget state rules (budget = ₹1,000)', () => {
  it.each([
    { total: 0, state: 'normal', percentLabel: '0', remaining: 1000, excess: 0 },
    { total: 400, state: 'normal', percentLabel: '40', remaining: 600, excess: 0 },
    { total: 750, state: 'normal', percentLabel: '75', remaining: 250, excess: 0 },
    { total: 799, state: 'normal', percentLabel: '79.9', remaining: 201, excess: 0 },
    { total: 800, state: 'approaching', percentLabel: '80', remaining: 200, excess: 0 },
    { total: 950, state: 'approaching', percentLabel: '95', remaining: 50, excess: 0 },
    { total: 999, state: 'approaching', percentLabel: '99.9', remaining: 1, excess: 0 },
    { total: 1000, state: 'reached', percentLabel: '100', remaining: 0, excess: 0 },
    { total: 1001, state: 'exceeded', percentLabel: '100.1', remaining: 0, excess: 1 },
    { total: 1100, state: 'exceeded', percentLabel: '110', remaining: 0, excess: 100 },
    { total: 1240, state: 'exceeded', percentLabel: '124', remaining: 0, excess: 240 },
  ])('classifies ₹$total as $state', ({ total, state, percentLabel, remaining, excess }) => {
    const result = evaluateBudget(total, 1000);
    expect(result).toMatchObject({
      state,
      stateLabel: expect.any(String),
      budget: 1000,
      total,
      percentLabel,
      remaining,
      excess,
    });
  });

  it('marks unset budgets without inventing a ratio', () => {
    for (const invalid of [null, undefined, 0, -1, 99, 1000.5, '1000', Number.NaN]) {
      expect(evaluateBudget(800, invalid)).toMatchObject({
        state: BUDGET_STATES.UNSET,
        budget: null,
        percentUsed: null,
        percentLabel: null,
        remaining: null,
        excess: 0,
        progress: 0,
      });
    }
  });

  it('uses integer edge comparisons so non-divisible budgets cannot round into the wrong state', () => {
    // 799 / 999 = 79.98% -> still below the 80% threshold despite rounding to 80.
    expect(evaluateBudget(799, 999)).toMatchObject({ state: 'normal', percentLabel: '80' });
    expect(evaluateBudget(800, 999).state).toBe('approaching');

    expect(evaluateBudget(79, 100).state).toBe('normal');
    expect(evaluateBudget(80, 100).state).toBe('approaching');
    expect(evaluateBudget(100, 100).state).toBe('reached');
    expect(evaluateBudget(101, 100).state).toBe('exceeded');
  });

  it('clamps progress to 100 while keeping the real percentage used', () => {
    const result = evaluateBudget(1240, 1000);
    expect(result.percentUsed).toBe(124);
    expect(result.progress).toBe(100);
    expect(result.ratio).toBeCloseTo(1.24);
  });

  it('returns to normal when the total drops below the 80% line', () => {
    expect(evaluateBudget(800, 1000).state).toBe('approaching');
    expect(evaluateBudget(799, 1000).state).toBe('normal');
    expect(evaluateBudget(1000, 1000).state).toBe('reached');
    expect(evaluateBudget(999, 1000).state).toBe('approaching');
  });
});

describe('getBudgetCopy', () => {
  it('produces the normal-state spending information', () => {
    const copy = getBudgetCopy(evaluateBudget(750, 1000));
    expect(copy.title).toBe("You're within your budget.");
    expect(copy.body).toBe(
      "You've used 75% of your ₹1,000 shopping budget. ₹250 remains before you reach your limit.",
    );
  });

  it('produces the empty-cart normal copy', () => {
    const copy = getBudgetCopy(evaluateBudget(0, 1000));
    expect(copy.title).toBe('Your budget is ready.');
    expect(copy.body).toContain('₹1,000 budget is saved');
  });

  it('produces the exact approaching-budget copy at 80%', () => {
    const copy = getBudgetCopy(evaluateBudget(800, 1000));
    expect(copy.title).toBe("You're approaching your budget!");
    expect(copy.body).toBe("You've used 80% of your ₹1,000 shopping budget.");
  });

  it('produces clear copy for the exactly-reached state', () => {
    const copy = getBudgetCopy(evaluateBudget(1000, 1000));
    expect(copy.title).toBe("You've reached your shopping budget!");
    expect(copy.body).toBe(
      "Your cart matches your ₹1,000 budget exactly. Checkout is still open if you're happy with your cart.",
    );
  });

  it('produces the exact exceeded-budget copy with the excess amount', () => {
    const copy = getBudgetCopy(evaluateBudget(1240, 1000));
    expect(copy.title).toBe("You've exceeded your shopping budget!");
    expect(copy.body).toBe(
      'Your cart is ₹240 over your ₹1,000 limit. Would you like to review your cart or update your budget?',
    );
  });
});

describe('calculateCart', () => {
  it('returns zeroed totals for an empty cart', () => {
    expect(calculateCart([], null, syntheticCatalog)).toMatchObject({
      lineItems: [],
      itemCount: 0,
      mrpTotal: 0,
      productSavings: 0,
      subtotal: 0,
      discount: 0,
      deliveryFee: 0,
      estimatedTotal: 0,
      gstIncluded: 0,
      couponCode: null,
    });
  });

  it('adds delivery below the ₹499 threshold and shows GST included in the price', () => {
    const cart = calculateCart([{ productId: 'terra-bottle', quantity: 1 }], null, PRODUCTS_BY_ID);
    expect(cart).toMatchObject({
      itemCount: 1,
      mrpTotal: 599,
      productSavings: 200,
      subtotal: 399,
      discount: 0,
      deliveryFee: 49,
      estimatedTotal: 448,
      gstIncluded: 61,
      couponCode: null,
      amountToFreeDelivery: 100,
    });
    expect(cart.lineItems[0]).toMatchObject({ quantity: 1, lineTotal: 399, lineMrpTotal: 599 });
  });

  it('treats ₹499 as the free-delivery boundary', () => {
    expect(calculateCart([{ productId: 'freeBoundary', quantity: 1 }], null, syntheticCatalog)).toMatchObject({
      subtotal: 499,
      deliveryFee: 0,
      estimatedTotal: 499,
    });
    expect(calculateCart([{ productId: 'justUnderFree', quantity: 1 }], null, syntheticCatalog)).toMatchObject({
      subtotal: 498,
      deliveryFee: 49,
      estimatedTotal: 547,
    });
  });

  it('applies KORA10 before checking free delivery', () => {
    const cart = calculateCart(
      [{ productId: 'couponDropsBelowFree', quantity: 1 }],
      'KORA10',
      syntheticCatalog,
    );
    expect(cart).toMatchObject({
      subtotal: 520,
      couponCode: 'KORA10',
      discount: 52,
      netMerchandise: 468,
      deliveryFee: 49,
      estimatedTotal: 517,
      gstIncluded: 71,
      amountToFreeDelivery: 31,
    });
  });

  it('caps the KORA10 discount at ₹150', () => {
    const cart = calculateCart([{ productId: 'big', quantity: 1 }], 'KORA10', syntheticCatalog);
    expect(cart).toMatchObject({
      subtotal: 2999,
      discount: 150,
      netMerchandise: 2849,
      deliveryFee: 0,
      estimatedTotal: 2849,
      gstIncluded: 435,
    });
  });

  it('ignores unknown coupons and unknown or invalid lines', () => {
    const cart = calculateCart(
      [
        { productId: 'small', quantity: 2 },
        { productId: 'missing', quantity: 3 },
        { productId: 'limited', quantity: 0 },
        null,
      ],
      'NOPE',
      syntheticCatalog,
    );
    expect(cart).toMatchObject({
      itemCount: 2,
      subtotal: 200,
      couponCode: null,
      discount: 0,
      deliveryFee: 49,
      estimatedTotal: 249,
      productSavings: 40,
    });
    expect(cart.lineItems).toHaveLength(1);
  });

  it('caps quantities at available stock', () => {
    const cart = calculateCart([{ productId: 'limited', quantity: 9 }], null, syntheticCatalog);
    expect(cart).toMatchObject({ itemCount: 2, subtotal: 500, deliveryFee: 0, estimatedTotal: 500 });
    expect(cart.lineItems[0].quantity).toBe(2);
  });

  it('prices the real ₹1,000 / ₹1,240 demo carts without delivery surprises', () => {
    const approaching = calculateCart(
      [{ productId: 'brew-pour-over', quantity: 1 }],
      null,
      PRODUCTS_BY_ID,
    );
    expect(approaching.estimatedTotal).toBe(800);
    expect(approaching.deliveryFee).toBe(0);

    const exceeded = calculateCart(
      [
        { productId: 'brew-pour-over', quantity: 1 },
        { productId: 'botanica-hand-cream', quantity: 1 },
      ],
      null,
      PRODUCTS_BY_ID,
    );
    expect(exceeded.estimatedTotal).toBe(1240);
    expect(evaluateBudget(exceeded.estimatedTotal, 1000)).toMatchObject({
      state: 'exceeded',
      excess: 240,
    });
  });

  it('keeps totals whole when quantities change', () => {
    const one = calculateCart([{ productId: 'terra-bottle', quantity: 1 }], null, PRODUCTS_BY_ID);
    const two = calculateCart([{ productId: 'terra-bottle', quantity: 2 }], null, PRODUCTS_BY_ID);
    expect(one.estimatedTotal).toBe(448);
    // Two bottles cross the free-delivery threshold.
    expect(two.estimatedTotal).toBe(798);
    expect(two.deliveryFee).toBe(0);
    expect(evaluateBudget(two.estimatedTotal, 1000).state).toBe('normal');
    expect(evaluateBudget(two.estimatedTotal, 1000).percentLabel).toBe('79.8');
  });

  it('computes display discount percentages safely', () => {
    expect(getDiscountPercent(PRODUCTS_BY_ID['halo-desk-lamp'])).toBe(33);
    expect(getDiscountPercent({ price: 500, mrp: 500 })).toBe(0);
    expect(getDiscountPercent(null)).toBe(0);
  });
});
