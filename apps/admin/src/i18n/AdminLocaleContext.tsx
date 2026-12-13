import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { AdminLocale } from './types';

export const ADMIN_LOCALE_STORAGE_KEY = 'tie_admin_locale';

function readStoredAdminLocale(): AdminLocale {
  if (typeof window === 'undefined') return 'vi';
  try {
    const raw = window.localStorage.getItem(ADMIN_LOCALE_STORAGE_KEY);
    return raw === 'en' ? 'en' : 'vi';
  } catch {
    return 'vi';
  }
}

function writeStorageSafe(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export interface AdminLocaleContextValue {
  locale: AdminLocale;
  setLocale: (next: AdminLocale) => void;
  toggleLocale: () => void;
}

const AdminLocaleContext = createContext<AdminLocaleContextValue | undefined>(undefined);

export const AdminLocaleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<AdminLocale>(() => readStoredAdminLocale());

  const setLocale = useCallback((next: AdminLocale) => {
    const clean: AdminLocale = next === 'en' ? 'en' : 'vi';
    setLocaleState(clean);
    writeStorageSafe(ADMIN_LOCALE_STORAGE_KEY, clean);
  }, []);

  const toggleLocale = useCallback(() => {
    setLocaleState((prev) => {
      const next: AdminLocale = prev === 'vi' ? 'en' : 'vi';
      writeStorageSafe(ADMIN_LOCALE_STORAGE_KEY, next);
      return next;
    });
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
  }, [locale]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleStorage = (e: StorageEvent) => {
      if (e.key === ADMIN_LOCALE_STORAGE_KEY) {
        setLocaleState(e.newValue === 'en' ? 'en' : 'vi');
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const value = useMemo<AdminLocaleContextValue>(
    () => ({ locale, setLocale, toggleLocale }),
    [locale, setLocale, toggleLocale]
  );

  return <AdminLocaleContext.Provider value={value}>{children}</AdminLocaleContext.Provider>;
};

export function useAdminLocale(): AdminLocaleContextValue {
  const ctx = useContext(AdminLocaleContext);
  if (!ctx) {
    throw new Error('useAdminLocale must be used within an AdminLocaleProvider');
  }
  return ctx;
}
