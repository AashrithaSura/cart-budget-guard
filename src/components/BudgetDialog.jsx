import { useEffect, useRef, useState } from 'react';
import { CircleAlert, X } from 'lucide-react';
import { BUDGET_LIMITS, formatINR, parseBudgetInput } from '../lib/budget.js';
import { useModalFocus } from '../hooks/useModalFocus.js';

const PRESETS = [500, 1000, 2000, 5000];

export default function BudgetDialog({ open, currentBudget, onSave, onRemove, onClose }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef(null);
  const dialogRef = useModalFocus(open, onClose, inputRef);
  const isEditing = currentBudget !== null && currentBudget !== undefined;

  useEffect(() => {
    if (open) {
      setValue(currentBudget !== null && currentBudget !== undefined ? String(currentBudget) : '');
      setError('');
    }
  }, [open, currentBudget]);

  if (!open) return null;

  const numericValue = Number(String(value).replace(/[,\s₹]/g, ''));

  function handleBackdrop(event) {
    if (event.target === event.currentTarget) onClose();
  }

  function handleSubmit(event) {
    event.preventDefault();
    const result = parseBudgetInput(value);
    if (!result.ok) {
      setError(result.error);
      inputRef.current?.focus();
      return;
    }
    setError('');
    onSave(result.value);
  }

  function applyPreset(amount) {
    setValue(String(amount));
    setError('');
    inputRef.current?.focus();
  }

  return (
    <div className="modal-backdrop" onMouseDown={handleBackdrop}>
      <div
        className="modal-card budget-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="budget-dialog-title"
        aria-describedby="budget-dialog-desc"
        ref={dialogRef}
        tabIndex={-1}
      >
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label="Close budget dialog"
        >
          <X size={18} aria-hidden="true" />
        </button>

        <p className="eyebrow">Budget Guard</p>
        <h2 id="budget-dialog-title">
          {isEditing ? 'Edit your budget' : 'Set a shopping budget'}
        </h2>
        <p id="budget-dialog-desc" className="modal-lede">
          {isEditing
            ? 'Change your limit whenever your plans change. We never adjust it for you.'
            : 'Choose a comfortable limit for this shopping trip. It is optional, and you can change or remove it anytime.'}
        </p>

        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="budget-input" className="field-label">
            Shopping budget
          </label>
          <div className={`budget-input ${error ? 'has-error' : ''}`}>
            <span className="budget-input__prefix" aria-hidden="true">
              ₹
            </span>
            <input
              ref={inputRef}
              id="budget-input"
              name="budget"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="1,000"
              value={value}
              onChange={(event) => {
                setValue(event.target.value);
                if (error) setError('');
              }}
              aria-invalid={error ? 'true' : 'false'}
              aria-describedby={error ? 'budget-error' : 'budget-help'}
            />
          </div>

          {error ? (
            <p id="budget-error" className="field-error" role="alert">
              <CircleAlert size={15} aria-hidden="true" />
              {error}
            </p>
          ) : (
            <p id="budget-help" className="field-help">
              Whole rupees, from {formatINR(BUDGET_LIMITS.min)} to {formatINR(BUDGET_LIMITS.max)}.
            </p>
          )}

          <div className="preset-row" role="group" aria-label="Quick budget amounts">
            {PRESETS.map((amount) => {
              const active = numericValue === amount;
              return (
                <button
                  key={amount}
                  type="button"
                  className={`preset-chip ${active ? 'is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => applyPreset(amount)}
                >
                  {formatINR(amount)}
                </button>
              );
            })}
          </div>

          <div className="modal-actions">
            <div className="modal-actions__left">
              {isEditing ? (
                <button type="button" className="btn btn-danger-ghost" onClick={onRemove}>
                  Remove budget
                </button>
              ) : null}
            </div>
            <div className="modal-actions__right">
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Save budget
              </button>
            </div>
          </div>
        </form>

        <p className="modal-footnote">
          Your budget is stored only in this browser and never changed without you.
        </p>
      </div>
    </div>
  );
}
