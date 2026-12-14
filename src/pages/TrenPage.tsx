import React, { Suspense, lazy, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Leaf, MapPin, Recycle, TrendingUp } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { OrganikTrenPanel } from '../components/tren/OrganikTrenPanel';
import { AnorganikTrenPanel } from '../components/tren/AnorganikTrenPanel';

// The RT/RW analysis (charts + xlsx data) is the heaviest tab, so it loads only when opened.
const RtRwPanel = lazy(() => import('../components/tren/RtRwPanel').then((m) => ({ default: m.RtRwPanel })));

type TabId = 'organik' | 'anorganik' | 'rtrw';

const TABS: { id: TabId; label: string; hint: string; icon: LucideIcon }[] = [
  { id: 'organik', label: 'Organik', hint: 'Grafik kapasitas dan tren titik komposter', icon: Leaf },
  { id: 'anorganik', label: 'Anorganik', hint: 'Grafik berat sampah anorganik', icon: Recycle },
  { id: 'rtrw', label: 'RT/RW', hint: 'Tren timbulan sampah per RW', icon: MapPin }
];

const isTab = (v: string | null): v is TabId => TABS.some((t) => t.id === v);

export const TrenPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const tab: TabId = isTab(params.get('tab')) ? (params.get('tab') as TabId) : 'organik';
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const select = (id: TabId) => {
    // Each tab keeps its own filters in the URL, so switching tabs starts clean.
    setParams(id === 'organik' ? {} : { tab: id }, { replace: true });
  };

  // Arrow keys / Home / End move between tabs (WAI-ARIA tabs pattern).
  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    let next = -1;
    if (e.key === 'ArrowRight') next = (index + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') next = (index - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = TABS.length - 1;
    if (next < 0) return;
    e.preventDefault();
    select(TABS[next].id);
    tabRefs.current[TABS[next].id]?.focus();
  };

  const active = TABS.find((t) => t.id === tab) ?? TABS[0];

  return (
    <main className="min-h-screen bg-[#F2F6F2] pb-16 pt-24 text-ink sm:pt-28">
      <div className="mx-auto max-w-[1380px] space-y-5 px-4 sm:px-6 lg:px-10">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-forest/15 bg-white px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-forest">
              <TrendingUp className="h-3 w-3" /> Tren
            </span>
            <h1 className="mt-2.5 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Tren &amp; <span className="italic font-normal text-forest">Pemantauan</span>
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted">{active.hint}</p>
          </div>

          <div
            role="tablist"
            aria-label="Jenis tren"
            className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-forest/10 bg-white/80 p-1 shadow-sm"
          >
            {TABS.map((t, i) => {
              const Icon = t.icon;
              const selected = t.id === tab;
              return (
                <button
                  key={t.id}
                  ref={(el) => {
                    tabRefs.current[t.id] = el;
                  }}
                  role="tab"
                  id={`tren-tab-${t.id}`}
                  type="button"
                  aria-selected={selected}
                  aria-controls={`tren-panel-${t.id}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => select(t.id)}
                  onKeyDown={(e) => onKeyDown(e, i)}
                  className={`flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-medium transition-colors ${
                    selected ? 'bg-forest text-white shadow-sm' : 'text-ink-muted hover:bg-forest-mist hover:text-ink'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </header>

        <div role="tabpanel" id={`tren-panel-${tab}`} aria-labelledby={`tren-tab-${tab}`} tabIndex={-1} className="outline-none">
          {tab === 'organik' && <OrganikTrenPanel />}
          {tab === 'anorganik' && <AnorganikTrenPanel />}
          {tab === 'rtrw' && (
            <div>
              <Suspense
                fallback={
                  <div className="flex min-h-[40vh] items-center justify-center font-mono text-xs text-ink-muted">Memuat tren RT/RW...</div>
                }
              >
                <RtRwPanel />
              </Suspense>
            </div>
          )}
        </div>
      </div>
    </main>
  );
};

export default TrenPage;
