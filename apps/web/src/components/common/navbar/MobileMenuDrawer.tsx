import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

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
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="fixed top-20 left-0 right-0 z-40 lg:hidden bg-[#FAF7ED] text-tie-ink border-b border-[#E8E4DC] px-6 py-6 space-y-4 shadow-tie-float"
        >
          <div className="space-y-2">
            <button
              onClick={() => onScrollToSection('solutions-section', 'home')}
              className="w-full text-left py-2 text-tie-ink font-serif font-bold text-lg"
            >
              Housing Solutions (8)
            </button>
            <button
              onClick={() => onScrollToSection('standards-section', 'standards')}
              className="w-full text-left py-2 text-tie-ink font-serif font-bold text-lg"
            >
              The Standards (8 Models)
            </button>
            <button
              onClick={() => onScrollToSection('process-section', 'home')}
              className="w-full text-left py-2 text-tie-ink font-serif font-bold text-lg"
            >
              How It Works
            </button>
            <button
              onClick={() => {
                onClose();
                if (typeof window !== 'undefined') {
                  window.history.pushState({}, '', '/portfolio');
                  window.dispatchEvent(new PopStateEvent('popstate'));
                  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
                }
              }}
              className="w-full text-left py-2 text-tie-ink font-serif font-bold text-lg"
            >
              Portfolio
            </button>
            <button
              onClick={() => {
                onClose();
                if (typeof window !== 'undefined') {
                  window.history.pushState({}, '', '/the-field-report');
                  window.dispatchEvent(new PopStateEvent('popstate'));
                }
              }}
              className="w-full text-left py-2 text-tie-ink font-serif font-bold text-lg"
            >
              The Field Report
            </button>
            <button
              onClick={() => {
                onClose();
                if (typeof window !== 'undefined') {
                  window.history.pushState({}, '', '/land-report');
                  window.dispatchEvent(new PopStateEvent('popstate'));
                }
              }}
              className="w-full text-left py-2 text-tie-ink font-serif font-bold text-lg"
            >
              The Land Report
            </button>
            <button
              onClick={() => {
                onClose();
                if (typeof window !== 'undefined') {
                  window.history.pushState({}, '', '/guides');
                  window.dispatchEvent(new PopStateEvent('popstate'));
                }
              }}
              className="w-full text-left py-2 text-tie-ink font-serif font-bold text-lg"
            >
              TIE Guides
            </button>
            <button
              onClick={() => {
                onClose();
                if (typeof window !== 'undefined') {
                  window.history.pushState({}, '', '/developments');
                  window.dispatchEvent(new PopStateEvent('popstate'));
                }
              }}
              className="w-full text-left py-2 text-tie-ink font-serif font-bold text-lg"
            >
              Development Opportunities
            </button>
            <button
              onClick={() => {
                onClose();
                if (typeof window !== 'undefined') {
                  window.history.pushState({}, '', '/tools');
                  window.dispatchEvent(new PopStateEvent('popstate'));
                }
              }}
              className="w-full text-left py-2 text-tie-ink font-serif font-bold text-lg"
            >
              Tools
            </button>
            <button
              onClick={() => {
                onClose();
                if (typeof window !== 'undefined') {
                  let hasAuth = false;
                  try {
                    hasAuth = Boolean(window.localStorage.getItem('tie_auth_user'));
                  } catch {
                    hasAuth = false;
                  }
                  const target = hasAuth
                    ? '/space-planner'
                    : '/auth/register?return_to=%2Fspace-planner';
                  window.history.pushState({}, '', target);
                  window.dispatchEvent(new PopStateEvent('popstate'));
                }
              }}
              className="w-full text-left py-2 text-tie-ink font-serif font-bold text-lg"
            >
              Space Planner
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
              Get Started
            </a>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
