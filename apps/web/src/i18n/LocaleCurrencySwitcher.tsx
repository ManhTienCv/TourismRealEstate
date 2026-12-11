import React from 'react';
import { Coins, Globe } from 'lucide-react';
import { useLocale } from './LocaleContext';

export interface LocaleCurrencySwitcherProps {
  showCurrency?: boolean;
  compact?: boolean;
  className?: string;
}

export const LocaleCurrencySwitcher: React.FC<LocaleCurrencySwitcherProps> = ({
  showCurrency = true,
  compact = false,
  className = '',
}) => {
  const { locale, currency, setLocale, setCurrency } = useLocale();

  const pillPadding = compact ? 'px-2.5 py-1' : 'px-3 py-1';

  return (
    <div
      data-testid="locale-currency-switcher"
      className={`inline-flex flex-wrap items-center gap-2 ${className}`.trim()}
    >
      {/* EN | VI Language Switcher */}
      <div
        role="group"
        aria-label={locale === 'vi' ? 'Chọn ngôn ngữ' : 'Select language'}
        className="inline-flex items-center rounded-full bg-[#FFFDF6] border border-[#DFDCD0] p-0.5 text-[12px] shadow-[0_1px_2px_rgba(12,49,10,0.04)]"
      >
        <span
          className="inline-flex items-center pl-2 pr-1 text-[#57772E]"
          aria-hidden="true"
        >
          <Globe className="w-3.5 h-3.5" />
        </span>
        <button
          type="button"
          data-testid="locale-btn-en"
          aria-pressed={locale === 'en'}
          onClick={() => setLocale('en')}
          className={`${pillPadding} rounded-full font-medium transition-colors cursor-pointer ${
            locale === 'en'
              ? 'bg-[#0C310A] text-[#FAF7ED]'
              : 'text-[#664A42] hover:text-[#0C310A]'
          }`}
        >
          EN
        </button>
        <button
          type="button"
          data-testid="locale-btn-vi"
          aria-pressed={locale === 'vi'}
          onClick={() => setLocale('vi')}
          className={`${pillPadding} rounded-full font-medium transition-colors cursor-pointer ${
            locale === 'vi'
              ? 'bg-[#0C310A] text-[#FAF7ED]'
              : 'text-[#664A42] hover:text-[#0C310A]'
          }`}
        >
          VI
        </button>
      </div>

      {/* USD | VNĐ Currency Switcher (Independent of locale) */}
      {showCurrency && (
        <div
          role="group"
          aria-label={locale === 'vi' ? 'Chọn đơn vị tiền tệ' : 'Select currency'}
          className="inline-flex items-center rounded-full bg-[#FFFDF6] border border-[#DFDCD0] p-0.5 text-[12px] shadow-[0_1px_2px_rgba(12,49,10,0.04)]"
        >
          <span
            className="inline-flex items-center pl-2 pr-1 text-[#57772E]"
            aria-hidden="true"
          >
            <Coins className="w-3.5 h-3.5" />
          </span>
          <button
            type="button"
            data-testid="currency-btn-usd"
            aria-pressed={currency === 'USD'}
            onClick={() => setCurrency('USD')}
            className={`${pillPadding} rounded-full font-medium transition-colors cursor-pointer ${
              currency === 'USD'
                ? 'bg-[#0C310A] text-[#FAF7ED]'
                : 'text-[#664A42] hover:text-[#0C310A]'
            }`}
          >
            USD
          </button>
          <button
            type="button"
            data-testid="currency-btn-vnd"
            aria-pressed={currency === 'VND'}
            onClick={() => setCurrency('VND')}
            className={`${pillPadding} rounded-full font-medium transition-colors cursor-pointer ${
              currency === 'VND'
                ? 'bg-[#0C310A] text-[#FAF7ED]'
                : 'text-[#664A42] hover:text-[#0C310A]'
            }`}
          >
            VNĐ
          </button>
        </div>
      )}
    </div>
  );
};
