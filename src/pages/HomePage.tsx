import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowDown,
  ArrowRight,
  Box,
  Cpu,
  Droplets,
  Eye,
  Fan,
  Layers,
  Scale,
  TrendingUp,
  Zap
} from 'lucide-react';
import { useTelemetry } from '../services/telemetryContext';
import { CAPACITY_STATUS_LABELS, SCENARIO_PRESETS } from '../types/telemetry';
import type { CapacityStatus } from '../types/telemetry';
import { LowFpsAlert } from '../components/layout/LowFpsAlert';
import { MOBILE_3D_STRATEGY, MOBILE_QUERY } from '../config/performance';

// Three.js is only downloaded when the 3D scene is actually shown (never in Mode Ringan).
const ScrollSceneCanvas = lazy(() =>
  import('../components/three/ScrollSceneCanvas').then((mod) => ({ default: mod.ScrollSceneCanvas }))
);

function isMobileViewport(): boolean {
  return typeof window !== 'undefined' && window.matchMedia(MOBILE_QUERY).matches;
}
import { SCROLL_STAGES, sampleMotion } from '../components/three/motionConfig';
import { BlueprintDecor } from '../components/layout/BlueprintDecor';

function formatClockWib(date: Date): string {
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
}

function getStatusDotClass(status: CapacityStatus): string {
  if (status === 'tersedia') return 'bg-emerald-600';
  if (status === 'hampir_penuh') return 'bg-amber-600';
  if (status === 'penuh') return 'bg-red-600';
  return 'bg-ink-subtle';
}

export const HomePage: React.FC = () => {
  const { penampunganBays, selectedBay, selectedBayNumber, selectBay, triggerScenario, toggleActuator } =
    useTelemetry();

  // Keep the 3D homepage bay selector focused on 6 bays (Blok A #1-#6) so mobile & hero stay uncluttered;
  // full 12 bays (Blok A & B) are managed on Dashboard 2D and Input Petugas.
  const showcaseBays = useMemo(() => penampunganBays.slice(0, 6), [penampunganBays]);

  const trackRef = useRef<HTMLDivElement>(null);
  const scrollProgressRef = useRef<number>(0);

  const [uiProgress, setUiProgress] = useState<number>(0);
  const [showSketchEdges, setShowSketchEdges] = useState<boolean>(true);
  const [xrayEnabled, setXrayEnabled] = useState<boolean>(true);
  const [activePin, setActivePin] = useState<string | null>(null);
  // 'light-first': phones start in Mode Ringan right away. 'fps-alert': phones start in 3D.
  const [mobileLightMode, setMobileLightMode] = useState<boolean>(
    () => MOBILE_3D_STRATEGY === 'light-first' && isMobileViewport()
  );
  const [isSmallScreen, setIsSmallScreen] = useState<boolean>(isMobileViewport);
  const [lowFps, setLowFps] = useState<number | null>(null);
  const lowFpsAskedRef = useRef<boolean>(false); // ask at most once per visit
  const [clockText, setClockText] = useState<string>(() => formatClockWib(new Date()));

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    const onChange = (e: MediaQueryListEvent) => setIsSmallScreen(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const useLight2D = isSmallScreen && mobileLightMode;

  // fps-alert strategy: only watch the frame rate on phones, only while 3D is showing, only once.
  const watchFps = MOBILE_3D_STRATEGY === 'fps-alert' && isSmallScreen && !useLight2D;
  const handleLowFps = useCallback((fps: number) => {
    if (lowFpsAskedRef.current) return;
    lowFpsAskedRef.current = true;
    setLowFps(fps);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setClockText(formatClockWib(new Date())), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let rafId = 0;
    const syncScroll = () => {
      rafId = 0;
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const raw = Math.min(1, Math.max(0, -rect.top / scrollable));
      scrollProgressRef.current = raw;
      setUiProgress((prev) => (Math.abs(prev - raw) > 0.004 ? raw : prev));
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncScroll);
    };

    syncScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const jumpToScroll = useCallback((targetRatio: number) => {
    const el = trackRef.current;
    if (!el) return;
    const top = el.offsetTop + targetRatio * Math.max(0, el.offsetHeight - window.innerHeight);
    window.scrollTo({ top, behavior: 'smooth' });
  }, []);

  const sampled = useMemo(() => sampleMotion(uiProgress, xrayEnabled), [uiProgress, xrayEnabled]);
  const currentStage = SCROLL_STAGES[sampled.stageIndex] ?? SCROLL_STAGES[0];

  const heroOverlayOpacity = useLight2D ? 1 : Math.max(0, Math.min(1, 1 - (uiProgress - 0.1) / 0.14));
  const detailOverlayOpacity = useLight2D ? 0 : Math.max(0, Math.min(1, (uiProgress - 0.2) / 0.12));
  const showSimulatorCard = !useLight2D && uiProgress >= 0.66;

  return (
    <main className="relative bg-canvas text-ink">
      {/* =================================================================== */}
      {/* SECTION 1: STICKY 3D ARCHITECTURAL SCROLL-TO-ZOOM SHOWCASE (440vh)  */}
      {/* =================================================================== */}
      <section
        ref={trackRef}
        aria-label="Presentasi 3D Interaktif Komposter Pintar"
        className={`relative w-full ${useLight2D ? 'min-h-screen' : 'h-[440vh]'}`}
      >
        <div className="architectural-canvas sticky top-0 h-screen w-full overflow-hidden pt-20">
          <BlueprintDecor />

          {/* Centered Persistent Three.js SketchUp Maquette Canvas (or 0-WebGL 2D Fallback on Mobile Light Mode) */}
          <div className="absolute inset-0 z-10 pt-16">
            {useLight2D ? (
              <div className="flex h-full w-full items-center justify-center px-4 pb-24 pt-24">
                <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-forest/15 bg-[#e6efe6] shadow-md">
                  <img
                    src="/images/komposter-isometric.jpg"
                    alt="Ilustrasi isometrik bak komposter organik 6 bilik"
                    className="h-52 w-full object-cover object-center"
                  />
                  <div className="flex items-center justify-between border-t border-forest/10 bg-white/95 px-3.5 py-2 font-mono text-[11px]">
                    <span className="text-ink-muted">MODE RINGAN 2D (0% GPU)</span>
                    <span className="font-semibold text-forest">
                      {selectedBay.height_cm.toFixed(0)}/{selectedBay.max_height_cm} cm
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <Suspense
                fallback={
                  <div className="flex h-full w-full items-center justify-center">
                    <div className="rounded-2xl border border-white/80 bg-white/80 px-4 py-2 font-mono text-xs text-ink-muted shadow-sm backdrop-blur-md">
                      Memuat 3D...
                    </div>
                  </div>
                }
              >
                <ScrollSceneCanvas
                  bay={selectedBay}
                  scrollProgressRef={scrollProgressRef}
                  pinsOpacity={sampled.pinsOpacity}
                  dimsOpacity={sampled.dimsOpacity}
                  showSketchEdges={showSketchEdges}
                  xrayEnabled={xrayEnabled}
                  activePin={activePin}
                  onSelectPin={setActivePin}
                  onLowFps={watchFps ? handleLowFps : undefined}
                />
              </Suspense>
            )}
          </div>

          {/* STAGE 1 OVERLAY: Clean 3-Zone Mobile Layout + Desktop Ref #4 Layout */}
          <div
            style={{
              opacity: heroOverlayOpacity,
              pointerEvents: heroOverlayOpacity > 0.15 ? 'auto' : 'none'
            }}
            className="pointer-events-none absolute inset-0 z-20 mx-auto flex max-w-[1440px] flex-col justify-between px-4 pb-5 pt-20 transition-opacity duration-200 sm:px-8 sm:pb-8 sm:pt-24 lg:px-12"
          >
            {/* === MOBILE / TABLET (< lg): TOP ZONE (Clean Header + Compact Live Strip, Zero 3D Overlap!) === */}
            <div className="pointer-events-auto hero-enter flex flex-col gap-2.5 lg:hidden">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <div className="mb-1 flex items-center gap-2">
                    <span className="h-[1px] w-4 bg-forest" />
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-forest">
                      PENAMPUNGAN_ORGANIK
                    </span>
                  </div>
                  <h1 className="font-serif text-[32px] font-semibold leading-[0.95] tracking-tight text-ink sm:text-4xl">
                    KOMPOSTER <span className="italic font-normal text-forest">PINTAR</span>
                  </h1>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileLightMode((v) => !v)}
                  aria-pressed={mobileLightMode}
                  className={`flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold shadow-sm transition-colors ${
                    mobileLightMode
                      ? 'border-forest bg-forest text-white'
                      : 'border-forest/25 bg-white/92 text-forest hover:bg-forest-mist'
                  }`}
                  title="Beralih ke gambar 2D ringan jika HP terasa lambat"
                >
                  <Zap className="h-3 w-3" />
                  <span>{mobileLightMode ? 'AKTIFKAN 3D' : 'MODE RINGAN'}</span>
                </button>
              </div>

              {/* Compact Light-Blur Live Telemetry Strip for Mobile */}
              <div className="flex items-center justify-between gap-2 rounded-xl border border-white/80 bg-white/92 px-3 py-2 shadow-sm ring-1 ring-forest/10 backdrop-blur-sm">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`h-2 w-2 rounded-full ${getStatusDotClass(selectedBay.capacity_status)}`}
                  />
                  <span className="font-mono text-[11px] font-semibold text-ink">
                    Bilik #{selectedBay.bay_number}
                  </span>
                  <span className="font-mono text-[10px] text-forest">
                    · {CAPACITY_STATUS_LABELS[selectedBay.capacity_status]}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 font-mono text-[11px] tabular-nums">
                  <span className="font-semibold text-ink">{selectedBay.weight_kg.toFixed(1)} kg</span>
                  <span className="text-ink-subtle">|</span>
                  <span className="font-semibold text-forest">
                    {selectedBay.capacity_percent.toFixed(0)}%
                  </span>
                </div>
              </div>
            </div>

            {/* === DESKTOP (>= lg): Reference #4 Three-Column Editorial Framing === */}
            <div className="my-auto hidden grid-cols-12 items-center gap-6 lg:grid">
              {/* Left Column — Editorial Serif Display Headline */}
              <div className="pointer-events-auto hero-enter col-span-4">
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="h-[1px] w-6 bg-forest" />
                  <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-forest">
                    PENAMPUNGAN_ORGANIK
                  </span>
                </div>

                <h1 className="font-serif text-5xl font-semibold leading-[0.95] tracking-tight text-ink xl:text-[62px]">
                  <span className="block">KOMPOSTER</span>
                  <span className="mt-1 block italic font-normal text-forest">PINTAR</span>
                </h1>

                <div className="mt-5 max-w-xs space-y-1.5 border-l border-forest/30 pl-3.5 font-mono text-[11px] leading-relaxed tracking-wider text-ink-muted">
                  <p className="font-semibold text-ink">6 BILIK PENAMPUNGAN + 3 TITIK WARGA</p>
                  <p>• MONITORING BERAT (KG) &amp; KETINGGIAN (%)</p>
                  <p>• DIGITAL TWIN 3D + DASHBOARD MASYARAKAT</p>
                </div>

                {/* Bay Selector Strip (Desktop) */}
                <div className="mt-6">
                  <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
                    PILIH BILIK PENAMPUNGAN ({selectedBay.device_code})
                  </p>
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Pilih bilik komposter">
                    {showcaseBays.map((b) => {
                      const active = b.bay_number === selectedBayNumber;
                      return (
                        <button
                          key={b.device_code}
                          type="button"
                          onClick={() => selectBay(b.bay_number ?? 1)}
                          className={`flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-all duration-200 ${
                            active
                              ? 'border-forest bg-forest text-white shadow-sm'
                              : 'border-white/75 bg-white/75 text-ink-muted backdrop-blur-md hover:border-forest/50 hover:bg-white hover:text-ink'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              active ? 'bg-forest-tint' : getStatusDotClass(b.capacity_status)
                            }`}
                          />
                          <span>#{b.bay_number}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Center Spacer */}
              <div className="col-span-4" />

              {/* Right Column — Frosted Corner-Bracket Telemetry Panel (PRD Aligned!) */}
              <div className="pointer-events-auto hero-enter-delay-1 col-span-4 flex justify-end">
                <div className="bracket-box w-full max-w-[300px] rounded-sm bg-white/75 shadow-[0_8px_28px_rgba(24,34,29,0.06)] backdrop-blur-md">
                  <div className="bracket-inner p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted">
                          {selectedBay.device_code}
                        </p>
                        <p className="mt-1 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-ink">
                          {CAPACITY_STATUS_LABELS[selectedBay.capacity_status]}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-forest">
                          Tempat Penampungan
                        </p>
                      </div>
                      <span
                        className={`mt-1 h-2.5 w-2.5 rounded-full ${getStatusDotClass(
                          selectedBay.capacity_status
                        )}`}
                        title={CAPACITY_STATUS_LABELS[selectedBay.capacity_status]}
                      />
                    </div>

                    <div className="my-4 flex items-center justify-between border-y border-blueprint py-2.5 font-mono text-[11px]">
                      <span className="tracking-[0.14em] text-ink-muted">PEMBARUAN WIB</span>
                      <span className="font-semibold tabular-nums text-ink">{clockText}</span>
                    </div>

                    <div>
                      <p className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted">
                        DATA UTAMA (SIMULASI)
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <p className="font-mono text-[10px] uppercase text-ink-muted">BERAT</p>
                          <p className="mt-0.5 font-serif text-xl font-semibold tabular-nums text-ink">
                            {selectedBay.weight_kg.toFixed(1)}
                            <span className="ml-0.5 font-mono text-[10px] font-normal text-ink-muted">
                              kg
                            </span>
                          </p>
                        </div>
                        <div>
                          <p className="font-mono text-[10px] uppercase text-ink-muted">TINGGI</p>
                          <p className="mt-0.5 font-serif text-xl font-semibold tabular-nums text-ink">
                            {selectedBay.height_cm.toFixed(0)}
                            <span className="ml-0.5 font-mono text-[10px] font-normal text-ink-muted">
                              cm
                            </span>
                          </p>
                        </div>
                        <div>
                          <p className="font-mono text-[10px] uppercase text-ink-muted">ISI</p>
                          <p className="mt-0.5 font-serif text-xl font-semibold tabular-nums text-forest">
                            {selectedBay.capacity_percent.toFixed(0)}%
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* === BOTTOM ZONE: Mobile Bay Dock + CTA + SCROLL TO ZOOM IN === */}
            <div className="hero-enter-delay-2 flex flex-col items-center justify-between gap-2.5 sm:flex-row sm:items-end">
              <div className="pointer-events-auto hidden items-center gap-2 font-mono text-[11px] tracking-wider text-ink-muted lg:flex">
                <Box className="h-3.5 w-3.5 text-forest" />
                <span>GESER MODEL 3D UNTUK INTIP SUDUT</span>
              </div>

              <div className="pointer-events-auto flex w-full flex-col items-center gap-2.5 lg:w-auto">
                {/* Mobile Bay Selector Pills docked cleanly below 3D (Zero overlap!) */}
                <div
                  className="grid w-full max-w-sm grid-cols-6 gap-1.5 rounded-xl border border-white/80 bg-white/92 p-1.5 shadow-sm ring-1 ring-forest/10 backdrop-blur-sm lg:hidden"
                  role="group"
                  aria-label="Pilih bilik komposter mobile"
                >
                  {showcaseBays.map((b) => {
                    const active = b.bay_number === selectedBayNumber;
                    return (
                      <button
                        key={b.device_code}
                        type="button"
                        onClick={() => selectBay(b.bay_number ?? 1)}
                        className={`flex min-h-[36px] cursor-pointer items-center justify-center gap-1 rounded-lg font-mono text-[11px] transition-all ${
                          active
                            ? 'bg-forest font-semibold text-white shadow-sm'
                            : 'text-ink-muted hover:bg-forest-mist/70 hover:text-ink'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            active ? 'bg-forest-tint' : getStatusDotClass(b.capacity_status)
                          }`}
                        />
                        <span>#{b.bay_number}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid w-full max-w-sm grid-cols-2 gap-2 lg:flex lg:w-auto lg:max-w-none lg:items-center lg:gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (useLight2D) {
                        setMobileLightMode(false);
                      } else {
                        jumpToScroll(0.38);
                      }
                    }}
                    className="group flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-forest-deep px-4 py-2.5 font-mono text-[11px] font-medium tracking-[0.12em] text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-forest active:translate-y-0 sm:px-5 sm:text-xs"
                  >
                    <span>{useLight2D ? 'AKTIFKAN 3D' : 'BUKA ISI IOT'}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </button>
                  <Link
                    to="/dashboard"
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-forest/30 bg-white/92 px-4 py-2.5 font-mono text-[11px] font-medium tracking-[0.1em] text-forest backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-forest hover:bg-white sm:bg-white/88 sm:text-xs sm:backdrop-blur-md"
                  >
                    <span>DASHBOARD 2D</span>
                  </Link>
                </div>

                {!useLight2D && (
                  <button
                    type="button"
                    onClick={() => jumpToScroll(0.38)}
                    className="flex cursor-pointer items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.22em] text-ink-muted transition-colors hover:text-forest"
                  >
                    <ArrowDown className="h-3 w-3" />
                    <span>SCROLL TO ZOOM IN</span>
                  </button>
                )}
              </div>

              <div className="pointer-events-auto hidden items-center gap-4 font-mono text-[11px] tracking-[0.14em] text-ink-muted lg:flex">
                <span>120 × 95 CM</span>
                <span>·</span>
                <span>20 ROSTER</span>
              </div>
            </div>
          </div>

          {/* STAGES 2–5 OVERLAY: Frosted Glass Architectural Motion Inspector */}
          <div
            style={{
              opacity: detailOverlayOpacity,
              pointerEvents: detailOverlayOpacity > 0.2 ? 'auto' : 'none'
            }}
            className="pointer-events-none absolute inset-x-0 bottom-3 z-20 mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-2 px-4 transition-opacity duration-200 sm:bottom-5 sm:flex-row sm:items-end sm:gap-3 sm:px-8 lg:px-12"
          >
            <div className="bracket-box pointer-events-auto w-full max-w-md rounded-sm bg-white/92 shadow-[0_10px_30px_rgba(24,34,29,0.08)] backdrop-blur-sm sm:bg-white/84 sm:backdrop-blur-xl">
              <div className="bracket-inner p-3 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blueprint pb-1.5 sm:pb-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-forest px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                      {currentStage.code} / 05
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-forest sm:text-[11px]">
                      {currentStage.label}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] tabular-nums text-ink-muted sm:text-[11px]">
                    ISI {selectedBay.capacity_percent.toFixed(0)}% · TUTUP {Math.round(sampled.lidDeg)}°
                  </span>
                </div>

                <h2 className="mt-2 font-serif text-lg font-semibold text-ink sm:mt-2.5 sm:text-xl">
                  {currentStage.title}
                </h2>
                <p
                  className={`mt-1 text-xs leading-relaxed text-ink-muted ${
                    showSimulatorCard ? 'hidden sm:block' : 'block'
                  }`}
                >
                  {currentStage.summary}
                </p>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-blueprint pt-2 sm:mt-3 sm:gap-2 sm:pt-2.5">
                  <button
                    type="button"
                    onClick={() => setShowSketchEdges((v) => !v)}
                    className={`flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[10px] transition-colors sm:text-[11px] ${
                      showSketchEdges
                        ? 'border-forest bg-forest-mist text-forest'
                        : 'border-blueprint bg-white text-ink-muted'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>Garis SketchUp</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setXrayEnabled((v) => !v)}
                    className={`flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[10px] transition-colors sm:text-[11px] ${
                      xrayEnabled
                        ? 'border-forest bg-forest-mist text-forest'
                        : 'border-blueprint bg-white text-ink-muted'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Kaca Buram X-Ray</span>
                  </button>

                  {uiProgress >= 0.9 && (
                    <Link
                      to="/dashboard"
                      className="ml-auto flex min-h-[34px] items-center gap-1.5 rounded-lg bg-forest-deep px-3 py-1 font-mono text-[11px] text-white transition-colors hover:bg-forest"
                    >
                      <span>Buka Dashboard</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              </div>
            </div>

            {showSimulatorCard && (
              <div className="bracket-box pointer-events-auto w-full max-w-sm rounded-sm bg-white/92 shadow-[0_10px_30px_rgba(24,34,29,0.08)] backdrop-blur-sm sm:bg-white/84 sm:backdrop-blur-xl">
                <div className="bracket-inner p-3 sm:p-4">
                  <div className="flex items-center justify-between border-b border-blueprint pb-2">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-forest">
                      UJI TINGGI &amp; AKTUATOR — BILIK #{selectedBay.bay_number}
                    </span>
                    <span className="font-mono text-[10px] text-ink-muted">KLIK PIN DI 3D</span>
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => toggleActuator('fan_on')}
                      className={`flex min-h-[38px] cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 font-mono text-[11px] transition-colors ${
                        selectedBay.extra_data.fan_on
                          ? 'border-emerald-700 bg-emerald-50 font-semibold text-emerald-800'
                          : 'border-blueprint bg-white text-ink-muted hover:border-forest/50'
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <Fan
                          className={`h-3.5 w-3.5 ${selectedBay.extra_data.fan_on ? 'animate-spin' : ''}`}
                        />
                        Kipas
                      </span>
                      <span>{selectedBay.extra_data.fan_on ? 'ON' : 'OFF'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleActuator('pump_on')}
                      className={`flex min-h-[38px] cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 font-mono text-[11px] transition-colors ${
                        selectedBay.extra_data.pump_on
                          ? 'border-sky-700 bg-sky-50 font-semibold text-sky-800'
                          : 'border-blueprint bg-white text-ink-muted hover:border-forest/50'
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <Droplets className="h-3.5 w-3.5" />
                        Nozzle EM4
                      </span>
                      <span>{selectedBay.extra_data.pump_on ? 'ON' : 'OFF'}</span>
                    </button>
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {SCENARIO_PRESETS.map((sc) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => triggerScenario(sc.id)}
                        className="min-h-[30px] cursor-pointer rounded-lg border border-blueprint bg-ivory px-2.5 py-1 font-mono text-[10px] text-ink transition-colors hover:border-forest hover:bg-forest-mist hover:text-forest"
                      >
                        {sc.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT-EDGE VERTICAL STAGE RAIL */}
          <nav
            aria-label="Tahap animasi 3D"
            className="pointer-events-auto fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-2.5 xl:flex"
          >
            {SCROLL_STAGES.map((st) => {
              const active = st.index === sampled.stageIndex;
              return (
                <button
                  key={st.code}
                  type="button"
                  onClick={() => jumpToScroll(st.scrollTarget)}
                  className="group flex cursor-pointer items-center gap-2 py-0.5"
                  aria-current={active ? 'step' : undefined}
                >
                  <span
                    className={`font-mono text-[10px] uppercase tracking-[0.16em] transition-all duration-200 ${
                      active
                        ? 'font-semibold text-forest opacity-100'
                        : 'text-ink-muted opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    {st.code} {st.label}
                  </span>
                  <span
                    className={`block transition-all duration-200 ${
                      active
                        ? 'h-2.5 w-5 rounded-sm bg-forest'
                        : 'h-2 w-2 rounded-full bg-forest/30 group-hover:bg-forest/70'
                    }`}
                  />
                </button>
              );
            })}
          </nav>
        </div>
      </section>

      {/* =================================================================== */}
      {/* SECTION 2: SYSTEM ARCHITECTURE & LIVE 6-BAY OVERVIEW                */}
      {/* =================================================================== */}
      <section className="border-t border-blueprint bg-ivory/75 py-20 sm:py-24">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col justify-between gap-6 border-b border-blueprint pb-10 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-forest">
                ARSITEKTUR MONITORING ORGANIK · JOB 4.02
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                Satu sistem untuk memantau penampungan dan lingkungan warga.
              </h2>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/dashboard"
                className="flex min-h-[44px] items-center gap-2 rounded-xl bg-forest-deep px-5 py-2.5 font-mono text-xs tracking-[0.14em] text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-forest"
              >
                <span>BUKA DASHBOARD 2D</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/petugas"
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-forest/35 bg-white px-5 py-2.5 font-mono text-xs tracking-[0.14em] text-forest transition-all duration-200 hover:-translate-y-0.5 hover:bg-forest-mist"
              >
                <span>INPUT PETUGAS</span>
              </Link>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            <article className="bracket-box bg-white p-6">
              <div className="bracket-inner">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blueprint bg-forest-mist text-forest">
                  <Scale className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-serif text-xl font-semibold text-ink">
                  Pantau berat dan ketinggian isi
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  Mencatat berat sampah organik (kg) serta tinggi tumpukan (cm) yang dikonversi
                  menjadi persentase kapasitas bagi masyarakat.
                </p>
              </div>
            </article>

            <article className="bracket-box bg-white p-6">
              <div className="bracket-inner">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blueprint bg-forest-mist text-forest">
                  <TrendingUp className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-serif text-xl font-semibold text-ink">
                  Pisahkan sumber warga dan penampungan
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  Data 6 bilik Tempat Penampungan dan 3 titik Lingkungan Warga ditampilkan terpisah
                  lengkap dengan waktu pembaruan terakhir.
                </p>
              </div>
            </article>

            <article className="bracket-box bg-white p-6">
              <div className="bracket-inner">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blueprint bg-forest-mist text-forest">
                  <Cpu className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-serif text-xl font-semibold text-ink">
                  Siap integrasi MySQL dan Laravel API
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  Format JSON payload selaras dengan skema MySQL (2.03) dan siap menerima kiriman
                  HTTP POST dari perangkat ESP32 tim Elektro.
                </p>
              </div>
            </article>
          </div>

          <div className="mt-12">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-ink-muted">
                <Activity className="h-4 w-4 text-forest" />
                RINGKASAN 6 BILIK PENAMPUNGAN (MODE SIMULASI)
              </span>
              <span className="font-mono text-[11px] text-ink-muted">
                Klik bilik untuk melihat tinggi tumpukannya di model 3D atas
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
              {showcaseBays.map((b) => {
                const selected = b.bay_number === selectedBayNumber;
                return (
                  <button
                    key={b.device_code}
                    type="button"
                    onClick={() => {
                      selectBay(b.bay_number ?? 1);
                      jumpToScroll(0.0);
                    }}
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
                      <span
                        className={`h-2 w-2 rounded-full ${getStatusDotClass(b.capacity_status)}`}
                      />
                    </div>
                    <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-forest">
                      {CAPACITY_STATUS_LABELS[b.capacity_status]}
                    </p>
                    <div className="mt-3 flex items-baseline justify-between border-t border-blueprint/70 pt-2 font-mono text-xs tabular-nums">
                      <span className="font-semibold text-ink">{b.weight_kg.toFixed(1)} kg</span>
                      <span className="font-semibold text-forest">
                        {b.capacity_percent.toFixed(0)}%
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-blueprint bg-canvas py-8">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-4 px-5 font-mono text-xs text-ink-muted sm:flex-row sm:items-center sm:px-8 lg:px-12">
          <div className="flex items-center gap-3">
            <span className="font-serif text-base font-semibold text-ink">
              KP<span className="text-forest">.</span>
            </span>
            <span>Proyek KKN — Monitoring IoT Sampah Organik (6 Bilik + Lingkungan Warga)</span>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <Link to="/dashboard" className="transition-colors hover:text-forest">
              ORGANIK 2D
            </Link>
            <Link to="/anorganik" className="transition-colors hover:text-forest">
              ANORGANIK
            </Link>
            <Link to="/petugas" className="transition-colors hover:text-forest">
              INPUT PETUGAS
            </Link>
          </div>
        </div>
      </footer>
      {lowFps !== null && !useLight2D && (
        <LowFpsAlert
          fps={lowFps}
          onSwitchToLight={() => {
            setMobileLightMode(true);
            setLowFps(null);
          }}
          onWait={() => setLowFps(null)}
        />
      )}
    </main>
  );
};
