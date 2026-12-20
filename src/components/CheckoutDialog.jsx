import { useRef } from 'react';
import { Info, ShoppingBag, X } from 'lucide-react';
import { BUDGET_STATES, formatINR } from '../lib/budget.js';
import { useModalFocus } from '../hooks/useModalFocus.js';

export default function CheckoutDialog({ open, onClose, cart, evaluation }) {
  const backRef = useRef(null);
  const dialogRef = useModalFocus(open, onClose, backRef);

  if (!open) return null;

  const hasBudget = evaluation.state !== BUDGET_STATES.UNSET;
  const isOver = evaluation.state === BUDGET_STATES.EXCEEDED;

  let budgetMessage = null;
  if (isOver) {
    budgetMessage = `Your cart is ${formatINR(evaluation.excess)} over your ${formatINR(evaluation.budget)} budget. You chose to continue — Budget Guard informs, it never blocks.`;
  } else if (hasBudget) {
    budgetMessage = `Your cart is using ${evaluation.percentLabel}% of your ${formatINR(evaluation.budget)} budget. Proceed whenever you're ready.`;
  }

  function handleBackdrop(event) {
    if (event.target === event.currentTarget) onClose();
  }

  return (
    <div className="modal-backdrop" onMouseDown={handleBackdrop}>
      <div
        className="modal-card checkout-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        aria-describedby="checkout-desc"
        ref={dialogRef}
        tabIndex={-1}
      >
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label="Close checkout preview"
        >
          <X size={18} aria-hidden="true" />
        </button>

        <span className="checkout-dialog__icon" aria-hidden="true">
          <ShoppingBag size={24} strokeWidth={1.8} />
        </span>
        <p className="eyebrow">Checkout preview</p>
        <h2 id="checkout-title">You&apos;re ready for checkout.</h2>
        <p id="checkout-desc" className="modal-lede">
          Here is your estimate before payment. Nothing has been charged.
        </p>

        {budgetMessage ? (
          <p className="checkout-budget-note" data-state={evaluation.state}>
            <Info size={16} aria-hidden="true" />
            <span>{budgetMessage}</span>
          </p>
        ) : null}

        <dl className="checkout-recap">
          <div>
            <dt>Items</dt>
            <dd>{cart.itemCount}</dd>
          </div>
          <div>
            <dt>Subtotal</dt>
            <dd>{formatINR(cart.subtotal)}</dd>
          </div>
          {cart.discount > 0 ? (
            <div>
              <dt>Coupon ({cart.couponCode})</dt>
              <dd>−{formatINR(cart.discount)}</dd>
            </div>
          ) : null}
          <div>
            <dt>Delivery</dt>
            <dd>{cart.deliveryFee === 0 ? 'FREE' : formatINR(cart.deliveryFee)}</dd>
          </div>
          <div className="checkout-recap__total">
            <dt>Estimated total</dt>
            <dd>{formatINR(cart.estimatedTotal)}</dd>
          </div>
        </dl>

        <p className="checkout-dialog__prototype">
          This is a prototype checkout. No payment is taken and no order is placed.
        </p>

        <button ref={backRef} type="button" className="btn btn-primary btn-block" onClick={onClose}>
          Back to cart
        </button>
      </div>
    </div>
  );
}
