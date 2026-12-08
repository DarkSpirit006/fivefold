import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useServiceWorker } from './useServiceWorker';

class FakeWorker extends EventTarget {
  state = 'installed';
  postMessage = vi.fn();
}

function installServiceWorkerMock(registration: ServiceWorkerRegistration) {
  const serviceWorker = Object.assign(new EventTarget(), {
    register: vi.fn().mockResolvedValue(registration),
    ready: Promise.resolve(registration),
    controller: {} as ServiceWorker,
  });
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: serviceWorker });
  return serviceWorker;
}

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  Reflect.deleteProperty(navigator, 'serviceWorker');
});

describe('service worker updates', () => {
  it('detects an update that finished installing before the page checked', async () => {
    vi.stubEnv('PROD', true);
    const waiting = new FakeWorker();
    const registration = Object.assign(new EventTarget(), {
      installing: null,
      waiting,
    }) as unknown as ServiceWorkerRegistration;
    installServiceWorkerMock(registration);

    const { result } = renderHook(() => useServiceWorker());
    await waitFor(() => expect(result.current.updateAvailable).toBe(true));
    result.current.applyUpdate();
    expect(waiting.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
  });

  it('detects an installing worker when it becomes installed', async () => {
    vi.stubEnv('PROD', true);
    const worker = new FakeWorker();
    worker.state = 'installing';
    const registration = Object.assign(new EventTarget(), {
      installing: worker,
      waiting: null,
    }) as unknown as ServiceWorkerRegistration;
    installServiceWorkerMock(registration);

    const { result } = renderHook(() => useServiceWorker());
    await waitFor(() => expect(result.current.offlineReady).toBe(true));
    worker.state = 'installed';
    worker.dispatchEvent(new Event('statechange'));
    await waitFor(() => expect(result.current.updateAvailable).toBe(true));
  });
});
