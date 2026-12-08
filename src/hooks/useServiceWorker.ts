import { useCallback, useEffect, useRef, useState } from 'react';

export interface ServiceWorkerState {
  supported: boolean;
  offlineReady: boolean;
  updateAvailable: boolean;
  online: boolean;
  applyUpdate: () => void;
}

export function useServiceWorker(): ServiceWorkerState {
  const supported = 'serviceWorker' in navigator;
  const [offlineReady, setOfflineReady] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [online, setOnline] = useState(() => navigator.onLine);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const requestedUpdate = useRef(false);

  const applyUpdate = useCallback(() => {
    const registration = registrationRef.current;
    if (registration?.waiting) {
      requestedUpdate.current = true;
      registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
  }, []);

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!supported || !import.meta.env.PROD) return;
    let cancelled = false;
    const register = async () => {
      try {
        const registration = await navigator.serviceWorker.register(new URL('sw.js', document.baseURI), {
          scope: new URL('.', document.baseURI).pathname,
        });
        if (cancelled) return;
        registrationRef.current = registration;
        if (registration.waiting) setUpdateAvailable(true);

        const track = () => {
          const worker = registration.installing;
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              setUpdateAvailable(true);
            }
          });
        };
        track();
        registration.addEventListener('updatefound', track);
        await navigator.serviceWorker.ready;
        if (!cancelled) setOfflineReady(true);
      } catch {
        // The game remains fully playable online if registration is blocked.
      }
    };
    void register();

    const handleControllerChange = () => {
      if (requestedUpdate.current) window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
    return () => {
      cancelled = true;
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
    };
  }, [supported]);

  return { supported, offlineReady, updateAvailable, online, applyUpdate };
}
