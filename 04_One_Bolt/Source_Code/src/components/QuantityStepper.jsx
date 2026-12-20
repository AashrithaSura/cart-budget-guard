import { Minus, Plus } from 'lucide-react';

export default function QuantityStepper({
  value,
  min = 1,
  max = Infinity,
  label,
  onDecrease,
  onIncrease,
  compact = false,
}) {
  return (
    <div
      className={`qty-stepper ${compact ? 'qty-stepper--compact' : ''}`}
      role="group"
      aria-label={`Quantity for ${label}`}
    >
      <button
        type="button"
        className="qty-stepper__btn"
        onClick={onDecrease}
        disabled={value <= min}
        aria-label={`Decrease quantity of ${label}`}
      >
        <Minus size={15} strokeWidth={2.2} aria-hidden="true" />
      </button>
      <span className="qty-stepper__value" aria-label={`Quantity of ${label}`}>
        {value}
      </span>
      <button
        type="button"
        className="qty-stepper__btn"
        onClick={onIncrease}
        disabled={value >= max}
        aria-label={`Increase quantity of ${label}`}
      >
        <Plus size={15} strokeWidth={2.2} aria-hidden="true" />
      </button>
    </div>
  );
}
