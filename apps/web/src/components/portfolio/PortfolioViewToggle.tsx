import React from 'react';
import { PORTFOLIO_UI_I18N, useLocale } from '../../i18n';
import { PortfolioViewMode } from './types';

export interface PortfolioViewToggleProps {
  view: PortfolioViewMode;
  onChange: (nextView: PortfolioViewMode) => void;
}

export const PortfolioViewToggle: React.FC<PortfolioViewToggleProps> = ({ view, onChange }) => {
  const { locale } = useLocale();
  const copy = PORTFOLIO_UI_I18N[locale];

  return (
    <div
      data-tie-locale={locale}
      role="tablist"
      aria-label={copy.viewToggleAria}
      className="fixed bottom-5 min-[940px]:bottom-8 left-1/2 -translate-x-1/2 z-[35] flex items-center gap-x-1 p-1 rounded-[104px] bg-[#FFFDF6] shadow-[inset_0_0_0_1px_#D0D4C8,0_0.5rem_1.5rem_rgba(30,20,20,0.18)]"
    >
      <button
        type="button"
        role="tab"
        aria-selected={view === 'map'}
        onClick={() => onChange('map')}
        className={`flex items-center gap-x-2 rounded-[104px] px-[1.125rem] py-[0.625rem] min-[940px]:px-6 min-[940px]:py-3 text-[clamp(0.875rem,0.830986rem+0.187793vw,1rem)] leading-none transition-colors duration-200 cursor-pointer ${
          view === 'map'
            ? 'bg-[#57772E] text-[#FFFDF6]'
            : 'text-[#0C310A] hover:text-[#57772E]'
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-[18px] h-[18px]"
          aria-hidden="true"
        >
          <path d="M20 10c0 5.25-8 12-8 12s-8-6.75-8-12a8 8 0 0 1 16 0Z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
        <span>{copy.mapView}</span>
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={view === 'grid'}
        onClick={() => onChange('grid')}
        className={`flex items-center gap-x-2 rounded-[104px] px-[1.125rem] py-[0.625rem] min-[940px]:px-6 min-[940px]:py-3 text-[clamp(0.875rem,0.830986rem+0.187793vw,1rem)] leading-none transition-colors duration-200 cursor-pointer ${
          view === 'grid'
            ? 'bg-[#57772E] text-[#FFFDF6]'
            : 'text-[#0C310A] hover:text-[#57772E]'
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-[18px] h-[18px]"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="7.5" height="7.5" rx="1.5" />
          <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5" />
          <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5" />
          <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" />
        </svg>
        <span>{copy.gridView}</span>
      </button>
    </div>
  );
};

export default PortfolioViewToggle;
