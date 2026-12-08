import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string | undefined;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  closing: boolean;
}

export function Modal({ open, onClose, title, subtitle, children, footer, wide = false, closing }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // showModal() itself focuses the first control only when the native dialog
    // opens. A mutation observer also handles remounted form contents.
    let frame = 0;
    let focusTimer = 0;
    const focusFirstControl = () => {
      window.clearTimeout(focusTimer);
      focusTimer = window.setTimeout(() => {
        if (!dialog.open) return;
        const target = dialog.querySelector<HTMLElement>('.dialog-body [autofocus]');
        if (!target) return;
        if (target.contains(document.activeElement)) return;
        target.focus({ preventScroll: true });
        // Native dialog focus steps run after React's effects. Recheck after
        // the opening transition, but stop once the user moves focus.
        if (!target.contains(document.activeElement)) {
          frame = window.requestAnimationFrame(focusFirstControl);
        }
      }, 200);
    };
    const observer = new MutationObserver(focusFirstControl);
    observer.observe(dialog, { childList: true, subtree: true });
    focusFirstControl();
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = previous;
    };
  }, [open, title, subtitle, footer]);

  const titleId = 'fivefold-dialog-title';
  const subtitleId = 'fivefold-dialog-subtitle';

  return (
    <dialog
      ref={dialogRef}
      className={`dialog${wide ? ' dialog-wide' : ''}${closing ? ' is-closing' : ''}`}
      aria-labelledby={titleId}
      aria-describedby={subtitle ? subtitleId : undefined}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
      }}
    >
      <div className="dialog-header">
        <div className="dialog-header-copy">
          <h2 className="dialog-title" id={titleId}>{title}</h2>
          {subtitle && <p className="dialog-subtitle" id={subtitleId}>{subtitle}</p>}
        </div>
        <button className="icon-button dialog-close" type="button" onClick={onClose} aria-label="Close dialog">
          <X aria-hidden="true" />
        </button>
      </div>
      <div className="dialog-body" tabIndex={0}>{children}</div>
      {footer && <div className="dialog-footer">{footer}</div>}
    </dialog>
  );
}
