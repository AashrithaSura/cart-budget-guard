import { Bookmark, Trash2 } from 'lucide-react';
import { formatINR, getDiscountPercent } from '../lib/budget.js';
import QuantityStepper from './QuantityStepper.jsx';

export default function CartItem({ item, onQuantityChange, onRemove, onSaveForLater }) {
  const { product, quantity, lineTotal } = item;
  const discountPercent = getDiscountPercent(product);
  const atStockLimit = quantity >= product.stock;

  return (
    <article className="cart-item" aria-labelledby={`cart-item-${product.id}`}>
      <div className="cart-item__media">
        <img
          src={product.image}
          alt={product.name}
          width="900"
          height="900"
          loading="lazy"
          decoding="async"
        />
      </div>

      <div className="cart-item__info">
        <span className="cart-item__category">{product.category}</span>
        <h3 id={`cart-item-${product.id}`} className="cart-item__name">
          {product.name}
        </h3>
        <p className="cart-item__tagline">{product.tagline}</p>

        <div className="cart-item__price">
          <strong>{formatINR(product.price)}</strong>
          <del aria-label={`MRP ${formatINR(product.mrp)}`}>{formatINR(product.mrp)}</del>
          {discountPercent > 0 ? <span className="save-pill">{discountPercent}% off</span> : null}
        </div>

        <div className="cart-item__actions">
          <button
            type="button"
            className="text-action"
            onClick={() => onSaveForLater(product.id)}
            aria-label={`Save ${product.name} for later`}
          >
            <Bookmark size={14} aria-hidden="true" />
            Save for later
          </button>
          <button
            type="button"
            className="text-action text-action--danger"
            onClick={() => onRemove(product.id)}
            aria-label={`Remove ${product.name} from cart`}
          >
            <Trash2 size={14} aria-hidden="true" />
            Remove
          </button>
        </div>
      </div>

      <div className="cart-item__controls">
        <span className="cart-item__line-total" aria-label={`Line total for ${product.name}`}>
          {formatINR(lineTotal)}
        </span>
        <QuantityStepper
          value={quantity}
          min={1}
          max={product.stock}
          label={product.name}
          onDecrease={() => onQuantityChange(product.id, quantity - 1)}
          onIncrease={() => onQuantityChange(product.id, quantity + 1)}
        />
        {atStockLimit ? (
          <span className="stock-note">Max available in cart</span>
        ) : product.stock <= 4 ? (
          <span className="stock-note stock-note--soft">Only {product.stock} left</span>
        ) : null}
      </div>
    </article>
  );
}
