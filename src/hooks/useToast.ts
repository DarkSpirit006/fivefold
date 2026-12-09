import { useCallback, useEffect, useRef, useState } from 'react';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'neutral' | 'success' | 'error';
}

export function useToast() {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const timer = useRef<number | null>(null);
  const clearTimer = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);
  const showToast = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'neutral') => {
      clearTimer();
      setToast({ id: Date.now(), text, tone });
      timer.current = window.setTimeout(() => setToast(null), 3200);
    },
    [clearTimer],
  );
  useEffect(() => clearTimer, [clearTimer]);
  return { toast, showToast };
}
