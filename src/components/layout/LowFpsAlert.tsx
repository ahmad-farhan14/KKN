import React, { useEffect, useRef } from 'react';
import { Gauge, Zap } from 'lucide-react';

interface LowFpsAlertProps {
  fps: number;
  onSwitchToLight: () => void;
  onWait: () => void;
}

/** Non-blocking bottom-sheet prompt shown when the 3D scene runs too slowly on a phone. */
export const LowFpsAlert: React.FC<LowFpsAlertProps> = ({ fps, onSwitchToLight, onWait }) => {
  const primaryRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    primaryRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onWait();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onWait]);

  return (
    <div className="fixed inset-x-0 bottom-0 z-[70] p-3 sm:p-4">
      <div
        role="alertdialog"
        aria-modal="false"
        aria-labelledby="lowfps-title"
        aria-describedby="lowfps-desc"
        className="mx-auto max-w-md rounded-2xl border border-amber-300/70 bg-white p-4 shadow-2xl ring-1 ring-black/5"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <Gauge className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 id="lowfps-title" className="font-serif text-lg font-semibold leading-tight text-ink">
              Tampilan 3D terasa berat
            </h2>
            <p id="lowfps-desc" className="mt-1 text-sm leading-relaxed text-ink-muted">
              Animasi hanya berjalan sekitar <strong className="text-ink">{fps} fps</strong> di perangkat
              ini. Beralih ke Mode Ringan (gambar 2D) agar halaman lebih lancar?
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            ref={primaryRef}
            type="button"
            onClick={onSwitchToLight}
            className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-forest-deep px-3 py-2 font-mono text-xs font-semibold tracking-wider text-white transition-colors hover:bg-forest"
          >
            <Zap className="h-3.5 w-3.5" />
            YA, MODE RINGAN
          </button>
          <button
            type="button"
            onClick={onWait}
            className="min-h-[44px] cursor-pointer rounded-xl border border-blueprint bg-white px-3 py-2 font-mono text-xs font-semibold tracking-wider text-ink-muted transition-colors hover:bg-forest-mist"
          >
            TUNGGU
          </button>
        </div>
      </div>
    </div>
  );
};
