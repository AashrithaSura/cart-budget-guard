import { ShoppingBag } from 'lucide-react';
import { BUDGET_STATES, BUDGET_STATE_LABELS, formatINR } from '../lib/budget.js';

export default function Header({ route, itemCount, evaluation, onNavigate, onBudgetClick }) {
  const hasBudget = evaluation.state !== BUDGET_STATES.UNSET;

  let chipPrimary = 'Set a budget';
  let chipMeta = 'Optional';
  if (hasBudget) {
    if (evaluation.state === BUDGET_STATES.EXCEEDED) {
      chipPrimary = `Over by ${formatINR(evaluation.excess)}`;
      chipMeta = `${evaluation.percentLabel}% used`;
    } else if (evaluation.state === BUDGET_STATES.REACHED) {
      chipPrimary = 'Budget reached';
      chipMeta = `${evaluation.percentLabel}% used`;
    } else if (evaluation.state === BUDGET_STATES.APPROACHING) {
      chipPrimary = formatINR(evaluation.budget);
      chipMeta = `${evaluation.percentLabel}% used`;
    } else {
      chipPrimary = formatINR(evaluation.budget);
      chipMeta = `${formatINR(evaluation.remaining)} left`;
    }
  }

  const budgetLabel = hasBudget
    ? `Shopping budget ${formatINR(evaluation.budget)}, ${BUDGET_STATE_LABELS[evaluation.state]}. ${chipMeta}. ${route === 'cart' ? 'On cart page' : 'Open cart'}`
    : 'Set a shopping budget';

  const itemLabel = `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`;

  return (
    <header className="site-header">
      <div className="announcement">
        <div className="container announcement__inner">
          <span>Complimentary delivery on orders over ₹499</span>
          <span className="announcement__sep" aria-hidden="true">
            ·
          </span>
          <span>7-day easy returns</span>
        </div>
      </div>

      <div className="header-inner container">
        <button
          type="button"
          className="brand"
          onClick={() => onNavigate('shop')}
          aria-label="Aangan — shop home"
        >
          aangan<span aria-hidden="true">.</span>
        </button>

        <nav className="primary-nav" aria-label="Primary">
          <button
            type="button"
            className={`primary-nav__link primary-nav__shop ${route === 'shop' ? 'is-active' : ''}`}
            aria-current={route === 'shop' ? 'page' : undefined}
            onClick={() => onNavigate('shop')}
          >
            Shop
          </button>
          <button
            type="button"
            className={`primary-nav__link ${route === 'cart' ? 'is-active' : ''}`}
            aria-current={route === 'cart' ? 'page' : undefined}
            onClick={() => onNavigate('cart')}
            aria-label={`Cart, ${itemLabel}`}
          >
            <ShoppingBag size={15} strokeWidth={2} aria-hidden="true" />
            <span>Cart</span>
            <span className="nav-count" aria-hidden="true">
              {itemCount}
            </span>
          </button>
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="budget-chip"
            data-state={evaluation.state}
            onClick={onBudgetClick}
            aria-label={budgetLabel}
          >
            <span className="status-dot" data-state={evaluation.state} aria-hidden="true" />
            <span className="budget-chip__primary">{chipPrimary}</span>
            <span className="budget-chip__meta">{chipMeta}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
