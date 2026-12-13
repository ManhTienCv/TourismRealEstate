import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getStoredAuthUser, type StoredAuthUser } from '../../../api/authToken';
import { SITE_NAV_I18N, useLocale } from '../../../i18n';

interface MobileMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onScrollToSection: (id: string, tab: 'home' | 'standards' | 'portfolio' | 'field-report') => void;
  onOpenConfigurator: () => void;
}

export const MobileMenuDrawer: React.FC<MobileMenuDrawerProps> = ({
  isOpen,
  onClose,
  onScrollToSection,
  onOpenConfigurator,
}) => {
  const { locale, setLocale } = useLocale();
  const navCopy = SITE_NAV_I18N[locale];
  const [authUser, setAuthUser] = useState<StoredAuthUser | null>(() => getStoredAuthUser());

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncAuth = () => setAuthUser(getStoredAuthUser());
    window.addEventListener('tie-auth-change', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('tie-auth-change', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  const navigatePath = (targetPath: string) => {
    onClose();
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', targetPath);
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  };

  const authHref = authUser ? '/account' : '/auth/login';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          data-tie-locale={locale}
          data-tie-editorial="true"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="fixed top-20 left-0 right-0 z-40 lg:hidden bg-[#FAF7ED] text-tie-ink border-b border-[#E8E4DC] px-6 py-5 space-y-4 shadow-tie-float max-h-[calc(100dvh-5rem)] overflow-y-auto"
        >
          {/* Compact Language Switcher & Account Entry at top of mobile drawer */}
          <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-[#E2DDD5]">
            <div
              role="group"
              aria-label={navCopy.languageLabel}
              className="inline-flex items-center rounded-full bg-[#EFECE1] border border-[#DFDCD0] p-0.5 text-[12px] font-sans"
            >
              <button
                type="button"
                aria-pressed={locale === 'vi'}
                onClick={() => setLocale('vi')}
                className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                  locale === 'vi'
                    ? 'bg-[#0C310A] text-[#FAF7ED] font-semibold'
                    : 'text-[#0C310A]/75 hover:text-[#0C310A]'
                }`}
              >
                VI
              </button>
              <button
                type="button"
                aria-pressed={locale === 'en'}
                onClick={() => setLocale('en')}
                className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                  locale === 'en'
                    ? 'bg-[#0C310A] text-[#FAF7ED] font-semibold'
                    : 'text-[#0C310A]/75 hover:text-[#0C310A]'
                }`}
              >
                EN
              </button>
            </div>

            <a
              href={authHref}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                  return;
                }
                e.preventDefault();
                navigatePath(authHref);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#0C310A]/25 bg-[#FFFDF6] hover:bg-[#EDF4D4] px-3.5 py-1.5 text-[13px] font-medium text-[#0C310A] no-underline transition-colors"
            >
              <span>{authUser ? navCopy.mobile.myDossier : navCopy.mobile.signIn}</span>
              <span aria-hidden="true">→</span>
            </a>
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => onScrollToSection('solutions-section', 'home')}
              className="w-full text-left py-2 text-tie-ink font-serif font-bold text-lg"
            >
              {navCopy.mobile.housingSolutions}
            </button>
            <button
              type="button"
              onClick={() => onScrollToSection('standards-section', 'standards')}
              className="w-full text-left py-2 text-tie-ink font-serif font-bold text-lg"
            >
              {navCopy.mobile.standards}
            </button>
            <button
              type="button"
              onClick={() => onScrollToSection('process-section', 'home')}
              className="w-full text-left py-2 text-tie-ink font-serif font-bold text-lg"
            >
              {navCopy.mobile.howItWorks}
            </button>
            <button
              type="button"
              onClick={() => navigatePath('/portfolio')}
              className="w-full text-left py-2 text-tie-ink font-serif font-bold text-lg"
            >
              {navCopy.mobile.portfolio}
            </button>
            <button
              type="button"
              onClick={() => navigatePath('/the-field-report')}
              className="w-full text-left py-2 text-tie-ink font-serif font-bold text-lg"
            >
              {navCopy.mobile.fieldReport}
            </button>
            <button
              type="button"
              onClick={() => navigatePath('/land-report')}
              className="w-full text-left py-2 text-tie-ink font-serif font-bold text-lg"
            >
              {navCopy.mobile.landReport}
            </button>
            <button
              type="button"
              onClick={() => navigatePath('/guides')}
              className="w-full text-left py-2 text-tie-ink font-serif font-bold text-lg"
            >
              {navCopy.mobile.guides}
            </button>
            <button
              type="button"
              onClick={() => navigatePath('/developments')}
              className="w-full text-left py-2 text-tie-ink font-serif font-bold text-lg"
            >
              {navCopy.mobile.developments}
            </button>
            <button
              type="button"
              onClick={() => navigatePath('/tools')}
              className="w-full text-left py-2 text-tie-ink font-serif font-bold text-lg"
            >
              {navCopy.mobile.tools}
            </button>
            <button
              type="button"
              onClick={() => {
                const target = authUser
                  ? '/space-planner'
                  : '/auth/register?return_to=%2Fspace-planner';
                navigatePath(target);
              }}
              className="w-full text-left py-2 text-tie-ink font-serif font-bold text-lg"
            >
              {navCopy.mobile.spacePlanner}
            </button>
          </div>

          <div className="pt-4 border-t border-tie-border">
            <a
              href="/get-started"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                  return;
                }
                e.preventDefault();
                onClose();
                onOpenConfigurator();
              }}
              className="w-full py-3 rounded-full bg-[#567D42] text-white text-sm font-semibold shadow-sm block text-center no-underline"
            >
              {navCopy.getStarted}
            </a>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
