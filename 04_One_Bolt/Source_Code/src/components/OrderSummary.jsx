import { ArrowRight, ShieldCheck, Tag } from 'lucide-react';
import { COUPONS, formatINR } from '../lib/budget.js';

export default function OrderSummary({ cart, onToggleCoupon, onCheckout }) {
  const hasItems = cart.itemCount > 0;
  const coupon = COUPONS.KORA10;
  const applied = cart.couponCode === coupon.code;

  return (
    <aside className="order-summary" aria-labelledby="summary-heading">
      <h2 id="summary-heading">Order summary</h2>

      <div className="coupon-box" data-applied={applied}>
        <span className="coupon-box__icon" aria-hidden="true">
          <Tag size={16} />
        </span>
        <div className="coupon-box__text">
          <strong>{coupon.code}</strong>
          <span>{coupon.label}</span>
        </div>
        <button
          type="button"
          className="coupon-box__action"
          onClick={onToggleCoupon}
          aria-pressed={applied}
          disabled={!hasItems && !applied}
        >
          {applied ? 'Remove' : 'Apply'}
        </button>
      </div>

      <dl className="summary-rows">
        <div>
          <dt>Item total (MRP)</dt>
          <dd>{formatINR(cart.mrpTotal)}</dd>
        </div>
        {cart.productSavings > 0 ? (
          <div className="summary-rows__saving">
            <dt>Product savings</dt>
            <dd>−{formatINR(cart.productSavings)}</dd>
          </div>
        ) : null}
        <div>
          <dt>Subtotal</dt>
          <dd>{formatINR(cart.subtotal)}</dd>
        </div>
        {applied && cart.discount > 0 ? (
          <div className="summary-rows__saving">
            <dt>Coupon ({cart.couponCode})</dt>
            <dd>−{formatINR(cart.discount)}</dd>
          </div>
        ) : null}
        <div>
          <dt>Delivery</dt>
          <dd>
            {!hasItems ? (
              '—'
            ) : cart.deliveryFee === 0 ? (
              <span className="free-tag">FREE</span>
            ) : (
              formatINR(cart.deliveryFee)
            )}
          </dd>
        </div>
      </dl>

      <div className="summary-total">
        <span>Estimated total</span>
        <strong
          data-testid="estimated-total"
          aria-live="polite"
          aria-label={`Estimated total ${formatINR(cart.estimatedTotal)}`}
        >
          {formatINR(cart.estimatedTotal)}
        </strong>
      </div>

      <div className="summary-notes">
        <span>
          {hasItems
            ? `Includes GST (18%): ${formatINR(cart.gstIncluded)}`
            : 'Prices include GST (18%).'}
        </span>
        <span>Estimate only — final taxes and delivery are confirmed at checkout.</span>
      </div>

      <button
        type="button"
        className="btn btn-accent btn-block btn-checkout"
        disabled={!hasItems}
        onClick={onCheckout}
      >
        Proceed to Checkout
        <ArrowRight size={18} aria-hidden="true" />
      </button>

      <p className="checkout-reassurance">
        <ShieldCheck size={15} aria-hidden="true" />
        <span>
          Budget Guard never blocks checkout.
          {!hasItems ? ' Add an item to continue.' : ''}
        </span>
      </p>
    </aside>
  );
}
