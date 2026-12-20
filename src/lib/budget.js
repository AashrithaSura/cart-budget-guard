import { PRODUCTS_BY_ID } from '../data/products.js';

export const BUDGET_LIMITS = Object.freeze({ min: 100, max: 1000000 });
export const DELIVERY_FEE = 49;
export const FREE_DELIVERY_THRESHOLD = 499;
export const GST_RATE = 0.18;

export const COUPONS = Object.freeze({
  KORA10: Object.freeze({
    code: 'KORA10',
    label: '10% off your items, up to ₹150',
    percent: 10,
    maxDiscount: 150,
  }),
});

export const BUDGET_STATES = Object.freeze({
  UNSET: 'unset',
  NORMAL: 'normal',
  APPROACHING: 'approaching',
  REACHED: 'reached',
  EXCEEDED: 'exceeded',
});

export const BUDGET_STATE_LABELS = Object.freeze({
  unset: 'No budget set',
  normal: 'Within budget',
  approaching: 'Approaching budget',
  reached: 'Budget reached',
  exceeded: 'Budget exceeded',
});

const inrFormatter = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

export function formatINR(amount) {
  const numeric = Number(amount);
  const value = Number.isFinite(numeric) ? Math.round(numeric) : 0;
  return `₹${inrFormatter.format(value)}`;
}

export function formatPercent(percent) {
  if (!Number.isFinite(percent)) return '0';
  const rounded = Math.round(percent * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function isValidBudget(amount) {
  return (
    typeof amount === 'number' &&
    Number.isInteger(amount) &&
    amount >= BUDGET_LIMITS.min &&
    amount <= BUDGET_LIMITS.max
  );
}

export function parseBudgetInput(raw) {
  if (raw === null || raw === undefined) {
    return { ok: false, error: 'Enter a budget amount.' };
  }

  let cleaned = String(raw).trim();
  if (!cleaned) {
    return { ok: false, error: 'Enter a budget amount.' };
  }

  cleaned = cleaned.replace(/^₹\s*/, '').replace(/,/g, '');
  if (!/^\d+$/.test(cleaned)) {
    return { ok: false, error: 'Enter a whole rupee amount, like 1,000.' };
  }

  const value = Number(cleaned);
  if (!Number.isSafeInteger(value)) {
    return { ok: false, error: 'Enter a whole rupee amount, like 1,000.' };
  }
  if (value < BUDGET_LIMITS.min) {
    return { ok: false, error: `Set a budget of at least ${formatINR(BUDGET_LIMITS.min)}.` };
  }
  if (value > BUDGET_LIMITS.max) {
    return { ok: false, error: `Keep your budget at ${formatINR(BUDGET_LIMITS.max)} or less.` };
  }

  return { ok: true, value };
}

/**
 * Classifies the estimated cart total against the budget.
 *
 * Integer comparisons avoid floating-point surprises at the 80% and 100% edges:
 *   normal      -> total < 80% of budget
 *   approaching -> 80% <= total < 100%
 *   reached     -> total === 100% of budget
 *   exceeded    -> total > 100% of budget
 */
export function evaluateBudget(total, budget) {
  const numericTotal = Number(total);
  const safeTotal = Number.isFinite(numericTotal) ? Math.max(0, Math.round(numericTotal)) : 0;

  if (!isValidBudget(budget)) {
    return {
      state: BUDGET_STATES.UNSET,
      stateLabel: BUDGET_STATE_LABELS.unset,
      budget: null,
      total: safeTotal,
      ratio: null,
      percentUsed: null,
      percentLabel: null,
      progress: 0,
      remaining: null,
      excess: 0,
    };
  }

  let state;
  if (safeTotal * 5 < budget * 4) {
    state = BUDGET_STATES.NORMAL;
  } else if (safeTotal < budget) {
    state = BUDGET_STATES.APPROACHING;
  } else if (safeTotal === budget) {
    state = BUDGET_STATES.REACHED;
  } else {
    state = BUDGET_STATES.EXCEEDED;
  }

  const rawPercent = (safeTotal / budget) * 100;
  const percentUsed = Math.round(rawPercent * 10) / 10;

  return {
    state,
    stateLabel: BUDGET_STATE_LABELS[state],
    budget,
    total: safeTotal,
    ratio: safeTotal / budget,
    percentUsed,
    percentLabel: formatPercent(rawPercent),
    progress: Math.min(100, Math.max(0, percentUsed)),
    remaining: Math.max(budget - safeTotal, 0),
    excess: Math.max(safeTotal - budget, 0),
  };
}

export function getBudgetCopy(evaluation) {
  const { state, budget, total, percentLabel, remaining, excess } = evaluation;
  const budgetText = formatINR(budget);

  switch (state) {
    case BUDGET_STATES.NORMAL:
      if (total === 0) {
        return {
          title: 'Your budget is ready.',
          body: `Nothing in your cart yet. Your ${budgetText} budget is saved for whenever you start.`,
        };
      }
      return {
        title: "You're within your budget.",
        body: `You've used ${percentLabel}% of your ${budgetText} shopping budget. ${formatINR(remaining)} remains before you reach your limit.`,
      };
    case BUDGET_STATES.APPROACHING:
      return {
        title: "You're approaching your budget!",
        body: `You've used ${percentLabel}% of your ${budgetText} shopping budget.`,
      };
    case BUDGET_STATES.REACHED:
      return {
        title: "You've reached your shopping budget!",
        body: `Your cart matches your ${budgetText} budget exactly. Checkout is still open if you're happy with your cart.`,
      };
    case BUDGET_STATES.EXCEEDED:
      return {
        title: "You've exceeded your shopping budget!",
        body: `Your cart is ${formatINR(excess)} over your ${budgetText} limit. Would you like to review your cart or update your budget?`,
      };
    default:
      return {
        title: 'Set a shopping budget',
        body: "Choose a limit and we'll let you know as your cart gets close.",
      };
  }
}

export function getDiscountPercent(product) {
  if (!product || !product.mrp || product.mrp <= product.price) return 0;
  return Math.round(((product.mrp - product.price) / product.mrp) * 100);
}

/**
 * Prices the cart. Catalog prices are GST-inclusive; GST is shown as an
 * informational component of the payable amount, never added twice.
 */
export function calculateCart(cart = [], couponCode = null, catalog = PRODUCTS_BY_ID) {
  const entries = Array.isArray(cart) ? cart : [];
  const lookup = (id) =>
    catalog instanceof Map ? catalog.get(id) : Object.prototype.hasOwnProperty.call(catalog, id) ? catalog[id] : undefined;

  let itemCount = 0;
  let subtotal = 0;
  let mrpTotal = 0;
  const lineItems = [];

  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') continue;
    const product = lookup(entry.productId);
    if (!product) continue;

    const requested = Math.trunc(Number(entry.quantity));
    if (!Number.isFinite(requested) || requested <= 0) continue;

    const stock = Number.isFinite(product.stock) ? product.stock : requested;
    const quantity = Math.min(requested, stock);
    if (quantity <= 0) continue;

    const mrp = Number.isFinite(product.mrp) ? product.mrp : product.price;
    const lineTotal = product.price * quantity;
    const lineMrpTotal = mrp * quantity;

    itemCount += quantity;
    subtotal += lineTotal;
    mrpTotal += lineMrpTotal;
    lineItems.push({
      product,
      quantity,
      lineTotal,
      lineMrpTotal,
      lineSavings: lineMrpTotal - lineTotal,
    });
  }

  const coupon = couponCode && COUPONS[couponCode] ? COUPONS[couponCode] : null;
  const discount =
    coupon && subtotal > 0
      ? Math.min(coupon.maxDiscount, Math.round((subtotal * coupon.percent) / 100))
      : 0;

  const netMerchandise = subtotal - discount;
  const deliveryFee =
    itemCount === 0 || netMerchandise >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
  const estimatedTotal = netMerchandise + deliveryFee;
  const gstIncluded =
    itemCount === 0 ? 0 : Math.round((netMerchandise * GST_RATE) / (1 + GST_RATE));

  return {
    lineItems,
    itemCount,
    mrpTotal,
    productSavings: mrpTotal - subtotal,
    subtotal,
    couponCode: coupon ? coupon.code : null,
    discount,
    netMerchandise,
    deliveryFee,
    amountToFreeDelivery:
      itemCount === 0 ? 0 : Math.max(0, FREE_DELIVERY_THRESHOLD - netMerchandise),
    estimatedTotal,
    gstIncluded,
  };
}
