import { Check, X } from 'lucide-react';

export default function Toast({ toast, onDismiss }) {
  return (
    <div className="toast-region" role="status" aria-live="polite" aria-atomic="true">
      {toast ? (
        <div className="toast" key={toast.id}>
          <span className="toast__icon" aria-hidden="true">
            <Check size={14} strokeWidth={2.6} />
          </span>
          <span className="toast__message">{toast.message}</span>
          {toast.actionLabel ? (
            <button
              type="button"
              className="toast__action"
              onClick={() => {
                const action = toast.onAction;
                onDismiss();
                action?.();
              }}
            >
              {toast.actionLabel}
            </button>
          ) : null}
          <button
            type="button"
            className="toast__close"
            onClick={onDismiss}
            aria-label="Dismiss notification"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
