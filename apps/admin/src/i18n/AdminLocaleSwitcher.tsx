import React from 'react';
import { useAdminLocale } from './AdminLocaleContext';

export interface AdminLocaleSwitcherProps {
  variant?: 'light' | 'dark';
}

export const AdminLocaleSwitcher: React.FC<AdminLocaleSwitcherProps> = ({ variant = 'light' }) => {
  const { locale, setLocale } = useAdminLocale();

  if (variant === 'dark') {
    return (
      <div
        role="group"
        aria-label={locale === 'vi' ? 'Chuyển ngôn ngữ quản trị' : 'Switch admin language'}
        className="inline-flex items-center rounded-lg border border-white/20 bg-white/10 p-0.5 text-[0.6875rem] font-semibold shrink-0"
      >
        <button
          type="button"
          aria-pressed={locale === 'vi'}
          onClick={() => setLocale('vi')}
          className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
            locale === 'vi'
              ? 'bg-[#CBE282] text-[#0C310A]'
              : 'text-[#FAF8F1]/80 hover:text-white'
          }`}
        >
          VI
        </button>
        <button
          type="button"
          aria-pressed={locale === 'en'}
          onClick={() => setLocale('en')}
          className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
            locale === 'en'
              ? 'bg-[#CBE282] text-[#0C310A]'
              : 'text-[#FAF8F1]/80 hover:text-white'
          }`}
        >
          EN
        </button>
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label={locale === 'vi' ? 'Chuyển ngôn ngữ quản trị' : 'Switch admin language'}
      className="inline-flex items-center rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] p-0.5 text-xs font-semibold shrink-0"
    >
      <button
        type="button"
        aria-pressed={locale === 'vi'}
        onClick={() => setLocale('vi')}
        className={`px-2.5 py-1 rounded-[0.5625rem] transition-colors cursor-pointer ${
          locale === 'vi'
            ? 'bg-[#0C310A] text-[#CBE282]'
            : 'text-[#5C655B] hover:text-[#182218]'
        }`}
      >
        VI
      </button>
      <button
        type="button"
        aria-pressed={locale === 'en'}
        onClick={() => setLocale('en')}
        className={`px-2.5 py-1 rounded-[0.5625rem] transition-colors cursor-pointer ${
          locale === 'en'
            ? 'bg-[#0C310A] text-[#CBE282]'
            : 'text-[#5C655B] hover:text-[#182218]'
        }`}
      >
        EN
      </button>
    </div>
  );
};
