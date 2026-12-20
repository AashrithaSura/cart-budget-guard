import { useCallback, useEffect, useRef, useState } from 'react';

export function useToast(duration = 3800) {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const dismiss = useCallback(() => {
    window.clearTimeout(timerRef.current);
    timerRef.current = null;
    setToast(null);
  }, []);

  const showToast = useCallback(
    (message, options = {}) => {
      window.clearTimeout(timerRef.current);
      setToast({
        id: Date.now(),
        message,
        actionLabel: options.actionLabel ?? null,
        onAction: options.onAction ?? null,
      });
      timerRef.current = window.setTimeout(() => {
        setToast(null);
        timerRef.current = null;
      }, duration);
    },
    [duration],
  );

  useEffect(
    () => () => {
      window.clearTimeout(timerRef.current);
    },
    [],
  );

  return { toast, showToast, dismiss };
}
