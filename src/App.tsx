import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './services/authContext';
import { TelemetryProvider } from './services/telemetryContext';
import { Navbar } from './components/layout/Navbar';
import { DashboardPage } from './pages/DashboardPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { PetugasPage } from './pages/PetugasPage';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <TelemetryProvider>
        <BrowserRouter>
          <Navbar />
          <Routes>
            <Route
              path="/"
              element={<HomePage />}
            />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/petugas" element={<PetugasPage />} />
            {/* Legacy route redirect after removing 6 Bilik 3D placeholder */}
            <Route path="/unit" element={<Navigate to="/petugas" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </TelemetryProvider>
    </AuthProvider>
  );
};

export default App;
