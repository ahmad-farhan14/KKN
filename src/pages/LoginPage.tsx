import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { DEMO_ACCOUNTS, useAuth } from '../services/authContext';
import { BlueprintDecor } from '../components/layout/BlueprintDecor';

interface LoginLocationState {
  from?: string;
}

export const LoginPage: React.FC = () => {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as LoginLocationState | null) ?? null;
  const redirectTarget = state?.from && state.from !== '/login' ? state.from : '/petugas';

  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [authError, setAuthError] = useState<string | null>(null);

  if (isAuthenticated) {
    return <Navigate to={redirectTarget} replace />;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { email?: string; password?: string } = {};

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      nextErrors.email = 'Masukkan alamat email akun Admin atau Petugas.';
    } else if (!cleanEmail.includes('@')) {
      nextErrors.email = 'Format email belum valid (contoh: petugas@kkn.desa).';
    }

    if (!password) {
      nextErrors.password = 'Masukkan kata sandi akun Anda.';
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setAuthError(null);
      return;
    }

    const result = login(cleanEmail, password);
    if (!result.ok) {
      setAuthError(result.error ?? 'Gagal masuk. Periksa kembali email dan kata sandi.');
      return;
    }

    setAuthError(null);
    navigate(redirectTarget, { replace: true });
  };

  const applyDemoAccount = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setFieldErrors({});
    setAuthError(null);
  };

  return (
    <main className="architectural-canvas relative min-h-screen pb-16 pt-24 text-ink sm:pt-28">
      <BlueprintDecor />

      <div className="relative z-10 mx-auto max-w-[1060px] px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            to="/dashboard"
            className="inline-flex min-h-[40px] items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-ink-muted transition-colors hover:text-forest"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Dashboard Publik</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Login Form Card */}
          <section
            aria-labelledby="login-heading"
            className="bracket-box rounded-3xl border border-blueprint bg-white shadow-[0_14px_38px_rgba(24,34,29,0.06)] lg:col-span-7"
          >
            <div className="bracket-inner p-6 sm:p-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-forest/20 bg-forest-mist px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-forest">
                <Lock className="h-3 w-3" />
                <span>KHUSUS ADMIN &amp; PETUGAS LAPANGAN</span>
              </div>

              <h1
                id="login-heading"
                className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
              >
                Masuk ke Panel Input Petugas
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                Gunakan akun Admin atau Petugas untuk mencatat berat dan ketinggian sampah organik
                secara manual. Warga umum tetap dapat memantau data tanpa login di halaman{' '}
                <Link
                  to="/dashboard"
                  className="font-medium text-forest underline decoration-forest/40 underline-offset-4 hover:decoration-forest"
                >
                  Dashboard 2D
                </Link>
                .
              </p>

              {authError && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs leading-relaxed text-red-900"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                  <span>{authError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="mb-1.5 block text-xs font-semibold text-ink"
                  >
                    Email Petugas / Admin
                  </label>
                  <div className="relative flex items-center">
                    <Mail className="pointer-events-none absolute left-3.5 h-4 w-4 text-ink-subtle" />
                    <input
                      id="login-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                      }}
                      placeholder="petugas@kkn.desa"
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                      className={`min-h-[46px] w-full rounded-xl border bg-canvas pl-10 pr-3.5 text-sm text-ink placeholder:text-ink-subtle transition-colors focus:bg-white ${
                        fieldErrors.email
                          ? 'border-red-400 focus:border-red-600'
                          : 'border-blueprint focus:border-forest'
                      }`}
                    />
                  </div>
                  {fieldErrors.email && (
                    <p id="login-email-error" className="mt-1.5 text-xs text-red-700">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="mb-1.5 block text-xs font-semibold text-ink"
                  >
                    Kata Sandi
                  </label>
                  <div className="relative flex items-center">
                    <Lock className="pointer-events-none absolute left-3.5 h-4 w-4 text-ink-subtle" />
                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (fieldErrors.password) {
                          setFieldErrors((p) => ({ ...p, password: undefined }));
                        }
                      }}
                      placeholder="Masukkan kata sandi"
                      aria-invalid={Boolean(fieldErrors.password)}
                      aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                      className={`min-h-[46px] w-full rounded-xl border bg-canvas pl-10 pr-12 text-sm text-ink placeholder:text-ink-subtle transition-colors focus:bg-white ${
                        fieldErrors.password
                          ? 'border-red-400 focus:border-red-600'
                          : 'border-blueprint focus:border-forest'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                      className="absolute right-1 flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors hover:text-ink"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p id="login-password-error" className="mt-1.5 text-xs text-red-700">
                      {fieldErrors.password}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  className="group mt-2 flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-forest-deep px-5 py-3 font-mono text-xs font-medium tracking-[0.14em] text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-forest active:translate-y-0"
                >
                  <span>MASUK KE PANEL PETUGAS</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              </form>
            </div>
          </section>

          {/* Right Column: Honest Demo Accounts & Access Policy */}
          <aside className="space-y-4 lg:col-span-5">
            <div className="rounded-3xl border border-blueprint bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-forest">
                  MODE DEMO FRONTEND
                </span>
                <span className="rounded-full bg-forest-mist px-2.5 py-0.5 font-mono text-[10px] font-medium text-forest">
                  SIAP SANCTUM
                </span>
              </div>

              <h2 className="mt-2 font-serif text-xl font-semibold text-ink">
                Akun Uji Coba KKN
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                Backend Laravel belum terhubung pada pratinjau statis ini. Klik salah satu akun di
                bawah untuk mengisi formulir otomatis dan menguji halaman input petugas.
              </p>

              <div className="mt-4 space-y-2.5">
                {DEMO_ACCOUNTS.map((acc) => {
                  const isAdmin = acc.role === 'admin';
                  return (
                    <div
                      key={acc.email}
                      className="rounded-2xl border border-blueprint bg-canvas/80 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                          {isAdmin ? (
                            <ShieldCheck className="h-4 w-4 text-forest" />
                          ) : (
                            <UserCheck className="h-4 w-4 text-forest" />
                          )}
                          {acc.name}
                        </span>
                        <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-forest ring-1 ring-forest/15">
                          {acc.role}
                        </span>
                      </div>

                      <div className="mt-2 space-y-0.5 font-mono text-[11px] text-ink-muted">
                        <p>
                          Email: <span className="font-semibold text-ink">{acc.email}</span>
                        </p>
                        <p>
                          Sandi: <span className="font-semibold text-ink">{acc.password}</span>
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => applyDemoAccount(acc.email, acc.password)}
                        className="mt-3 flex min-h-[40px] w-full cursor-pointer items-center justify-center rounded-xl border border-forest/30 bg-white px-3 py-1.5 font-mono text-[11px] font-medium text-forest transition-colors hover:bg-forest hover:text-white"
                      >
                        Isi Otomatis Akun {isAdmin ? 'Admin' : 'Petugas'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl border border-forest/15 bg-ivory/95 p-5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-forest">
                KEBIJAKAN AKSES (PRD v1.1)
              </p>
              <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-ink-muted">
                <li>
                  • <strong className="font-semibold text-ink">Masyarakat Umum:</strong> Bebas
                  akses Beranda 3D &amp; Dashboard 2D tanpa login.
                </li>
                <li>
                  • <strong className="font-semibold text-ink">Petugas &amp; Admin:</strong> Wajib
                  login untuk input manual &amp; mencatat pengosongan bilik.
                </li>
                <li>
                  • <strong className="font-semibold text-ink">Produksi Laravel:</strong>{' '}
                  Autentikasi menggunakan{' '}
                  <code className="rounded bg-white px-1 py-0.5 font-mono text-[11px] text-ink">
                    POST /api/auth/login
                  </code>{' '}
                  (Sanctum).
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
};
