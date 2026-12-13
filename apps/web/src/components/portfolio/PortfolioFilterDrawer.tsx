import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PORTFOLIO_UI_I18N, useLocale } from '../../i18n';
import { getLenis } from '../../utils/smoothScroll';
import { FilterGroup } from './types';

export interface PortfolioFilterDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  filterGroups: FilterGroup[];
  selectedByGroup: Record<string, string[]>;
  onToggleFilter: (groupKey: string, optionId: string) => void;
  onClearFilters: () => void;
  totalFilteredCount: number;
}

export const PortfolioFilterDrawer: React.FC<PortfolioFilterDrawerProps> = ({
  isOpen,
  onClose,
  filterGroups,
  selectedByGroup,
  onToggleFilter,
  onClearFilters,
  totalFilteredCount,
}) => {
  const { locale } = useLocale();
  const copy = PORTFOLIO_UI_I18N[locale];
  const hasActiveFilters = Object.values(selectedByGroup).some((arr) => arr.length > 0);

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const lenis = getLenis();
    if (lenis) lenis.stop();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (lenis) lenis.start();
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="portfolio-filter-backdrop"
          data-tie-locale={locale}
          data-tie-filter-drawer="true"
          data-lenis-prevent
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.33, 1, 0.68, 1] }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={copy.drawerAria}
          className="fixed inset-0 z-[110] bg-[#1E1414]/60"
        >
          <motion.div
            key="portfolio-filter-drawer"
            data-lenis-prevent
            initial={{ x: '120%' }}
            animate={{ x: '0%' }}
            exit={{ x: '120%' }}
            transition={{ duration: 0.4, ease: [0.645, 0.045, 0.355, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="absolute top-4 bottom-4 right-4 z-[1] w-[calc(100vw-2rem)] sm:w-[min(500px,68vw)] min-[940px]:w-[min(520px,42vw)] bg-[#FFFDF6] rounded-[24px] px-[1.75rem] pb-12 overflow-y-auto"
          >
            {/* Sticky Header */}
            <div className="sticky top-0 z-[2] bg-[#FFFDF6] border-b border-[#D0D4C8] -mx-[1.75rem] px-[1.75rem] py-4 mb-8 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={onClearFilters}
                  className="justify-self-start text-[15px] text-[#0C310A] underline underline-offset-[0.2em] hover:text-[#57772E] transition-colors cursor-pointer"
                >
                  {copy.drawerClear}
                </button>
              ) : (
                <span />
              )}

              <p className="text-[15.5px] font-semibold text-[#1E1414] text-center">
                {copy.drawerProjectsCount(totalFilteredCount)}
              </p>

              <button
                type="button"
                onClick={onClose}
                aria-label={copy.drawerCloseAria}
                className="justify-self-end p-2 rounded-full bg-[#FFFDF6] cursor-pointer group"
              >
                <svg
                  viewBox="0 0 18 18"
                  className="w-[18px] h-[18px] transition-transform duration-[400ms] ease-[cubic-bezier(0.33,1,0.68,1)] group-hover:rotate-180"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M2 2L16 16M16 2L2 16"
                    className="stroke-[#1E1414] group-hover:stroke-[#57772E] transition-colors duration-200"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>

            {/* 6 Filter Groups */}
            <div>
              {filterGroups.map((group) => {
                const activeIds = selectedByGroup[group.key] || [];
                const groupTitle = copy.groupTitles[group.key] || group.title;
                return (
                  <div key={group.key} className="mb-10 last:mb-0">
                    <p className="text-[15.5px] font-medium text-[#1E1414] mb-4">
                      {groupTitle}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {group.options.map((option) => {
                        const isSelected = activeIds.includes(option.id);
                        const optionLabel = copy.optionLabels[option.label] || option.label;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => onToggleFilter(group.key, option.id)}
                            aria-pressed={isSelected}
                            className={`px-[clamp(1rem,0.647887rem+1.50235vw,2rem)] py-[clamp(0.5rem,0.323944rem+0.751174vw,1rem)] text-[clamp(0.75rem,0.705986rem+0.187793vw,0.875rem)] leading-[1.4] rounded-full border whitespace-nowrap cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-[#D5E798] border-[#57772E] text-[#1E1414]'
                                : 'border-[#D0D4C8] bg-[#FFFDF6]/40 text-[#1E1414] hover:bg-[#D5E798] hover:border-[#57772E]'
                            }`}
                          >
                            {optionLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default PortfolioFilterDrawer;
