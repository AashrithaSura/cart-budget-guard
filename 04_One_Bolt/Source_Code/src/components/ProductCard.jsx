import { Plus, Star } from 'lucide-react';
import { formatINR, getDiscountPercent } from '../lib/budget.js';
import QuantityStepper from './QuantityStepper.jsx';

export default function ProductCard({
  product,
  quantity = 0,
  priority = false,
  onAdd,
  onIncrease,
  onDecrease,
}) {
  const inCart = quantity > 0;
  const discountPercent = getDiscountPercent(product);
  const atStockLimit = inCart && quantity >= product.stock;

  return (
    <article className="product-card">
      <div className="product-card__media">
        <img
          src={product.image}
          alt={product.name}
          width="900"
          height="900"
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
        />
        {product.badge ? <span className="product-badge">{product.badge}</span> : null}
      </div>

      <div className="product-card__body">
        <div className="product-meta">
          <span className="product-meta__category">{product.category}</span>
          <span
            className="product-rating"
            aria-label={`Rated ${product.rating} out of 5 from ${product.reviews} reviews`}
          >
            <Star size={12} fill="currentColor" strokeWidth={0} aria-hidden="true" />
            <span aria-hidden="true">
              {product.rating.toFixed(1)}
              <span className="product-rating__count"> ({product.reviews})</span>
            </span>
          </span>
        </div>

        <h3 className="product-card__name">{product.name}</h3>
        <p className="product-card__tagline">{product.tagline}</p>

        <div className="product-price">
          <strong>{formatINR(product.price)}</strong>
          <del aria-label={`MRP ${formatINR(product.mrp)}`}>{formatINR(product.mrp)}</del>
          {discountPercent > 0 ? <span className="save-pill">{discountPercent}% off</span> : null}
        </div>

        <div className="product-card__action">
          {inCart ? (
            <div className="product-card__in-cart">
              <QuantityStepper
                value={quantity}
                min={1}
                max={product.stock}
                label={product.name}
                onDecrease={onDecrease}
                onIncrease={onIncrease}
                compact
              />
              <span className="in-cart-note">{atStockLimit ? 'Max in cart' : 'In cart'}</span>
            </div>
          ) : (
            <button
              type="button"
              className="add-button"
              onClick={onAdd}
              aria-label={`Add ${product.name} to cart`}
            >
              <Plus size={16} strokeWidth={2.3} aria-hidden="true" />
              Add to cart
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
