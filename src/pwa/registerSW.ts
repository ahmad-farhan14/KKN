/** Registers the service worker (production only) and reports when an update is waiting. */
export function registerSW(onUpdate: (apply: () => void) => void): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

  const start = () => {
    // On the very first visit the worker claims the page; that must not trigger a reload.
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((reg) => {
        const announce = (worker: ServiceWorker) =>
          onUpdate(() => worker.postMessage({ type: 'SKIP_WAITING' }));

        // An update that finished installing before this page loaded.
        if (reg.waiting && navigator.serviceWorker.controller) announce(reg.waiting);

        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) announce(nw);
          });
        });

        // Look for a new version when the app returns to the foreground.
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') reg.update().catch(() => undefined);
        });
      })
      .catch(() => undefined);

    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloading || !hadController) return;
      reloading = true;
      window.location.reload();
    });
  };

  // The effect that calls this can run after `load` has already fired.
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
}
