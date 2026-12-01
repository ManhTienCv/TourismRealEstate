import React, { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { getLenis } from '../../utils/smoothScroll';

export interface TabbedNavItem {
  id: string;
  title: string;
}

export interface TabbedNavProps {
  tabs: TabbedNavItem[];
  activeTabId?: string;
  onSelectTab?: (id: string) => void;
  scrollOffset?: number;
  className?: string;
}

export const TabbedNav: React.FC<TabbedNavProps> = ({
  tabs,
  activeTabId,
  onSelectTab,
  scrollOffset = 150,
  className = '',
}) => {
  const uid = useId();
  const [internalActiveId, setInternalActiveId] = useState<string>(() => tabs[0]?.id || '');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isHeaderHidden, setIsHeaderHidden] = useState(false);
  const lockScrollSpyUntilRef = useRef<number>(0);

  const currentActiveId = activeTabId || internalActiveId || tabs[0]?.id || '';
  const activeTab = tabs.find((t) => t.id === currentActiveId) || tabs[0];

  useEffect(() => {
    if (tabs.length > 0 && !tabs.some((t) => t.id === internalActiveId)) {
      setInternalActiveId(tabs[0].id);
    }
  }, [tabs, internalActiveId]);

  // Theo dõi cuộn trang: đồng bộ ẩn/hiện Navbar + Scroll Spy vị trí section
  useEffect(() => {
    if (typeof window === 'undefined' || tabs.length === 0) return;

    let rafId: number | null = null;
    let lastAnchorY = window.scrollY || document.documentElement.scrollTop || 0;

    const evaluateHeaderVisibility = () => {
      const currentY = window.scrollY || document.documentElement.scrollTop || 0;
      const diff = currentY - lastAnchorY;

      if (currentY <= 100) {
        setIsHeaderHidden(false);
        lastAnchorY = currentY;
        return;
      }

      if (diff >= 12) {
        setIsHeaderHidden(true);
        lastAnchorY = currentY;
      } else if (diff <= -12) {
        setIsHeaderHidden(false);
        lastAnchorY = currentY;
      }
    };

    const evaluateActiveSection = () => {
      rafId = null;
      evaluateHeaderVisibility();

      if (performance.now() < lockScrollSpyUntilRef.current) return;

      const elements = tabs
        .map((tab) => ({ id: tab.id, el: document.getElementById(tab.id) }))
        .filter((entry): entry is { id: string; el: HTMLElement } => Boolean(entry.el));

      if (elements.length === 0) return;

      const scrollBottom = window.scrollY + window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;
      if (docHeight - scrollBottom <= 40) {
        const lastId = elements[elements.length - 1].id;
        setInternalActiveId(lastId);
        return;
      }

      const threshold = scrollOffset + 60;
      let matchedId = elements[0].id;
      for (const item of elements) {
        if (item.el.getBoundingClientRect().top <= threshold) {
          matchedId = item.id;
        } else {
          break;
        }
      }

      setInternalActiveId((prev) => (prev !== matchedId ? matchedId : prev));
    };

    const handleScroll = () => {
      evaluateHeaderVisibility();
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(evaluateActiveSection);
    };

    evaluateActiveSection();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [tabs, scrollOffset]);

  if (tabs.length === 0) return null;

  const handleTabClick = (id: string) => {
    lockScrollSpyUntilRef.current = performance.now() + 900;
    setInternalActiveId(id);
    setMobileOpen(false);
    onSelectTab?.(id);

    if (typeof document === 'undefined') return;
    const target = document.getElementById(id);
    if (!target) return;

    const targetRect = target.getBoundingClientRect();
    const isScrollingDown = targetRect.top > 130;
    const clickOffset = isScrollingDown ? -110 : -160;

    const lenis = getLenis();
    if (lenis) {
      lenis.scrollTo(target, { offset: clickOffset, duration: 0.85 });
    } else {
      const targetTop = targetRect.top + window.scrollY + clickOffset;
      window.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
    }
  };

  return (
    <nav
      aria-label="Section navigation"
      className={`tabbed-nav sticky ${
        isHeaderHidden ? 'top-4' : 'top-[5.5rem]'
      } transition-[top] duration-300 ease-[cubic-bezier(0.33,1,0.68,1)] z-[25] mx-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] bg-[#FFFDF6] border border-[#D0D4C8] rounded-[clamp(8px,5.1831px+0.751174vw,16px)] shadow-[0_6px_24px_rgba(30,20,20,0.05)] ${className}`}
    >
      {/* Desktop Horizontal Bar (>= 940px) */}
      <div className="hidden min-[940px]:flex relative items-stretch">
        {tabs.map((tab) => {
          const isActive = tab.id === currentActiveId;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabClick(tab.id)}
              aria-current={isActive ? 'location' : undefined}
              className={`relative flex-1 flex items-center justify-center text-center px-3 py-4 text-[14px] leading-[1.5] cursor-pointer transition-colors duration-300 ${
                isActive ? 'text-[#57772E]' : 'text-[#664A42] hover:text-[#57772E]'
              }`}
            >
              <span>{tab.title}</span>
              {isActive && (
                <motion.div
                  layoutId={`tabbed-nav-indicator-${uid}`}
                  transition={{ duration: 0.35, ease: [0.33, 1, 0.68, 1] }}
                  className="indicator absolute bottom-0 left-0 right-0 h-1 mx-[clamp(1rem,0.6rem+1.2vw,2rem)] rounded-t-full bg-[#57772E]"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Mobile Dropdown Bar (< 940px) */}
      <div className="block min-[940px]:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          className="w-full px-5 py-3.5 flex items-center justify-between text-left text-[14px] leading-[1.5] text-[#57772E] cursor-pointer"
        >
          <span>{activeTab?.title}</span>
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
            className={`shrink-0 text-[#57772E] transition-transform duration-300 ${
              mobileOpen ? 'rotate-180' : 'rotate-0'
            }`}
          >
            <path
              d="M4 6L8 10L12 6"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <AnimatePresence initial={false}>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: [0.33, 1, 0.68, 1] }}
              className="overflow-hidden border-t border-[#D0D4C8]"
            >
              <div className="flex flex-col py-1.5">
                {tabs.map((tab) => {
                  const isActive = tab.id === currentActiveId;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => handleTabClick(tab.id)}
                      className={`w-full px-5 py-2.5 text-left text-[14px] leading-[1.5] cursor-pointer transition-colors ${
                        isActive
                          ? 'text-[#57772E] bg-[#F5FFD5]/50'
                          : 'text-[#664A42] hover:text-[#57772E]'
                      }`}
                    >
                      {tab.title}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </nav>
  );
};

export default TabbedNav;
