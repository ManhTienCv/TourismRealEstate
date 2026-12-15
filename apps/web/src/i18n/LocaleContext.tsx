import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Currency, Locale } from './types';

export const LOCALE_STORAGE_KEY = 'tie_locale';
export const CURRENCY_STORAGE_KEY = 'tie_currency';

function readStoredLocale(): Locale {
  if (typeof window === 'undefined') return 'vi';
  try {
    const raw = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    return raw === 'en' ? 'en' : 'vi';
  } catch {
    return 'vi';
  }
}

function readStoredCurrency(): Currency {
  if (typeof window === 'undefined') return 'VND';
  try {
    const raw = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
    return raw === 'USD' ? 'USD' : 'VND';
  } catch {
    return 'VND';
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

export interface LocaleContextValue {
  locale: Locale;
  currency: Currency;
  setLocale: (next: Locale) => void;
  setCurrency: (next: Currency) => void;
  toggleLocale: () => void;
  toggleCurrency: () => void;
}

const LocaleContext = createContext<LocaleContextValue | undefined>(undefined);

export const LocaleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<Locale>(() => readStoredLocale());
  const [currency, setCurrencyState] = useState<Currency>(() => readStoredCurrency());
  const [isSlowRequest, setIsSlowRequest] = useState<boolean>(false);

  const setLocale = useCallback((next: Locale) => {
    const clean: Locale = next === 'vi' ? 'vi' : 'en';
    setLocaleState(clean);
    writeStorageSafe(LOCALE_STORAGE_KEY, clean);
  }, []);

  const setCurrency = useCallback((next: Currency) => {
    const clean: Currency = next === 'VND' ? 'VND' : 'USD';
    setCurrencyState(clean);
    writeStorageSafe(CURRENCY_STORAGE_KEY, clean);
  }, []);

  const toggleLocale = useCallback(() => {
    setLocaleState((prev) => {
      const next: Locale = prev === 'en' ? 'vi' : 'en';
      writeStorageSafe(LOCALE_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const toggleCurrency = useCallback(() => {
    setCurrencyState((prev) => {
      const next: Currency = prev === 'USD' ? 'VND' : 'USD';
      writeStorageSafe(CURRENCY_STORAGE_KEY, next);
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
      if (e.key === LOCALE_STORAGE_KEY) {
        setLocaleState(e.newValue === 'en' ? 'en' : 'vi');
      } else if (e.key === CURRENCY_STORAGE_KEY) {
        setCurrencyState(e.newValue === 'USD' ? 'USD' : 'VND');
      }
    };
    const handleSlowRequest = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      setIsSlowRequest(Boolean(custom.detail));
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('tie-slow-request', handleSlowRequest);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('tie-slow-request', handleSlowRequest);
    };
  }, []);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      currency,
      setLocale,
      setCurrency,
      toggleLocale,
      toggleCurrency,
    }),
    [locale, currency, setLocale, setCurrency, toggleLocale, toggleCurrency]
  );

  return (
    <LocaleContext.Provider value={value}>
      {children}
      {isSlowRequest && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-[70] max-w-[340px] rounded-[16px] border border-[#57772E]/40 bg-[#0C310A] text-[#FAF7ED] px-4 py-2.5 shadow-lg flex items-center gap-2.5 text-[12.5px] font-sans leading-snug pointer-events-none"
        >
          <span
            aria-hidden="true"
            className="inline-block w-3.5 h-3.5 rounded-full border-2 border-[#CBE282] border-t-transparent animate-spin shrink-0"
          />
          <span>
            {locale === 'vi'
              ? 'Hệ thống đang khởi động máy chủ (~15–30 giây), vui lòng chờ trong giây lát...'
              : 'Server is waking up (~15–30s), please wait a moment...'}
          </span>
        </div>
      )}
    </LocaleContext.Provider>
  );
};

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error('useLocale must be used within a LocaleProvider');
  }
  return ctx;
}
