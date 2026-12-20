import { useState } from 'react';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import ShopView from './components/ShopView.jsx';
import CartView from './components/CartView.jsx';
import BudgetDialog from './components/BudgetDialog.jsx';
import CheckoutDialog from './components/CheckoutDialog.jsx';
import Toast from './components/Toast.jsx';
import { PRODUCTS_BY_ID } from './data/products.js';
import { calculateCart, evaluateBudget, formatINR } from './lib/budget.js';
import { useHashRoute } from './hooks/useHashRoute.js';
import { useShopState } from './hooks/useShopState.js';
import { useToast } from './hooks/useToast.js';

export default function App() {
  const [shop, dispatch] = useShopState();
  const { route, navigate } = useHashRoute();
  const { toast, showToast, dismiss } = useToast();
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const cart = calculateCart(shop.cart, shop.coupon);
  const evaluation = evaluateBudget(cart.estimatedTotal, shop.budget);

  const quantities = {};
  for (const entry of shop.cart) {
    quantities[entry.productId] = entry.quantity;
  }

  function remainingStockFor(productId) {
    const product = PRODUCTS_BY_ID[productId];
    const existing = shop.cart.find((entry) => entry.productId === productId);
    return product.stock - (existing ? existing.quantity : 0);
  }

  function handleAddToCart(productId) {
    const product = PRODUCTS_BY_ID[productId];
    if (!product) return;
    if (remainingStockFor(productId) <= 0) {
      showToast(`All ${product.stock} available ${product.name} pieces are already in your cart.`);
      return;
    }
    dispatch({ type: 'ADD_ITEM', productId });
    showToast(`${product.name} added to your cart.`, {
      actionLabel: 'View cart',
      onAction: () => navigate('cart'),
    });
  }

  function handleQuantityChange(productId, quantity) {
    dispatch({ type: 'SET_QUANTITY', productId, quantity });
  }

  function handleRemove(productId) {
    const product = PRODUCTS_BY_ID[productId];
    if (!product) return;
    dispatch({ type: 'REMOVE_ITEM', productId });
    showToast(`${product.name} removed from your cart.`);
  }

  function handleSaveForLater(productId) {
    const product = PRODUCTS_BY_ID[productId];
    if (!product) return;
    dispatch({ type: 'SAVE_FOR_LATER', productId });
    showToast(`${product.name} moved to Saved for later.`);
  }

  function handleMoveToCart(productId) {
    const product = PRODUCTS_BY_ID[productId];
    if (!product) return;
    if (remainingStockFor(productId) <= 0) {
      showToast(`All ${product.stock} available ${product.name} pieces are already in your cart.`);
      return;
    }
    dispatch({ type: 'MOVE_TO_CART', productId });
    showToast(`${product.name} moved to your cart.`);
  }

  function handleRemoveSaved(productId) {
    const product = PRODUCTS_BY_ID[productId];
    if (!product) return;
    dispatch({ type: 'REMOVE_SAVED', productId });
    showToast(`${product.name} removed from Saved for later.`);
  }

  function handleBudgetChipClick() {
    if (shop.budget === null) {
      setBudgetOpen(true);
    } else {
      navigate('cart');
    }
  }

  function handleSaveBudget(amount) {
    const hadBudget = shop.budget !== null;
    dispatch({ type: 'SET_BUDGET', amount });
    setBudgetOpen(false);
    showToast(
      hadBudget
        ? `Shopping budget updated to ${formatINR(amount)}.`
        : `Shopping budget set to ${formatINR(amount)}.`,
    );
  }

  function handleRemoveBudget() {
    dispatch({ type: 'REMOVE_BUDGET' });
    setBudgetOpen(false);
    showToast('Shopping budget removed.');
  }

  function handleToggleCoupon() {
    const applied = shop.coupon === 'KORA10';
    dispatch({ type: 'SET_COUPON', code: applied ? null : 'KORA10' });
    showToast(applied ? 'KORA10 removed.' : 'KORA10 applied — 10% off up to ₹150.');
  }

  function handleReviewCart() {
    const section = document.getElementById('cart-items');
    const heading = document.getElementById('cart-items-heading');
    if (section && typeof section.scrollIntoView === 'function') {
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (heading && typeof heading.focus === 'function') {
      heading.focus({ preventScroll: true });
    }
  }

  function handleSkipToContent(event) {
    event.preventDefault();
    const main = document.getElementById('main-content');
    if (main) {
      main.focus({ preventScroll: true });
      if (typeof main.scrollIntoView === 'function') {
        main.scrollIntoView({ block: 'start' });
      }
    }
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content" onClick={handleSkipToContent}>
        Skip to content
      </a>

      <Header
        route={route}
        itemCount={cart.itemCount}
        evaluation={evaluation}
        onNavigate={navigate}
        onBudgetClick={handleBudgetChipClick}
      />

      {route === 'cart' ? (
        <CartView
          shop={shop}
          cart={cart}
          evaluation={evaluation}
          onNavigateShop={() => navigate('shop')}
          onOpenBudget={() => setBudgetOpen(true)}
          onReviewCart={handleReviewCart}
          onQuantityChange={handleQuantityChange}
          onRemove={handleRemove}
          onSaveForLater={handleSaveForLater}
          onMoveToCart={handleMoveToCart}
          onRemoveSaved={handleRemoveSaved}
          onToggleCoupon={handleToggleCoupon}
          onCheckout={() => setCheckoutOpen(true)}
        />
      ) : (
        <ShopView
          budget={shop.budget}
          evaluation={evaluation}
          itemCount={cart.itemCount}
          quantities={quantities}
          onOpenBudget={() => setBudgetOpen(true)}
          onNavigate={navigate}
          onAddToCart={handleAddToCart}
          onQuantityChange={handleQuantityChange}
        />
      )}

      <Footer />

      <BudgetDialog
        open={budgetOpen}
        currentBudget={shop.budget}
        onSave={handleSaveBudget}
        onRemove={handleRemoveBudget}
        onClose={() => setBudgetOpen(false)}
      />

      <CheckoutDialog
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        cart={cart}
        evaluation={evaluation}
      />

      <Toast toast={toast} onDismiss={dismiss} />
    </div>
  );
}
