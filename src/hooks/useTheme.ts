import { useEffect } from 'react';
import type { Settings } from '../app/types';

export function useTheme(settings: Settings): void {
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = settings.theme === 'dark' || (settings.theme === 'system' && media.matches);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
      document.documentElement.dataset.colorblind = String(settings.colorblind);
      document.documentElement.dataset.reducedMotion = String(settings.reducedMotion);
      document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#171b18' : '#f5f1e8');
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [settings.theme, settings.colorblind, settings.reducedMotion]);
}
