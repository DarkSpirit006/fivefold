import { useEffect } from 'react';

export interface PhysicalKeyboardOptions {
  enabled: boolean;
  onLetter: (letter: string) => void;
  onBackspace: () => void;
  onSubmit: () => void;
}

export function usePhysicalKeyboard({ enabled, onLetter, onBackspace, onSubmit }: PhysicalKeyboardOptions): void {
  useEffect(() => {
    if (!enabled) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.keyCode === 229 ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      )
        return;
      const target = event.target;
      if (target instanceof HTMLElement) {
        if (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
        if (target.closest('[role="dialog"]') || target.closest('dialog')) return;
      }
      if (/^[a-zA-Z]$/.test(event.key)) {
        event.preventDefault();
        onLetter(event.key.toUpperCase());
      } else if (event.key === 'Backspace') {
        event.preventDefault();
        onBackspace();
      } else if (event.key === 'Enter') {
        if (event.repeat) return;
        if (target instanceof HTMLElement && target.closest('button, a')) return;
        event.preventDefault();
        onSubmit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, onLetter, onBackspace, onSubmit]);
}
