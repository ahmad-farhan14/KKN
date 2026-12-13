import React, { Suspense, lazy, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Activity, ArrowRight, Cpu, Cuboid, Scale, TrendingUp } from 'lucide-react';
import { useTelemetry } from '../services/telemetryContext';
import { CAPACITY_STATUS_LABELS } from '../types/telemetry';
import type { CapacityStatus } from '../types/telemetry';
import { BlueprintDecor } from '../components/layout/BlueprintDecor';

// The Three.js bundle is only downloaded after the user explicitly presses "Tampilkan 3D".
const Home3DPage = lazy(() =>
  import('./Home3DPage').then((mod) => ({ default: mod.Home3DPage }))
);

function getStatusDotClass(status: CapacityStatus): string {
  if (status === 'tersedia') return 'bg-emerald-600';
  if (status === 'hampir_penuh') return 'bg-amber-600';
  if (status === 'penuh') return 'bg-red-600';
  return 'bg-ink-subtle';
}

/** Best-effort hint only; never blocks the user from choosing 3D. */
function looksLowEndDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  return (
    (nav.hardwareConcurrency ?? 8) <= 4 ||
    (nav.deviceMemory ?? 8) <= 4 ||
    nav.connection?.saveData === true
  );
}

const Fallback3D: React.FC = () => (
  <div className="architectural-canvas flex min-h-screen items-center justify-center pt-20">
    <div className="rounded-2xl border border-white/80 bg-white/80 px-5 py-3 font-mono text-xs text-ink-muted shadow-sm backdrop-blur-md">
      Memuat tampilan 3D arsitektural...
    </div>
  </div>
);

export const HomePage: React.FC = () => {
  const { penampunganBays, selectedBay, selectedBayNumber, selectBay } = useTelemetry();
  const [searchParams, setSearchParams] = useSearchParams();
  // 3D stays off by default; it opens only on button press or an explicit ?3d=1 link.
  const [show3D, setShow3D] = useState<boolean>(() => searchParams.get('3d') === '1');
  const lowEnd = React.useMemo(looksLowEndDevice, []);

  if (show3D) {
    return (
      <Suspense fallback={<Fallback3D />}>
        <Home3DPage
          onExit3D={() => {
            setShow3D(false);
            if (searchParams.has('3d')) setSearchParams({}, { replace: true });
            window.scrollTo({ top: 0 });
          }}
        />
      </Suspense>
    );
  }

  return (
    <main className="relative bg-canvas text-ink">
      <section className="architectural-canvas relative overflow-hidden pb-14 pt-28 sm:pt-32">
        <BlueprintDecor />
        <div className="relative z-10 mx-auto grid max-w-[1440px] items-center gap-10 px-5 sm:px-8 lg:grid-cols-2 lg:px-12">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="h-[1px] w-4 bg-forest" />
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-forest">
                PENAMPUNGAN_ORGANIK · MODE RINGAN
              </span>
            </div>
            <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl">
              Komposter Pintar KKN
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-muted sm:text-base">
              Pantau berat, ketinggian, dan kapasitas 6 bilik komposter serta titik lingkungan
              warga secara langsung. Halaman ini sengaja dibuat ringan tanpa 3D agar lancar di
              semua perangkat.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/dashboard"
                className="flex min-h-[44px] items-center gap-2 rounded-xl bg-forest-deep px-5 py-2.5 font-mono text-xs tracking-[0.14em] text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-forest"
              >
                <span>BUKA DASHBOARD</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setShow3D(true)}
                className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-forest/35 bg-white px-5 py-2.5 font-mono text-xs tracking-[0.14em] text-forest transition-all duration-200 hover:-translate-y-0.5 hover:bg-forest-mist"
              >
                <Cuboid className="h-3.5 w-3.5" />
                <span>TAMPILKAN 3D</span>
              </button>
            </div>
            <p className="mt-3 max-w-md font-mono text-[11px] leading-relaxed text-ink-muted">
              {lowEnd
                ? 'Perangkat Anda tampak terbatas — 3D mungkin terasa berat. Anda bisa kembali ke mode ringan kapan saja.'
                : '3D bersifat opsional dan baru diunduh (± 200 kB) saat tombol ditekan.'}
            </p>
          </div>

          <div className="bracket-box rounded-2xl bg-white/90 p-3 shadow-sm">
            <div className="bracket-inner">
              <img
                src="/images/komposter-isometric.jpg"
                alt="Ilustrasi isometrik bak komposter 6 bilik"
                width={1376}
                height={768}
                decoding="async"
                className="h-auto w-full rounded-xl object-cover"
              />
            </div>
          </div>
        </div>

        <div className="relative z-10 mx-auto mt-10 max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-ink-muted">
              <Activity className="h-4 w-4 text-forest" />
              RINGKASAN 6 BILIK PENAMPUNGAN (MODE SIMULASI)
            </span>
            <span className="font-mono text-[11px] text-ink-muted">
              Bilik terpilih: #{selectedBay.bay_number} · {selectedBay.weight_kg.toFixed(1)} kg ·{' '}
              {selectedBay.capacity_percent.toFixed(0)}%
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
            {penampunganBays.map((b) => {
              const selected = b.bay_number === selectedBayNumber;
              return (
                <button
                  key={b.device_code}
                  type="button"
                  onClick={() => selectBay(b.bay_number ?? 1)}
                  aria-pressed={selected}
                  className={`cursor-pointer rounded-xl border p-3.5 text-left transition-all duration-200 hover:-translate-y-0.5 ${
                    selected
                      ? 'border-forest bg-forest-mist/90 shadow-sm'
                      : 'border-blueprint bg-white hover:border-forest/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-ink">
                      BILIK #{b.bay_number}
                    </span>
                    <span className={`h-2 w-2 rounded-full ${getStatusDotClass(b.capacity_status)}`} />
                  </div>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-forest">
                    {CAPACITY_STATUS_LABELS[b.capacity_status]}
                  </p>
                  <div className="mt-3 flex items-baseline justify-between border-t border-blueprint/70 pt-2 font-mono text-xs tabular-nums">
                    <span className="font-semibold text-ink">{b.weight_kg.toFixed(1)} kg</span>
                    <span className="font-semibold text-forest">{b.capacity_percent.toFixed(0)}%</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-t border-blueprint bg-ivory/75 py-16">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-6 px-5 sm:px-8 md:grid-cols-3 lg:px-12">
          {[
            {
              icon: Scale,
              title: 'Pantau berat dan ketinggian isi',
              body: 'Mencatat berat sampah organik (kg) serta tinggi tumpukan (cm) yang dikonversi menjadi persentase kapasitas bagi masyarakat.'
            },
            {
              icon: TrendingUp,
              title: 'Pisahkan sumber warga dan penampungan',
              body: 'Data 6 bilik Tempat Penampungan dan 3 titik Lingkungan Warga ditampilkan terpisah lengkap dengan waktu pembaruan terakhir.'
            },
            {
              icon: Cpu,
              title: 'Siap integrasi MySQL dan Laravel API',
              body: 'Format JSON payload selaras dengan skema MySQL (2.03) dan siap menerima kiriman HTTP POST dari perangkat ESP32 tim Elektro.'
            }
          ].map(({ icon: Icon, title, body }) => (
            <article key={title} className="bracket-box bg-white p-6">
              <div className="bracket-inner">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blueprint bg-forest-mist text-forest">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-serif text-xl font-semibold text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{body}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <footer className="border-t border-blueprint bg-canvas py-8">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-4 px-5 font-mono text-xs text-ink-muted sm:flex-row sm:items-center sm:px-8 lg:px-12">
          <span>Proyek KKN — Monitoring IoT Sampah Organik (6 Bilik + Lingkungan Warga)</span>
          <div className="flex items-center gap-6">
            <Link to="/dashboard" className="transition-colors hover:text-forest">
              DASHBOARD 2D
            </Link>
            <Link to="/petugas" className="transition-colors hover:text-forest">
              INPUT PETUGAS
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
};
