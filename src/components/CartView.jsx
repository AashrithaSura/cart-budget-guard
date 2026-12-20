import { ArrowLeft, ArrowRight, ShoppingBag } from 'lucide-react';
import { formatINR } from '../lib/budget.js';
import BudgetCard from './BudgetCard.jsx';
import BudgetAlert from './BudgetAlert.jsx';
import CartItem from './CartItem.jsx';
import SavedForLater from './SavedForLater.jsx';
import OrderSummary from './OrderSummary.jsx';

export default function CartView({
  shop,
  cart,
  evaluation,
  onNavigateShop,
  onOpenBudget,
  onReviewCart,
  onQuantityChange,
  onRemove,
  onSaveForLater,
  onMoveToCart,
  onRemoveSaved,
  onToggleCoupon,
  onCheckout,
}) {
  const hasItems = cart.itemCount > 0;
  const showAlert = hasItems && evaluation.state !== 'unset';
  const itemWord = cart.itemCount === 1 ? 'item' : 'items';

  return (
    <main id="main-content" tabIndex={-1} className="cart-view container">
      <div className="cart-top">
        <div>
          <p className="eyebrow">Your bag</p>
          <h1>Your cart</h1>
          <p className="cart-top__meta">
            {hasItems
              ? `${cart.itemCount} ${itemWord} · Estimated total ${formatINR(cart.estimatedTotal)}`
              : 'Take your time. Your cart will wait.'}
          </p>
        </div>
        <button type="button" className="btn btn-ghost" onClick={onNavigateShop}>
          <ArrowLeft size={16} aria-hidden="true" />
          Continue Shopping
        </button>
      </div>

      <div className="cart-grid">
        <div className="cart-main">
          <BudgetCard
            budget={shop.budget}
            cart={cart}
            evaluation={evaluation}
            onEdit={onOpenBudget}
            onSet={onOpenBudget}
          />

          {showAlert ? (
            <BudgetAlert
              evaluation={evaluation}
              onReview={onReviewCart}
              onUpdateBudget={onOpenBudget}
            />
          ) : null}

          <section className="panel cart-panel" id="cart-items" aria-labelledby="cart-items-heading">
            <div className="panel__head">
              <div>
                <p className="eyebrow">Your picks</p>
                <h2 id="cart-items-heading" tabIndex={-1}>
                  In your cart
                </h2>
              </div>
              <span className="count-pill">
                {cart.itemCount} {itemWord}
              </span>
            </div>

            {hasItems ? (
              <div className="cart-items-list">
                {cart.lineItems.map((item) => (
                  <CartItem
                    key={item.product.id}
                    item={item}
                    onQuantityChange={onQuantityChange}
                    onRemove={onRemove}
                    onSaveForLater={onSaveForLater}
                  />
                ))}
              </div>
            ) : (
              <div className="empty-cart">
                <span className="empty-cart__art" aria-hidden="true">
                  <ShoppingBag size={34} strokeWidth={1.5} />
                </span>
                <h3>Your cart is taking a pause.</h3>
                <p>
                  Add something when you&apos;re ready, or start by setting a budget above.
                  Nothing is auto-added, and nothing expires.
                </p>
                <button type="button" className="btn btn-primary" onClick={onNavigateShop}>
                  Browse the edit
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            )}
          </section>

          <SavedForLater
            savedIds={shop.saved}
            onMoveToCart={onMoveToCart}
            onRemove={onRemoveSaved}
          />
        </div>

        <aside className="cart-aside">
          <OrderSummary
            cart={cart}
            onToggleCoupon={onToggleCoupon}
            onCheckout={onCheckout}
          />
        </aside>
      </div>
    </main>
  );
}
