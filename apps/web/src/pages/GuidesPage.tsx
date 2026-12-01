import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import guidesIndexRaw from '../data/guidesIndex.json';
import { GuideCard, GuideCategoryRef, GuideSummary } from '../components/resources/GuideCard';
import { HutsButton } from '../components/common/HutsButton';
import { PreFooterBanner } from '../components/home/PreFooterBanner';
import { Footer } from '../components/common/Footer';

interface GuidesIndexDataset {
  introText: string;
  categories: GuideCategoryRef[];
  guides: GuideSummary[];
}

const guidesIndex = guidesIndexRaw as GuidesIndexDataset;
const VISIBLE_STEP = 12;

function getValidCategoryFromUrl(categories: GuideCategoryRef[]): string {
  if (typeof window === 'undefined') return 'all';
  const raw = new URLSearchParams(window.location.search).get('category')?.trim().toLowerCase() || '';
  if (!raw || raw === 'all') return 'all';
  return categories.some((c) => c.slug.toLowerCase() === raw) ? raw : 'all';
}

export const GuidesPage: React.FC = () => {
  const [activeCategorySlug, setActiveCategorySlug] = useState<string>(() =>
    getValidCategoryFromUrl(guidesIndex.categories)
  );
  const [visibleCount, setVisibleCount] = useState<number>(VISIBLE_STEP);
  const [dropdownOpen, setDropdownOpen] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    document.title = 'TIE Guides — TIE';
  }, []);

  // Đồng bộ URL query khi dùng nút Back/Forward hoặc bấm tag danh mục từ trang chi tiết
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const nextCat = getValidCategoryFromUrl(guidesIndex.categories);
      setActiveCategorySlug(nextCat);
      setVisibleCount(VISIBLE_STEP);
      setDropdownOpen(false);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Đóng dropdown khi click ra ngoài hoặc bấm phím Escape
  useEffect(() => {
    if (!dropdownOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [dropdownOpen]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: guidesIndex.guides.length };
    for (const cat of guidesIndex.categories) {
      counts[cat.slug] = 0;
    }
    for (const g of guidesIndex.guides) {
      const seenInGuide = new Set<string>();
      for (const c of g.categories || []) {
        const slug = (c.slug || '').toLowerCase();
        if (slug && !seenInGuide.has(slug)) {
          seenInGuide.add(slug);
          counts[slug] = (counts[slug] || 0) + 1;
        }
      }
    }
    return counts;
  }, []);

  const filteredGuides = useMemo(() => {
    if (activeCategorySlug === 'all') return guidesIndex.guides;
    return guidesIndex.guides.filter((g) =>
      (g.categories || []).some((c) => c.slug.toLowerCase() === activeCategorySlug)
    );
  }, [activeCategorySlug]);

  const visibleGuides = useMemo(
    () => filteredGuides.slice(0, visibleCount),
    [filteredGuides, visibleCount]
  );

  const activeCategoryLabel = useMemo(() => {
    if (activeCategorySlug === 'all') return 'All Guides';
    return (
      guidesIndex.categories.find((c) => c.slug.toLowerCase() === activeCategorySlug)?.title ||
      'All Guides'
    );
  }, [activeCategorySlug]);

  const handleSelectCategory = useCallback((slug: string) => {
    setActiveCategorySlug(slug);
    setVisibleCount(VISIBLE_STEP);
    setDropdownOpen(false);
    if (typeof window !== 'undefined') {
      const targetUrl = slug === 'all' ? '/guides' : `/guides?category=${encodeURIComponent(slug)}`;
      window.history.replaceState({}, '', targetUrl);
    }
  }, []);

  const handleNavigateGuide = useCallback((slug: string) => {
    if (typeof window === 'undefined' || !slug) return;
    window.history.pushState({}, '', `/guides/${slug}`);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, []);

  const dropdownOptions = useMemo(
    () => [
      { id: 'all', title: 'All Guides', slug: 'all', count: categoryCounts.all || 0 },
      ...guidesIndex.categories.map((cat) => ({
        ...cat,
        count: categoryCounts[cat.slug] || 0,
      })),
    ],
    [categoryCounts]
  );

  return (
    <div className="bg-[#FAF7ED] text-[#1E1414] min-h-screen font-sans selection:bg-[#CBE282] selection:text-[#0C310A]">
      {/* 1. Header lọc danh mục (guides-index-header) */}
      <section className="guides-index-header mx-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] pt-[9rem] min-[940px]:pt-[33dvh] pb-10 border-b border-[#D0D4C8]">
        <div className="huts-h1 font-serif font-normal text-[#0C310A] leading-[1.15]">
          <span className="inline-block mr-[0.9rem]">Explore</span>

          <div className="relative inline-block" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen((prev) => !prev)}
              aria-expanded={dropdownOpen}
              aria-haspopup="listbox"
              className="cat-select-btn relative inline-flex items-center gap-x-4 pb-1 cursor-pointer transition-opacity duration-200 hover:opacity-80"
            >
              <span
                className={`transition-colors duration-200 ${
                  dropdownOpen ? 'text-[#664A42]' : 'text-[#57772E]'
                }`}
              >
                {activeCategoryLabel}
              </span>

              <svg
                width="18"
                height="11"
                viewBox="0 0 18 11"
                fill="none"
                aria-hidden="true"
                className={`shrink-0 transition-transform duration-300 ${
                  dropdownOpen ? 'text-[#664A42] rotate-180' : 'text-[#57772E] rotate-0'
                }`}
              >
                <path
                  d="M1 1.5L9 9.5L17 1.5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              <span
                aria-hidden="true"
                className={`absolute left-0 right-0 bottom-0 h-[2px] min-[940px]:h-[3px] transition-colors duration-200 ${
                  dropdownOpen ? 'bg-[#664A42]' : 'bg-[#57772E]'
                }`}
              />
            </button>

            <AnimatePresence>
              {dropdownOpen && (
                <motion.ul
                  role="listbox"
                  aria-label="Guide categories"
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2, ease: [0.33, 1, 0.68, 1] }}
                  className="cat-select-list absolute top-[calc(100%+1.3rem)] left-0 z-20 w-[16rem] bg-[#FFFDF6] border border-[#D0D4C8] rounded-[clamp(16px,13.1831px+0.751174vw,24px)] p-[1.3rem_1.5rem] flex flex-col gap-y-2 shadow-[0_12px_32px_rgba(30,20,20,0.08)] font-sans text-[16px] leading-[1.45] tracking-normal text-[#1E1414]"
                >
                  {dropdownOptions.map((opt) => {
                    const isSelected = opt.slug === activeCategorySlug;
                    return (
                      <li key={opt.slug} role="option" aria-selected={isSelected}>
                        <button
                          type="button"
                          onClick={() => handleSelectCategory(opt.slug)}
                          disabled={isSelected}
                          className={`w-full flex items-center justify-between py-1 text-left transition-colors ${
                            isSelected
                              ? 'opacity-50 pointer-events-none text-[#1E1414]'
                              : 'cursor-pointer text-[#1E1414] hover:text-[#57772E]'
                          }`}
                        >
                          <span>{opt.title}</span>
                          <span className="text-[13px] text-[#664A42]/60 tabular-nums">
                            {opt.count}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* 2. Lưới bài viết Guides (guides-index-grid) */}
      <section className="guides-index-grid min-h-[66dvh] pt-[clamp(1.5rem,1.32394rem+0.751174vw,2rem)] pb-[clamp(6rem,4.59155rem+6.00939vw,10rem)] px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] flex flex-col">
        {guidesIndex.introText && (
          <div className="intro-wrapper w-full min-[940px]:w-[42%] huts-p mb-[clamp(2.5rem,2rem+2vw,4rem)]">
            {guidesIndex.introText}
          </div>
        )}

        <div className="card-grid grid grid-cols-1 md:grid-cols-2 min-[940px]:grid-cols-3 gap-x-[clamp(1rem,0.823944rem+0.751174vw,1.5rem)] gap-y-[clamp(2rem,1.47183rem+2.25352vw,3.5rem)]">
          {visibleGuides.map((guide) => (
            <GuideCard key={guide.id || guide.slug} guide={guide} onNavigate={handleNavigateGuide} />
          ))}
        </div>

        {visibleCount < filteredGuides.length && (
          <div className="mt-14 flex justify-center">
            <HutsButton
              variant="primary"
              withArrow={false}
              onClick={() => setVisibleCount((prev) => prev + VISIBLE_STEP)}
            >
              Load More
            </HutsButton>
          </div>
        )}
      </section>

      {/* 3. Global PreFooter & Footer */}
      <div className="relative z-20">
        <PreFooterBanner />
        <Footer hasPreFooter />
      </div>
    </div>
  );
};

export default GuidesPage;
