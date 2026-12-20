import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App.jsx';
import {
  STORAGE_KEY,
  STORAGE_VERSION,
  createInitialState,
} from './state/shopReducer.js';

function seedState(overrides = {}) {
  const state = { ...createInitialState(), ...overrides };
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ version: STORAGE_VERSION, state }),
  );
  return state;
}

function readStoredState() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY)).state;
}

function renderApp({ route = 'cart', state } = {}) {
  window.history.replaceState(null, '', route === 'cart' ? '/#/cart' : '/#/shop');
  if (state) seedState(state);
  return render(<App />);
}

const getBudgetCard = () => screen.getByRole('region', { name: 'My Shopping Budget' });
const getSummary = () => screen.getByRole('complementary', { name: 'Order summary' });
const getAlert = (title) => screen.getByRole('heading', { name: title }).closest('section');
const getMetric = (scope, label) => within(scope).getByText(label).closest('div');

const approachingCart = [{ productId: 'brew-pour-over', quantity: 1 }]; // ₹800
const reachedCart = [{ productId: 'halo-desk-lamp', quantity: 1 }]; // ₹1,000
const exceededCart = [
  { productId: 'brew-pour-over', quantity: 1 }, // ₹800
  { productId: 'botanica-hand-cream', quantity: 1 }, // ₹440 -> total ₹1,240
];

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
});

describe('Cart Budget Guard — budget management', () => {
  it('1. sets a new budget from the cart and persists it', async () => {
    const user = userEvent.setup();
    renderApp({ route: 'cart' });

    const card = getBudgetCard();
    expect(within(card).getByText('No budget set yet.')).toBeInTheDocument();
    expect(within(card).queryByRole('progressbar')).not.toBeInTheDocument();

    await user.click(within(card).getByRole('button', { name: 'Set a budget' }));

    const dialog = screen.getByRole('dialog', { name: 'Set a shopping budget' });
    const input = within(dialog).getByLabelText('Shopping budget');
    expect(input).toHaveValue('');

    await user.type(input, '1000');
    await user.click(within(dialog).getByRole('button', { name: 'Save budget' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const updatedCard = getBudgetCard();
    expect(within(updatedCard).getByTestId('budget-amount')).toHaveTextContent('₹1,000');
    expect(within(updatedCard).getByText('Within budget')).toBeInTheDocument();
    expect(within(updatedCard).getByRole('progressbar', { name: 'Budget used' })).toHaveAttribute(
      'aria-valuenow',
      '0',
    );
    expect(getMetric(updatedCard, 'Remaining')).toHaveTextContent('₹1,000');

    await waitFor(() => expect(readStoredState().budget).toBe(1000));
  });

  it('2. edits an existing budget and recalculates the alert immediately', async () => {
    const user = userEvent.setup();
    renderApp({
      route: 'cart',
      state: { cart: exceededCart, budget: 1000 },
    });

    expect(
      screen.getByRole('heading', { name: "You've exceeded your shopping budget!" }),
    ).toBeInTheDocument();

    await user.click(within(getBudgetCard()).getByRole('button', { name: 'Edit budget' }));

    const dialog = screen.getByRole('dialog', { name: 'Edit your budget' });
    const input = within(dialog).getByLabelText('Shopping budget');
    expect(input).toHaveValue('1000');

    await user.clear(input);
    await user.type(input, '2,000');
    await user.click(within(dialog).getByRole('button', { name: 'Save budget' }));

    const card = getBudgetCard();
    expect(within(card).getByTestId('budget-amount')).toHaveTextContent('₹2,000');
    expect(within(card).getByText('Within budget')).toBeInTheDocument();
    expect(within(card).getByRole('progressbar', { name: 'Budget used' })).toHaveAttribute(
      'aria-valuenow',
      '62',
    );
    expect(
      screen.queryByRole('heading', { name: "You've exceeded your shopping budget!" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("You're within your budget.")).toBeInTheDocument();

    await waitFor(() => expect(readStoredState().budget).toBe(2000));
  });

  it('validates budget input, offers presets, and only saves a valid amount', async () => {
    const user = userEvent.setup();
    renderApp({ route: 'cart' });

    await user.click(within(getBudgetCard()).getByRole('button', { name: 'Set a budget' }));
    const dialog = screen.getByRole('dialog', { name: 'Set a shopping budget' });
    const input = within(dialog).getByLabelText('Shopping budget');
    const save = () => user.click(within(dialog).getByRole('button', { name: 'Save budget' }));

    await save();
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Enter a budget amount.');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveFocus();

    await user.type(input, 'abc');
    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument();
    await save();
    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      'Enter a whole rupee amount, like 1,000.',
    );

    await user.clear(input);
    await user.type(input, '50');
    await save();
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Set a budget of at least ₹100.');

    await user.clear(input);
    await user.type(input, '2000000');
    await save();
    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      'Keep your budget at ₹10,00,000 or less.',
    );

    // The dialog stays open through every invalid submission.
    expect(screen.getByRole('dialog', { name: 'Set a shopping budget' })).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: '₹1,000' }));
    expect(input).toHaveValue('1000');
    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument();

    await save();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(within(getBudgetCard()).getByTestId('budget-amount')).toHaveTextContent('₹1,000');
    await waitFor(() => expect(readStoredState().budget).toBe(1000));
  });

  it('removes a budget without touching the budget automatically', async () => {
    const user = userEvent.setup();
    renderApp({
      route: 'cart',
      state: { cart: exceededCart, budget: 1000 },
    });

    await user.click(within(getBudgetCard()).getByRole('button', { name: 'Edit budget' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit your budget' });
    await user.click(within(dialog).getByRole('button', { name: 'Remove budget' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(within(getBudgetCard()).getByText('No budget set yet.')).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: "You've exceeded your shopping budget!" }),
    ).not.toBeInTheDocument();

    await waitFor(() => {
      const stored = readStoredState();
      expect(stored.budget).toBeNull();
      expect(stored.cart).toEqual(exceededCart);
    });
  });
});

describe('Cart Budget Guard — totals and spending states', () => {
  it('3. calculates cart totals correctly, including delivery, coupon and GST notes', async () => {
    const user = userEvent.setup();
    renderApp({
      route: 'cart',
      state: { cart: [{ productId: 'terra-bottle', quantity: 1 }], budget: 550 },
    });

    const summary = getSummary();
    expect(within(summary).getByTestId('estimated-total')).toHaveTextContent('₹448');
    expect(within(summary).getByText('₹599')).toBeInTheDocument(); // item total (MRP)
    expect(within(summary).getByText('−₹200')).toBeInTheDocument(); // product savings
    expect(within(summary).getByText('₹399')).toBeInTheDocument(); // subtotal
    expect(within(summary).getByText('₹49')).toBeInTheDocument(); // delivery under ₹499
    expect(within(summary).getByText('Includes GST (18%): ₹61')).toBeInTheDocument();
    expect(within(summary).getByText(/Estimate only/)).toBeInTheDocument();

    // ₹448 of ₹550 is 81.5% -> approaching. Applying KORA10 lowers it to ₹408 (74.2%) -> normal.
    expect(
      screen.getByRole('heading', { name: "You're approaching your budget!" }),
    ).toBeInTheDocument();

    await user.click(within(summary).getByRole('button', { name: 'Apply' }));

    expect(within(summary).getByTestId('estimated-total')).toHaveTextContent('₹408');
    expect(within(summary).getByText('Coupon (KORA10)')).toBeInTheDocument();
    expect(within(summary).getByText('−₹40')).toBeInTheDocument();
    expect(within(summary).getByText('Includes GST (18%): ₹55')).toBeInTheDocument();
    expect(within(summary).getByRole('button', { name: 'Remove' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(
      screen.queryByRole('heading', { name: "You're approaching your budget!" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("You're within your budget.")).toBeInTheDocument();
    expect(within(getBudgetCard()).getByRole('progressbar', { name: 'Budget used' })).toHaveAttribute(
      'aria-valuenow',
      '74.2',
    );

    await waitFor(() => expect(readStoredState().coupon).toBe('KORA10'));

    await user.click(within(summary).getByRole('button', { name: 'Remove' }));
    expect(within(summary).getByTestId('estimated-total')).toHaveTextContent('₹448');
    expect(
      screen.getByRole('heading', { name: "You're approaching your budget!" }),
    ).toBeInTheDocument();
  });

  it('4. triggers the 80% approaching-budget warning with every required metric and action', async () => {
    const user = userEvent.setup();
    renderApp({
      route: 'cart',
      state: { cart: approachingCart, budget: 1000 },
    });

    expect(within(getSummary()).getByTestId('estimated-total')).toHaveTextContent('₹800');

    const alert = getAlert("You're approaching your budget!");
    expect(alert).toHaveAttribute('data-state', 'approaching');
    expect(
      within(alert).getByText("You've used 80% of your ₹1,000 shopping budget."),
    ).toBeInTheDocument();
    expect(getMetric(alert, 'Set budget')).toHaveTextContent('₹1,000');
    expect(getMetric(alert, 'Cart total')).toHaveTextContent('₹800');
    expect(getMetric(alert, 'Remaining')).toHaveTextContent('₹200');
    expect(getMetric(alert, 'Budget used')).toHaveTextContent('80%');

    const card = getBudgetCard();
    expect(within(card).getByTestId('budget-amount')).toHaveTextContent('₹1,000');
    expect(within(card).getByText('Approaching budget')).toBeInTheDocument();
    expect(within(card).getByRole('progressbar', { name: 'Budget used' })).toHaveAttribute(
      'aria-valuenow',
      '80',
    );
    expect(getMetric(card, 'Cart total')).toHaveTextContent('₹800');
    expect(getMetric(card, 'Remaining')).toHaveTextContent('₹200');

    const reviewButton = within(alert).getByRole('button', { name: 'Review Cart' });
    const updateButton = within(alert).getByRole('button', { name: 'Update Budget' });
    expect(updateButton).toBeInTheDocument();

    await user.click(reviewButton);
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'In your cart' })).toHaveFocus();
  });

  it('5. triggers the 100% budget-reached state at exactly the limit', () => {
    renderApp({
      route: 'cart',
      state: { cart: reachedCart, budget: 1000 },
    });

    const title = "You've reached your shopping budget!";
    const alert = getAlert(title);
    expect(alert).toHaveAttribute('data-state', 'reached');
    expect(within(alert).getByText(/matches your ₹1,000 budget exactly/)).toBeInTheDocument();
    expect(getMetric(alert, 'Set budget')).toHaveTextContent('₹1,000');
    expect(getMetric(alert, 'Cart total')).toHaveTextContent('₹1,000');
    expect(getMetric(alert, 'Remaining')).toHaveTextContent('₹0');
    expect(getMetric(alert, 'Budget used')).toHaveTextContent('100%');

    const card = getBudgetCard();
    expect(within(card).getByText('Budget reached')).toBeInTheDocument();
    expect(within(card).getByRole('progressbar', { name: 'Budget used' })).toHaveAttribute(
      'aria-valuenow',
      '100',
    );
    expect(within(getSummary()).getByTestId('estimated-total')).toHaveTextContent('₹1,000');
    expect(screen.getByRole('button', { name: 'Proceed to Checkout' })).toBeEnabled();
  });

  it('6. triggers the exceeded-budget warning with the exact excess amount', () => {
    renderApp({
      route: 'cart',
      state: { cart: exceededCart, budget: 1000 },
    });

    const title = "You've exceeded your shopping budget!";
    const alert = getAlert(title);
    expect(alert).toHaveAttribute('data-state', 'exceeded');
    expect(within(alert).getByText(/Your cart is ₹240 over your ₹1,000 limit/)).toBeInTheDocument();
    expect(getMetric(alert, 'Set budget')).toHaveTextContent('₹1,000');
    expect(getMetric(alert, 'Cart total')).toHaveTextContent('₹1,240');
    expect(getMetric(alert, 'Over budget')).toHaveTextContent('₹240');
    expect(getMetric(alert, 'Over budget').querySelector('dd')).toHaveAttribute(
      'data-emphasis',
      'danger',
    );
    expect(getMetric(alert, 'Budget used')).toHaveTextContent('124%');
    expect(within(alert).getByRole('button', { name: 'Review Cart' })).toBeInTheDocument();
    expect(within(alert).getByRole('button', { name: 'Update Budget' })).toBeInTheDocument();

    const card = getBudgetCard();
    expect(within(card).getByText('Budget exceeded')).toBeInTheDocument();
    expect(within(card).getByRole('progressbar', { name: 'Budget used' })).toHaveAttribute(
      'aria-valuenow',
      '100',
    );
    expect(within(card).getByRole('progressbar', { name: 'Budget used' })).toHaveAttribute(
      'aria-valuetext',
      '124% of budget used',
    );
    expect(getMetric(card, 'Over budget')).toHaveTextContent('₹240');
    expect(within(getSummary()).getByTestId('estimated-total')).toHaveTextContent('₹1,240');
  });

  it('shows normal spending information below the 80% line', () => {
    renderApp({
      route: 'cart',
      state: {
        cart: [{ productId: 'terra-bottle', quantity: 2 }], // ₹798 = 79.8% of ₹1,000
        budget: 1000,
      },
    });

    expect(
      screen.queryByRole('heading', { name: "You're approaching your budget!" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("You're within your budget.")).toBeInTheDocument();
    expect(
      screen.getByText(
        "You've used 79.8% of your ₹1,000 shopping budget. ₹202 remains before you reach your limit.",
      ),
    ).toBeInTheDocument();
    expect(within(getBudgetCard()).getByText('Within budget')).toBeInTheDocument();
    expect(
      within(getBudgetCard()).getByRole('progressbar', { name: 'Budget used' }),
    ).toHaveAttribute('aria-valuenow', '79.8');
  });
});

describe('Cart Budget Guard — live cart changes', () => {
  it('7. recalculates after removing a product', async () => {
    const user = userEvent.setup();
    renderApp({
      route: 'cart',
      state: { cart: exceededCart, budget: 1000 },
    });

    expect(
      screen.getByRole('heading', { name: "You've exceeded your shopping budget!" }),
    ).toBeInTheDocument();
    expect(within(getSummary()).getByTestId('estimated-total')).toHaveTextContent('₹1,240');

    await user.click(
      screen.getByRole('button', { name: 'Remove Botanica Hand Cream Trio from cart' }),
    );

    expect(within(getSummary()).getByTestId('estimated-total')).toHaveTextContent('₹800');
    expect(
      screen.getByRole('heading', { name: "You're approaching your budget!" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: "You've exceeded your shopping budget!" }),
    ).not.toBeInTheDocument();
    expect(getMetric(getAlert("You're approaching your budget!"), 'Remaining')).toHaveTextContent(
      '₹200',
    );
    expect(screen.getByLabelText('Quantity for Brew Pour-Over Set')).toBeInTheDocument();

    await waitFor(() => {
      expect(readStoredState().cart).toEqual([{ productId: 'brew-pour-over', quantity: 1 }]);
    });
  });

  it('8. recalculates after changing quantity in both directions', async () => {
    const user = userEvent.setup();
    renderApp({
      route: 'cart',
      state: { cart: approachingCart, budget: 1000 },
    });

    expect(
      screen.getByRole('heading', { name: "You're approaching your budget!" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Increase quantity of Brew Pour-Over Set' }));

    expect(screen.getByLabelText('Quantity of Brew Pour-Over Set')).toHaveTextContent('2');
    expect(within(getSummary()).getByTestId('estimated-total')).toHaveTextContent('₹1,600');
    const overAlert = getAlert("You've exceeded your shopping budget!");
    expect(getMetric(overAlert, 'Cart total')).toHaveTextContent('₹1,600');
    expect(getMetric(overAlert, 'Over budget')).toHaveTextContent('₹600');
    expect(getMetric(overAlert, 'Budget used')).toHaveTextContent('160%');

    await user.click(screen.getByRole('button', { name: 'Decrease quantity of Brew Pour-Over Set' }));

    expect(screen.getByLabelText('Quantity of Brew Pour-Over Set')).toHaveTextContent('1');
    expect(within(getSummary()).getByTestId('estimated-total')).toHaveTextContent('₹800');
    expect(
      screen.getByRole('heading', { name: "You're approaching your budget!" }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Decrease quantity of Brew Pour-Over Set' })).toBeDisabled();

    await waitFor(() => {
      expect(readStoredState().cart).toEqual([{ productId: 'brew-pour-over', quantity: 1 }]);
    });
  });

  it('moves items to Saved for later and back without counting saved items in the total', async () => {
    const user = userEvent.setup();
    renderApp({
      route: 'cart',
      state: { cart: exceededCart, budget: 1000 },
    });

    await user.click(
      screen.getByRole('button', { name: 'Save Botanica Hand Cream Trio for later' }),
    );

    expect(screen.getByRole('heading', { name: 'Saved for later' })).toBeInTheDocument();
    expect(within(getSummary()).getByTestId('estimated-total')).toHaveTextContent('₹800');
    expect(
      screen.getByRole('heading', { name: "You're approaching your budget!" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('These items stay out of your cart total until you move them back.'),
    ).toBeInTheDocument();

    await waitFor(() => {
      const stored = readStoredState();
      expect(stored.cart).toEqual([{ productId: 'brew-pour-over', quantity: 1 }]);
      expect(stored.saved).toEqual(['botanica-hand-cream']);
    });

    await user.click(screen.getByRole('button', { name: 'Move Botanica Hand Cream Trio to cart' }));

    expect(screen.queryByRole('heading', { name: 'Saved for later' })).not.toBeInTheDocument();
    expect(within(getSummary()).getByTestId('estimated-total')).toHaveTextContent('₹1,240');
    expect(
      screen.getByRole('heading', { name: "You've exceeded your shopping budget!" }),
    ).toBeInTheDocument();

    await waitFor(() => {
      const stored = readStoredState();
      expect(stored.saved).toEqual([]);
      expect(stored.cart).toEqual(exceededCart);
    });
  });
});

describe('Cart Budget Guard — persistence, checkout and edge cases', () => {
  it('9. persists budget and cart after refreshing the app', async () => {
    const user = userEvent.setup();
    const { unmount } = renderApp({ route: 'cart' });

    // Set a budget through the UI.
    await user.click(within(getBudgetCard()).getByRole('button', { name: 'Set a budget' }));
    let dialog = screen.getByRole('dialog', { name: 'Set a shopping budget' });
    await user.type(within(dialog).getByLabelText('Shopping budget'), '2000');
    await user.click(within(dialog).getByRole('button', { name: 'Save budget' }));

    // Add a product from the shop.
    await user.click(screen.getByRole('button', { name: 'Shop' }));
    expect(screen.getByRole('heading', { level: 1, name: /Spend on what you love/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add Brew Pour-Over Set to cart' }));
    expect(screen.getByLabelText('Quantity of Brew Pour-Over Set')).toHaveTextContent('1');
    expect(screen.getByRole('button', { name: 'Cart, 1 item' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cart, 1 item' }));
    expect(screen.getByRole('heading', { name: 'Your cart' })).toBeInTheDocument();
    expect(within(getBudgetCard()).getByTestId('budget-amount')).toHaveTextContent('₹2,000');
    expect(screen.getByRole('heading', { name: 'Brew Pour-Over Set' })).toBeInTheDocument();
    expect(within(getSummary()).getByTestId('estimated-total')).toHaveTextContent('₹800');

    // Simulate a page refresh: unmount, then mount a brand-new App against the same LocalStorage.
    unmount();
    expect(window.location.hash).toBe('#/cart');
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Your cart' })).toBeInTheDocument();
    expect(within(getBudgetCard()).getByTestId('budget-amount')).toHaveTextContent('₹2,000');
    expect(within(getBudgetCard()).getByText('Within budget')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Brew Pour-Over Set' })).toBeInTheDocument();
    expect(screen.getByLabelText('Quantity of Brew Pour-Over Set')).toHaveTextContent('1');
    expect(within(getSummary()).getByTestId('estimated-total')).toHaveTextContent('₹800');
    expect(within(getBudgetCard()).getByRole('progressbar', { name: 'Budget used' })).toHaveAttribute(
      'aria-valuenow',
      '40',
    );
  });

  it('10. allows checkout even when the budget is exceeded, without changing the budget', async () => {
    const user = userEvent.setup();
    renderApp({
      route: 'cart',
      state: { cart: exceededCart, budget: 1000 },
    });

    const checkoutButton = screen.getByRole('button', { name: 'Proceed to Checkout' });
    expect(checkoutButton).toBeEnabled();

    await user.click(checkoutButton);

    const dialog = screen.getByRole('dialog', { name: "You're ready for checkout." });
    expect(
      within(dialog).getByText('Here is your estimate before payment. Nothing has been charged.'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        /Your cart is ₹240 over your ₹1,000 budget\. You chose to continue — Budget Guard informs, it never blocks\./,
      ),
    ).toBeInTheDocument();
    expect(getMetric(dialog, 'Estimated total')).toHaveTextContent('₹1,240');
    expect(
      within(dialog).getByText('This is a prototype checkout. No payment is taken and no order is placed.'),
    ).toBeInTheDocument();

    // Opening checkout never silently raises or clears the customer's limit.
    expect(readStoredState().budget).toBe(1000);

    await user.click(within(dialog).getByRole('button', { name: 'Back to cart' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: "You've exceeded your shopping budget!" }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Proceed to Checkout' })).toBeEnabled();
  });

  it('handles an empty cart gracefully and lets the customer continue shopping', async () => {
    const user = userEvent.setup();
    renderApp({ route: 'cart' });

    expect(screen.getByRole('heading', { name: 'Your cart is taking a pause.' })).toBeInTheDocument();
    expect(screen.getByText('No budget set yet.')).toBeInTheDocument();
    expect(within(getSummary()).getByTestId('estimated-total')).toHaveTextContent('₹0');
    expect(screen.getByRole('button', { name: 'Proceed to Checkout' })).toBeDisabled();
    expect(within(getSummary()).getByRole('button', { name: 'Apply' })).toBeDisabled();
    expect(screen.queryByText(/exceeded your shopping budget/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Continue Shopping' }));

    expect(screen.getByRole('heading', { level: 1, name: /Spend on what you love/i })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/shop');
  });

  it('shows a compact budget note on the shop page after a budget is set', async () => {
    const user = userEvent.setup();
    renderApp({ route: 'shop', state: { budget: 1000 } });

    const slip = screen.getByRole('complementary', { name: 'Budget Guard summary' });
    expect(within(slip).getByText('₹1,000 left in your budget')).toBeInTheDocument();
    expect(within(slip).getByText('0% of your ₹1,000 limit used')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add Halo Desk Lamp to cart' }));

    expect(screen.getByLabelText('Quantity of Halo Desk Lamp')).toHaveTextContent('1');
    expect(within(slip).getByText('₹0 left in your budget')).toBeInTheDocument();
    expect(within(slip).getByText('100% of your ₹1,000 limit used')).toBeInTheDocument();
    expect(screen.getByText('Halo Desk Lamp added to your cart.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cart, 1 item' })).toBeInTheDocument();
  });
});
