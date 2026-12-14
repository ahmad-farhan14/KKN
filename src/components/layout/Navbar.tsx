import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ClipboardEdit,
  Cuboid,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Pause,
  Play,
  Recycle,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  X
} from 'lucide-react';
import { useAuth } from '../../services/authContext';
import { useTelemetry } from '../../services/telemetryContext';

const NAV_ITEMS = [
  { to: '/', label: 'Beranda 3D', icon: Cuboid },
  { to: '/dashboard', label: 'Organik 2D', icon: LayoutDashboard },
  { to: '/anorganik', label: 'Anorganik', icon: Recycle },
  { to: '/tren', label: 'Tren', icon: TrendingUp },
  { to: '/petugas', label: 'Input Petugas', icon: ClipboardEdit }
];

export const Navbar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const { isRunning, toggleRunning } = useTelemetry();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Passive threshold listener (re-renders only when crossing 36px — zero scroll jank)
  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 36;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const isOnLogin = location.pathname === '/login';

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    if (location.pathname === '/petugas') {
      navigate('/login', { replace: true });
    }
  };

  return (
    <header
      className={`pointer-events-none fixed inset-x-0 z-50 px-3 transition-[top,padding] duration-300 ease-out motion-reduce:transition-none sm:px-6 ${
        scrolled ? 'top-2.5' : 'top-3.5'
      }`}
    >
      {/* True Floating Glassmorphism Pill Container (Lighter blur on mobile for 60fps over WebGL; full blur on PC) */}
      <div
        className={`pointer-events-auto relative mx-auto flex items-center justify-between rounded-full border border-white/85 ring-1 transition-all duration-300 ease-out motion-reduce:transition-none ${
          scrolled
            ? 'h-12 max-w-[980px] bg-white/92 px-2.5 shadow-[0_14px_38px_rgba(24,34,29,0.12)] ring-forest/15 backdrop-blur-sm sm:h-[50px] sm:px-3 md:bg-white/84 md:backdrop-blur-2xl'
            : 'h-14 max-w-[1160px] bg-white/90 px-3 shadow-[0_10px_30px_rgba(24,34,29,0.07)] ring-forest/10 backdrop-blur-sm sm:h-[60px] sm:px-4 md:bg-white/70 md:backdrop-blur-xl'
        }`}
      >
        {/* Top Specular Glass Rim Reflection */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent"
        />

        {/* Left Brand Monogram */}
        <Link
          to="/"
          className="group flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 focus-visible:outline-forest"
          aria-label="Beranda Komposter Pintar"
        >
          <span
            className={`flex shrink-0 items-center justify-center rounded-full bg-forest text-white shadow-sm transition-all duration-300 group-hover:scale-105 motion-reduce:transition-none ${
              scrolled ? 'h-8 w-8' : 'h-9 w-9'
            }`}
          >
            <span className="font-serif text-sm font-bold tracking-tight">KP</span>
          </span>

          <div className="leading-tight">
            <span
              className={`block font-serif font-semibold tracking-tight text-ink transition-all duration-300 group-hover:text-forest motion-reduce:transition-none ${
                scrolled ? 'text-sm sm:text-[15px]' : 'text-base sm:text-[17px]'
              }`}
            >
              Komposter<span className="italic font-normal text-forest">Pintar</span>
            </span>
            <span
              className={`hidden overflow-hidden font-mono text-[9.5px] uppercase tracking-[0.18em] text-ink-muted transition-all duration-300 motion-reduce:transition-none sm:block lg:hidden xl:block ${
                scrolled ? 'max-h-0 opacity-0' : 'max-h-4 opacity-100'
              }`}
            >
              MONITORING ORGANIK
            </span>
          </div>
        </Link>

        {/* Center Segmented Floating Pill Navigation */}
        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-1 rounded-full border border-forest/10 bg-forest-mist/60 p-1 backdrop-blur-md transition-all duration-300 motion-reduce:transition-none lg:flex"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              location.pathname === item.to ||
              (item.to === '/petugas' && location.pathname === '/login');
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={location.pathname === item.to ? 'page' : undefined}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-full font-sans text-xs font-medium transition-all duration-200 ${
                  scrolled ? 'min-h-[34px] px-3 py-1' : 'min-h-[36px] px-3.5 py-1.5'
                } ${
                  active
                    ? 'bg-forest text-white shadow-sm'
                    : 'text-ink-muted hover:bg-white/85 hover:text-ink'
                }`}
              >
                <Icon className="hidden h-3.5 w-3.5 shrink-0 xl:block" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Controls: Simulation Status Pill + Officer Auth CTA */}
        <div className="hidden items-center gap-2 lg:flex">
          <button
            type="button"
            onClick={toggleRunning}
            className={`flex cursor-pointer items-center gap-1.5 rounded-full border border-forest/15 bg-white/80 font-mono text-[10.5px] font-medium tracking-wider text-ink-muted shadow-sm backdrop-blur-md transition-all duration-200 hover:border-forest/45 hover:bg-white hover:text-ink ${
              scrolled ? 'min-h-[34px] px-2.5 py-1' : 'min-h-[38px] px-3 py-1.5'
            }`}
            aria-label={isRunning ? 'Jeda simulator IoT' : 'Jalankan simulator IoT'}
            title={
              isRunning
                ? 'Mode Simulasi berjalan — klik untuk menjeda'
                : 'Mode Simulasi dijeda — klik untuk melanjutkan'
            }
          >
            <span
              className={`h-2 w-2 rounded-full ${isRunning ? 'bg-forest-leaf' : 'bg-ink-subtle'}`}
            />
            <span className="hidden xl:inline">
              {isRunning ? 'SIMULASI' : 'DIJEDA'}
            </span>
            {isRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          </button>

          {isAuthenticated && user ? (
            <div className="flex items-center gap-1.5">
              <Link
                to="/petugas"
                className={`flex items-center gap-1.5 rounded-full bg-forest-deep font-mono text-[10.5px] font-medium tracking-[0.11em] text-white shadow-sm transition-all duration-200 hover:bg-forest ${
                  scrolled ? 'min-h-[34px] px-3 py-1' : 'min-h-[38px] px-3.5 py-1.5'
                }`}
                title={`Masuk sebagai ${user.name}`}
              >
                {user.role === 'admin' ? (
                  <ShieldCheck className="h-3.5 w-3.5 text-forest-tint" />
                ) : (
                  <UserCheck className="h-3.5 w-3.5 text-forest-tint" />
                )}
                <span>{user.role === 'admin' ? 'ADMIN' : 'PETUGAS'}</span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                aria-label="Keluar dari akun petugas"
                title="Keluar"
                className={`flex cursor-pointer items-center justify-center rounded-full border border-red-200 bg-red-50/90 text-red-700 transition-colors hover:bg-red-100 ${
                  scrolled ? 'h-[34px] w-[34px]' : 'h-[38px] w-[38px]'
                }`}
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <Link
              to={isOnLogin ? '/dashboard' : '/login'}
              className={`group flex items-center gap-1.5 whitespace-nowrap rounded-full bg-forest-deep font-mono text-[11px] font-medium tracking-[0.11em] text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-forest active:translate-y-0 ${
                scrolled ? 'min-h-[34px] px-3.5 py-1' : 'min-h-[38px] px-4 py-1.5'
              }`}
            >
              {!isOnLogin && <Lock className="h-3 w-3 text-forest-tint" />}
              <span>{isOnLogin ? 'DASHBOARD' : 'LOGIN PETUGAS'}</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>

        {/* Mobile Circular Touch Trigger (Maintains >= 44px touch target even when shrunk!) */}
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-forest/15 bg-white/85 text-ink shadow-sm transition-colors hover:bg-white lg:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Floating Frosted Glass Mobile Drawer */}
      {menuOpen && (
        <div className="pointer-events-auto mx-auto mt-2 max-w-[1080px] rounded-3xl border border-white/85 bg-white/95 p-3 shadow-[0_16px_40px_rgba(24,34,29,0.13)] ring-1 ring-forest/10 backdrop-blur-md lg:hidden">
          <div className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const active = location.pathname === item.to;
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={`flex min-h-[44px] items-center justify-between rounded-full px-4 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-forest text-white shadow-sm'
                      : 'text-ink-muted hover:bg-forest-mist/70 hover:text-ink'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              );
            })}

            {isAuthenticated && user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="mt-1 flex min-h-[44px] cursor-pointer items-center justify-between rounded-full border border-red-200 bg-red-50 px-4 font-mono text-xs font-medium text-red-800"
              >
                <span className="flex items-center gap-2">
                  {user.role === 'admin' ? (
                    <ShieldCheck className="h-4 w-4" />
                  ) : (
                    <UserCheck className="h-4 w-4" />
                  )}
                  Keluar ({user.role.toUpperCase()})
                </span>
                <LogOut className="h-4 w-4" />
              </button>
            ) : (
              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="mt-1 flex min-h-[44px] items-center justify-between rounded-full bg-forest-deep px-4 font-mono text-xs font-medium tracking-wider text-white"
              >
                <span className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-forest-tint" />
                  LOGIN ADMIN / PETUGAS
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}

            <button
              type="button"
              onClick={toggleRunning}
              className="mt-1 flex min-h-[44px] cursor-pointer items-center justify-between rounded-full border border-forest/15 bg-ivory/95 px-4 font-mono text-xs text-ink"
            >
              <span className="flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${isRunning ? 'bg-forest-leaf' : 'bg-ink-subtle'}`}
                />
                {isRunning ? 'Mode Simulasi: Aktif' : 'Mode Simulasi: Dijeda'}
              </span>
              {isRunning ? (
                <Pause className="h-4 w-4 text-forest" />
              ) : (
                <Play className="h-4 w-4 text-forest" />
              )}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
