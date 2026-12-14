import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './services/authContext';
import { TelemetryProvider } from './services/telemetryContext';
import { InorganicProvider } from './services/inorganicContext';
import { Navbar } from './components/layout/Navbar';
import { DashboardPage } from './pages/DashboardPage';
import { AnorganikPage } from './pages/AnorganikPage';
import { LoginPage } from './pages/LoginPage';
import { PetugasPage } from './pages/PetugasPage';
import { PwaPrompts } from './pwa/PwaPrompts';

// The Tren page (tabs + RT/RW analysis) is loaded on demand.
const TrenPage = lazy(() => import('./pages/TrenPage').then((mod) => ({ default: mod.TrenPage })));

// Code-split the Three.js 3D homepage so /dashboard, /anorganik, /login, and /petugas load ZERO WebGL bundle!
const HomePage = lazy(() =>
  import('./pages/HomePage').then((mod) => ({ default: mod.HomePage }))
);

const PageFallback: React.FC = () => (
  <div className="architectural-canvas flex min-h-screen items-center justify-center pt-20">
    <div className="rounded-2xl border border-white/80 bg-white/80 px-5 py-3 font-mono text-xs text-ink-muted shadow-sm backdrop-blur-md">
      Memuat tampilan 3D arsitektural...
    </div>
  </div>
);

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <TelemetryProvider>
        <InorganicProvider>
          <BrowserRouter>
            <Navbar />
            <Routes>
              <Route
                path="/"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <HomePage />
                  </Suspense>
                }
              />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/anorganik" element={<AnorganikPage />} />
              <Route
                path="/tren"
                element={
                  <Suspense fallback={<div className="min-h-screen bg-[#F2F6F2]" />}>
                    <TrenPage />
                  </Suspense>
                }
              />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/petugas" element={<PetugasPage />} />
              {/* Legacy route redirect after removing 6 Bilik 3D placeholder */}
              <Route path="/unit" element={<Navigate to="/petugas" replace />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
          <PwaPrompts />
        </InorganicProvider>
      </TelemetryProvider>
    </AuthProvider>
  );
};

export default App;
