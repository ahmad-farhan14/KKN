import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { AuthUser } from '../types/telemetry';

interface DemoAccountRecord extends AuthUser {
  password: string;
}

/**
 * Demo credentials for frontend preview before Laravel Sanctum backend is connected.
 * In production, replace login() with POST /api/auth/login validated on the Laravel server.
 */
export const DEMO_ACCOUNTS: DemoAccountRecord[] = [
  {
    id: 1,
    name: 'Admin KKN Organik',
    email: 'admin@kkn.desa',
    password: 'admin123',
    role: 'admin'
  },
  {
    id: 2,
    name: 'Petugas Lapangan 01',
    email: 'petugas@kkn.desa',
    password: 'petugas123',
    role: 'petugas'
  }
];

const SESSION_KEY = 'komposter_pintar_demo_auth';

function loadSavedSession(): AuthUser | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    if (parsed && typeof parsed.email === 'string' && (parsed.role === 'admin' || parsed.role === 'petugas')) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

interface AuthResult {
  ok: boolean;
  error?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => AuthResult;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => loadSavedSession());

  const login = useCallback((email: string, password: string): AuthResult => {
    const cleanEmail = email.trim().toLowerCase();
    const matched = DEMO_ACCOUNTS.find(
      (acc) => acc.email.toLowerCase() === cleanEmail && acc.password === password
    );

    if (!matched) {
      return {
        ok: false,
        error: 'Email atau kata sandi tidak cocok. Gunakan akun Admin atau Petugas yang terdaftar.'
      };
    }

    const sessionUser: AuthUser = {
      id: matched.id,
      name: matched.name,
      email: matched.email,
      role: matched.role
    };

    setUser(sessionUser);
    try {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
    } catch {
      // Ignore storage quota / private mode restriction
    }
    return { ok: true };
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    try {
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      login,
      logout
    }),
    [user, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
