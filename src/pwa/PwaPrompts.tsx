import React, { useCallback, useEffect, useState } from 'react';
import { Download, RefreshCw, Share, X, PlusSquare } from 'lucide-react';
import { registerSW } from './registerSW';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'kp-install-dismissed-at';
const DISMISS_DAYS = 14;
const SHOW_DELAY_MS = 8000;

function recentlyDismissed(): boolean {
  try {
    const t = Number(localStorage.getItem(DISMISS_KEY));
    return !!t && Date.now() - t < DISMISS_DAYS * 86_400_000;
  } catch {
    return false;
  }
}

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIosSafari(): boolean {
  const ua = navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const webkitOnly = /safari/i.test(ua) && !/crios|fxios|edgios|chrome|android/i.test(ua);
  return ios && webkitOnly;
}

/** Update toast + "install as app" banner (Android/Chrome native prompt, iOS instructions). */
export const PwaPrompts: React.FC = () => {
  const [applyUpdate, setApplyUpdate] = useState<null | (() => void)>(null);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIos, setShowIos] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    registerSW((apply) => setApplyUpdate(() => apply));
  }, []);

  useEffect(() => {
    if (isStandalone() || recentlyDismissed()) return;

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallEvent(null);
      setVisible(false);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);

    if (isIosSafari()) setShowIos(true);

    // Only offer after the person has had time to look around.
    const timer = window.setTimeout(() => setVisible(true), SHOW_DELAY_MS);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      window.clearTimeout(timer);
    };
  }, []);

  const dismiss = useCallback(() => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
    setVisible(false);
    setInstallEvent(null);
    setShowIos(false);
  }, []);

  const install = useCallback(async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    setInstallEvent(null);
    setVisible(false);
    if (choice.outcome === 'dismissed') dismiss();
  }, [installEvent, dismiss]);

  const showInstall = visible && (installEvent || showIos);

  return (
    <>
      {applyUpdate && (
        <div
          role="status"
          className="fixed inset-x-3 bottom-3 z-[80] mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-forest/20 bg-white p-3 shadow-lg sm:left-auto sm:right-4 sm:bottom-4"
        >
          <RefreshCw className="h-5 w-5 shrink-0 text-forest" aria-hidden />
          <p className="flex-1 text-sm text-ink">Versi baru aplikasi tersedia.</p>
          <button
            type="button"
            onClick={applyUpdate}
            className="rounded-full bg-forest px-4 py-1.5 text-sm font-semibold text-white hover:bg-forest-dark"
          >
            Muat ulang
          </button>
        </div>
      )}

      {showInstall && !applyUpdate && (
        <div
          role="dialog"
          aria-label="Pasang aplikasi"
          className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-md rounded-2xl border border-forest/20 bg-white p-4 shadow-lg sm:left-auto sm:right-4 sm:bottom-4"
        >
          <div className="flex items-start gap-3">
            <img src="/icons/icon-192.png" alt="" className="h-11 w-11 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">Pasang Komposter Pintar</p>
              {installEvent ? (
                <p className="mt-0.5 text-xs text-ink-muted">
                  Buka seperti aplikasi dari layar utama, layar penuh, dan tetap bisa dibuka saat sinyal lemah.
                </p>
              ) : (
                <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                  Ketuk <Share className="mx-0.5 inline h-3.5 w-3.5 align-text-bottom" aria-label="Bagikan" />{' '}
                  <b>Bagikan</b>, lalu pilih{' '}
                  <PlusSquare className="mx-0.5 inline h-3.5 w-3.5 align-text-bottom" aria-hidden />{' '}
                  <b>Tambah ke Layar Utama</b>.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Tutup"
              className="-mr-1 -mt-1 rounded-full p-1.5 text-ink-muted hover:bg-forest-mist"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {installEvent && (
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={install}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-forest px-4 py-2 text-sm font-semibold text-white hover:bg-forest-dark"
              >
                <Download className="h-4 w-4" aria-hidden /> Pasang
              </button>
              <button
                type="button"
                onClick={dismiss}
                className="rounded-full border border-forest/20 px-4 py-2 text-sm font-medium text-ink hover:bg-forest-mist"
              >
                Nanti
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
};
