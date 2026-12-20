import { Pencil } from 'lucide-react';
import {
  BUDGET_STATES,
  BUDGET_STATE_LABELS,
  formatINR,
} from '../lib/budget.js';

export default function BudgetCard({ budget, cart, evaluation, onEdit, onSet }) {
  const hasBudget = evaluation.state !== BUDGET_STATES.UNSET;
  const isOver = evaluation.state === BUDGET_STATES.EXCEEDED;
  const statusLabel = BUDGET_STATE_LABELS[evaluation.state];

  return (
    <section className="budget-card" data-state={evaluation.state} aria-labelledby="budget-card-title">
      <div className="budget-card__top">
        <div>
          <p className="eyebrow eyebrow--light">Spending plan</p>
          <h2 id="budget-card-title">My Shopping Budget</h2>
        </div>
        {hasBudget ? (
          <button type="button" className="budget-card__edit" onClick={onEdit}>
            <Pencil size={14} aria-hidden="true" />
            Edit budget
          </button>
        ) : null}
      </div>

      {hasBudget ? (
        <>
          <div className="budget-card__headline">
            <div>
              <span className="budget-card__label">Current budget</span>
              <p className="budget-card__amount" data-testid="budget-amount">
                {formatINR(budget)}
              </p>
            </div>
            <span className="budget-status" data-state={evaluation.state}>
              <span className="budget-status__dot" aria-hidden="true" />
              {statusLabel}
            </span>
          </div>

          <div className="budget-progress">
            <div className="budget-progress__head">
              <span>Budget used</span>
              <strong>{evaluation.percentLabel}%</strong>
            </div>
            <div
              className="budget-progress__track"
              role="progressbar"
              aria-label="Budget used"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.min(100, evaluation.percentUsed)}
              aria-valuetext={`${evaluation.percentLabel}% of budget used`}
            >
              <span
                className="budget-progress__fill"
                style={{ width: `${evaluation.progress}%` }}
              />
              <span className="budget-progress__marker" aria-hidden="true" />
              <span className="budget-progress__marker-label" aria-hidden="true">
                80% watch
              </span>
            </div>
            <div className="budget-progress__scale" aria-hidden="true">
              <span>0%</span>
              <span>Limit</span>
            </div>
          </div>

          <dl className="budget-stats">
            <div className="budget-stat">
              <dt>Cart total</dt>
              <dd>{formatINR(cart.estimatedTotal)}</dd>
            </div>
            <div className="budget-stat">
              <dt>{isOver ? 'Over budget' : 'Remaining'}</dt>
              <dd data-tone={isOver ? 'danger' : undefined}>
                {isOver ? formatINR(evaluation.excess) : formatINR(evaluation.remaining)}
              </dd>
            </div>
            <div className="budget-stat">
              <dt>Budget used</dt>
              <dd>{evaluation.percentLabel}%</dd>
            </div>
          </dl>

          <p className="budget-card__footnote">
            Based on your estimated payable total, including delivery and discounts.
          </p>
        </>
      ) : (
        <div className="budget-card__empty">
          <div>
            <p className="budget-card__empty-title">No budget set yet.</p>
            <p className="budget-card__empty-copy">
              A budget is optional. Set a limit and we&apos;ll quietly let you know when your cart
              reaches 80% — or goes over.
            </p>
          </div>
          <div className="budget-card__empty-action">
            <button type="button" className="btn btn-light" onClick={onSet}>
              Set a budget
            </button>
            <span>Change or remove it anytime.</span>
          </div>
        </div>
      )}
    </section>
  );
}
