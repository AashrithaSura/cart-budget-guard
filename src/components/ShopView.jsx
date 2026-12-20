import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowRight, Pencil, Wallet } from 'lucide-react';
import { CATEGORIES, PRODUCTS } from '../data/products.js';
import { BUDGET_STATES, formatINR } from '../lib/budget.js';
import ProductCard from './ProductCard.jsx';

const STEPS = [
  {
    number: '01',
    title: 'Set your number',
    body: "Add a budget in your cart. It's optional, stays in this browser, and is yours to edit.",
  },
  {
    number: '02',
    title: 'Shop as usual',
    body: "We track the estimated total and gently flag when it reaches 80% of your limit.",
  },
  {
    number: '03',
    title: 'You stay in charge',
    body: 'At 100% or over, we explain your options. Checkout never locks.',
  },
];

export default function ShopView({
  budget,
  evaluation,
  itemCount,
  quantities,
  onOpenBudget,
  onNavigate,
  onAddToCart,
  onQuantityChange,
}) {
  const [category, setCategory] = useState('All');

  const visibleProducts = useMemo(
    () => (category === 'All' ? PRODUCTS : PRODUCTS.filter((p) => p.category === category)),
    [category],
  );

  const hasBudget = evaluation.state !== BUDGET_STATES.UNSET;
  let slipTitle = 'No budget set yet';
  let slipText = "Optional. Set a limit and we'll watch the total for you.";
  if (hasBudget) {
    if (evaluation.state === BUDGET_STATES.EXCEEDED) {
      slipTitle = `${formatINR(evaluation.excess)} over budget`;
      slipText = `${evaluation.percentLabel}% of your ${formatINR(evaluation.budget)} limit used`;
    } else {
      slipTitle = `${formatINR(evaluation.remaining)} left in your budget`;
      slipText = `${evaluation.percentLabel}% of your ${formatINR(evaluation.budget)} limit used`;
    }
  }

  function exploreEdit() {
    document.getElementById('edit')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.getElementById('edit-heading')?.focus({ preventScroll: true });
  }

  return (
    <main id="main-content" tabIndex={-1} className="shop-view">
      <section className="hero container" aria-labelledby="hero-heading">
        <div className="hero-copy">
          <p className="eyebrow">The everyday edit · Winter 2026</p>
          <h1 id="hero-heading">
            Spend on what you love. <em>Stay close to your number.</em>
          </h1>
          <p className="hero-lede">
            Aangan is a small-batch edit for home, desk and daily rituals. Set a shopping budget,
            add what you love, and we&apos;ll quietly flag when you&apos;re nearing your limit.
            Checkout stays your call.
          </p>

          <div className="hero-actions">
            <button type="button" className="btn btn-primary" onClick={exploreEdit}>
              Explore the edit
              <ArrowDownRight size={18} aria-hidden="true" />
            </button>
            <button type="button" className="btn btn-ghost" onClick={onOpenBudget}>
              {hasBudget ? (
                <>
                  <Pencil size={15} aria-hidden="true" />
                  Your budget: {formatINR(budget)}
                </>
              ) : (
                <>
                  <Wallet size={16} aria-hidden="true" />
                  Set a shopping budget
                </>
              )}
            </button>
          </div>

          <ul className="hero-notes" aria-label="Store notes">
            <li>8 considered pieces</li>
            <li>Free delivery over ₹499</li>
            <li>Prices include GST</li>
          </ul>
        </div>

        <div className="hero-art">
          <div className="hero-art__frame">
            <img
              src="/images/hero.webp"
              alt="A sunlit reading corner with headphones, a mushroom lamp, a steel bottle and a linen throw."
              width="900"
              height="1125"
              fetchPriority="high"
            />
          </div>

          <aside className="hero-slip" data-state={evaluation.state} aria-label="Budget Guard summary">
            <div className="hero-slip__top">
              <span className="hero-slip__eyebrow">Budget Guard</span>
              <span className="status-dot" data-state={evaluation.state} aria-hidden="true" />
            </div>
            <strong>{slipTitle}</strong>
            <span className="hero-slip__copy">{slipText}</span>
            {!hasBudget ? (
              <button type="button" className="hero-slip__link" onClick={onOpenBudget}>
                Set a budget
                <ArrowRight size={13} aria-hidden="true" />
              </button>
            ) : (
              <button type="button" className="hero-slip__link" onClick={() => onNavigate('cart')}>
                {itemCount > 0 ? 'Open cart' : 'Set your plan in cart'}
                <ArrowRight size={13} aria-hidden="true" />
              </button>
            )}
          </aside>
        </div>
      </section>

      <section className="how-strip container" aria-label="How Budget Guard works">
        {STEPS.map((step) => (
          <div className="how-step" key={step.number}>
            <span className="how-step__number" aria-hidden="true">
              {step.number}
            </span>
            <div>
              <h2>{step.title}</h2>
              <p>{step.body}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="catalog container" id="edit" aria-labelledby="edit-heading">
        <div className="catalog__head">
          <div>
            <p className="eyebrow">The edit</p>
            <h2 id="edit-heading" tabIndex={-1}>
              Eight things worth keeping.
            </h2>
          </div>
          <p className="catalog__intro">
            Homeware, audio and everyday carry, chosen for daily use. Every price includes GST —
            no surprises at the till.
          </p>
        </div>

        <div className="filter-row" role="group" aria-label="Filter products by category">
          {CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              className={`filter-chip ${category === item ? 'is-active' : ''}`}
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <p className="sr-only" aria-live="polite">
          Showing {visibleProducts.length} {visibleProducts.length === 1 ? 'product' : 'products'}
          {category === 'All' ? '' : ` in ${category}`}.
        </p>

        <div className="product-grid">
          {visibleProducts.map((product, index) => {
            const quantity = quantities[product.id] ?? 0;
            return (
              <ProductCard
                key={product.id}
                product={product}
                quantity={quantity}
                priority={index < 4}
                onAdd={() => onAddToCart(product.id)}
                onIncrease={() => onQuantityChange(product.id, quantity + 1)}
                onDecrease={() => onQuantityChange(product.id, quantity - 1)}
              />
            );
          })}
        </div>
      </section>
    </main>
  );
}
