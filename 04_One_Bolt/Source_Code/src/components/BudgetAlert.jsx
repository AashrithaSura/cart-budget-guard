import { Gauge, Info, OctagonAlert, ShieldCheck, TriangleAlert } from 'lucide-react';
import {
  BUDGET_STATES,
  formatINR,
  getBudgetCopy,
} from '../lib/budget.js';

const ALERT_ICONS = {
  [BUDGET_STATES.APPROACHING]: TriangleAlert,
  [BUDGET_STATES.REACHED]: Gauge,
  [BUDGET_STATES.EXCEEDED]: OctagonAlert,
};

export default function BudgetAlert({ evaluation, onReview, onUpdateBudget }) {
  if (evaluation.state === BUDGET_STATES.UNSET) return null;

  const copy = getBudgetCopy(evaluation);

  if (evaluation.state === BUDGET_STATES.NORMAL) {
    return (
      <div className="budget-note" role="status" aria-live="polite">
        <span className="budget-note__icon" aria-hidden="true">
          <ShieldCheck size={17} strokeWidth={2.1} />
        </span>
        <p className="budget-note__text">
          <strong>{copy.title}</strong> <span>{copy.body}</span>
        </p>
        <span className="budget-note__pill">{evaluation.percentLabel}% used</span>
      </div>
    );
  }

  const isOver = evaluation.state === BUDGET_STATES.EXCEEDED;
  const Icon = ALERT_ICONS[evaluation.state] ?? TriangleAlert;

  return (
    <section
      className="budget-alert"
      data-state={evaluation.state}
      role="status"
      aria-live="polite"
      aria-labelledby="budget-alert-title"
    >
      <div className="budget-alert__head">
        <span className="budget-alert__icon" aria-hidden="true">
          <Icon size={21} strokeWidth={2.1} />
        </span>
        <div>
          <h2 id="budget-alert-title" className="budget-alert__title">
            {copy.title}
          </h2>
          <p className="budget-alert__body">{copy.body}</p>
        </div>
      </div>

      <dl className="budget-alert__metrics">
        <div className="budget-alert__metric">
          <dt>Set budget</dt>
          <dd>{formatINR(evaluation.budget)}</dd>
        </div>
        <div className="budget-alert__metric">
          <dt>Cart total</dt>
          <dd>{formatINR(evaluation.total)}</dd>
        </div>
        <div className="budget-alert__metric">
          <dt>{isOver ? 'Over budget' : 'Remaining'}</dt>
          <dd data-emphasis={isOver ? 'danger' : undefined}>
            {isOver ? formatINR(evaluation.excess) : formatINR(evaluation.remaining)}
          </dd>
        </div>
        <div className="budget-alert__metric">
          <dt>Budget used</dt>
          <dd>{evaluation.percentLabel}%</dd>
        </div>
      </dl>

      <div className="budget-alert__actions">
        <button type="button" className="btn btn-dark btn-sm" onClick={onReview}>
          Review Cart
        </button>
        <button type="button" className="btn btn-outline btn-sm" onClick={onUpdateBudget}>
          Update Budget
        </button>
        <span className="budget-alert__reassure">
          <Info size={14} aria-hidden="true" />
          Checkout stays open — this is a nudge, not a restriction.
        </span>
      </div>
    </section>
  );
}
