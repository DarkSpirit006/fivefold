import { CheckCircle2, CircleAlert, Info } from 'lucide-react';
import type { ToastMessage } from '../hooks/useToast';

export function Toast({ toast }: { toast: ToastMessage | null }) {
  if (!toast) return null;
  const Icon = toast.tone === 'success' ? CheckCircle2 : toast.tone === 'error' ? CircleAlert : Info;
  return (
    <div className="toast" data-tone={toast.tone} role="status" aria-live="polite" key={toast.id}>
      <Icon aria-hidden="true" />
      <span>{toast.text}</span>
    </div>
  );
}
