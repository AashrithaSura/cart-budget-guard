import { X } from 'lucide-react';
import { PRODUCTS_BY_ID } from '../data/products.js';
import { formatINR } from '../lib/budget.js';

export default function SavedForLater({ savedIds, onMoveToCart, onRemove }) {
  if (!savedIds || savedIds.length === 0) return null;

  return (
    <section className="panel saved-panel" aria-labelledby="saved-heading">
      <div className="panel__head">
        <div>
          <p className="eyebrow">Kept aside</p>
          <h2 id="saved-heading">Saved for later</h2>
        </div>
        <span className="count-pill">
          {savedIds.length} {savedIds.length === 1 ? 'item' : 'items'}
        </span>
      </div>
      <p className="panel__sub">
        These items stay out of your cart total until you move them back.
      </p>

      <ul className="saved-list">
        {savedIds.map((id) => {
          const product = PRODUCTS_BY_ID[id];
          if (!product) return null;
          return (
            <li key={id} className="saved-item">
              <img
                className="saved-item__media"
                src={product.image}
                alt=""
                width="900"
                height="900"
                loading="lazy"
                decoding="async"
              />
              <div className="saved-item__info">
                <span className="saved-item__category">{product.category}</span>
                <h3>{product.name}</h3>
                <span className="saved-item__price">{formatINR(product.price)}</span>
              </div>
              <div className="saved-item__actions">
                <button
                  type="button"
                  className="btn btn-outline btn-xs"
                  onClick={() => onMoveToCart(id)}
                  aria-label={`Move ${product.name} to cart`}
                >
                  Move to cart
                </button>
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => onRemove(id)}
                  aria-label={`Remove ${product.name} from saved items`}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
