import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import portfolioIndexRaw from '../data/portfolioIndex.json';
import { HutsButton } from '../components/common/HutsButton';
import { PortfolioProjectCard } from '../components/portfolio/PortfolioProjectCard';
import { PortfolioFilterDrawer } from '../components/portfolio/PortfolioFilterDrawer';
import { PortfolioViewToggle } from '../components/portfolio/PortfolioViewToggle';
import {
  PortfolioIndexData,
  PortfolioProjectItem,
  PortfolioViewMode,
  SortOption,
} from '../components/portfolio/types';

const PortfolioMapView = lazy(() => import('../components/portfolio/PortfolioMapView'));

const portfolioIndex = portfolioIndexRaw as PortfolioIndexData;
const BATCH_SIZE = 18;

const SORT_OPTIONS: { key: SortOption; label: string; direction: 'up' | 'down' }[] = [
  { key: 'sqft-asc', label: 'Square Footage', direction: 'up' },
  { key: 'sqft-desc', label: 'Square Footage', direction: 'down' },
  { key: 'bed-asc', label: 'Bedrooms', direction: 'up' },
  { key: 'bed-desc', label: 'Bedrooms', direction: 'down' },
];

function readSearchState(): {
  view: PortfolioViewMode;
  projectTitle: string | null;
} {
  if (typeof window === 'undefined') {
    return { view: 'map', projectTitle: null };
  }
  const params = new URLSearchParams(window.location.search);
  const projectParam = params.get('project');
  const viewParam = params.get('view');

  // Nếu có ?project=... luôn ưu tiên mở Map View; mặc định khi vào /portfolio là Map View
  if (projectParam && projectParam.trim().length > 0) {
    return { view: 'map', projectTitle: projectParam.trim() };
  }
  return {
    view: viewParam === 'grid' ? 'grid' : 'map',
    projectTitle: null,
  };
}

function syncPortfolioUrl(nextView: PortfolioViewMode, projectTitle: string | null): void {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams();
  if (nextView === 'grid') {
    params.set('view', 'grid');
  } else {
    params.set('view', 'map');
    if (projectTitle) {
      params.set('project', projectTitle);
    }
  }
  const qs = params.toString();
  const nextUrl = qs ? `/portfolio?${qs}` : '/portfolio';
  window.history.replaceState({}, '', nextUrl);
}

export const PortfolioPage: React.FC = () => {
  const initialState = useMemo(() => readSearchState(), []);

  const [view, setView] = useState<PortfolioViewMode>(initialState.view);
  const [activeProjectTitle, setActiveProjectTitle] = useState<string | null>(
    initialState.projectTitle
  );
  const [sortBy, setSortBy] = useState<SortOption>('sqft-asc');
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedByGroup, setSelectedByGroup] = useState<Record<string, string[]>>({});
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);

  const sortContainerRef = useRef<HTMLDivElement>(null);

  const handleViewChange = useCallback((nextView: PortfolioViewMode) => {
    setView(nextView);
    setIsSortOpen(false);
    if (nextView === 'grid') {
      setActiveProjectTitle(null);
      syncPortfolioUrl('grid', null);
    } else {
      syncPortfolioUrl('map', null);
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  const handleSelectProject = useCallback((project: PortfolioProjectItem | null) => {
    const nextTitle = project ? project.title : null;
    setActiveProjectTitle(nextTitle);
    syncPortfolioUrl('map', nextTitle);
  }, []);

  const handleNavigateDetail = useCallback((slug: string) => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', `/portfolio/${slug}`);
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  // Đồng bộ view & ?project= khi điều hướng browser Back/Forward
  useEffect(() => {
    const syncFromSearch = () => {
      const next = readSearchState();
      setView(next.view);
      setActiveProjectTitle(next.projectTitle);
    };
    window.addEventListener('popstate', syncFromSearch);
    return () => window.removeEventListener('popstate', syncFromSearch);
  }, []);

  // Cuộn về đỉnh trang khi mới vào /portfolio
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  // Đóng dropdown Sort khi click ra ngoài hoặc nhấn Escape
  useEffect(() => {
    if (!isSortOpen) return;

    const handleMouseDown = (e: MouseEvent) => {
      if (sortContainerRef.current && !sortContainerRef.current.contains(e.target as Node)) {
        setIsSortOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsSortOpen(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSortOpen]);

  // Reset lô hiển thị về 18 mỗi khi đổi filter, sort hoặc view
  useEffect(() => {
    setVisibleCount(BATCH_SIZE);
  }, [selectedByGroup, sortBy, view]);

  const handleToggleFilter = (groupKey: string, optionId: string) => {
    setSelectedByGroup((prev) => {
      const current = prev[groupKey] || [];
      const exists = current.includes(optionId);
      const nextGroup = exists
        ? current.filter((id) => id !== optionId)
        : [...current, optionId];
      if (nextGroup.length === 0) {
        const { [groupKey]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [groupKey]: nextGroup };
    });
  };

  const handleClearFilters = () => {
    setSelectedByGroup({});
  };

  const activeFilterCount = useMemo(
    () => Object.values(selectedByGroup).reduce((sum, items) => sum + items.length, 0),
    [selectedByGroup]
  );

  // Grid lọc trên 93 dự án hiển thị trang chi tiết; Map lọc trên toàn bộ 112 dự án
  const sourceProjects = useMemo(() => {
    if (view === 'map') {
      return portfolioIndex.projects;
    }
    return portfolioIndex.projects.filter((p) => !p.hidePage);
  }, [view]);

  // Multi-facet filter: OR trong cùng nhóm, AND giữa các nhóm
  const filteredProjects = useMemo(() => {
    const activeEntries = Object.entries(selectedByGroup).filter(
      ([, values]) => values.length > 0
    );

    if (activeEntries.length === 0) {
      return sourceProjects;
    }

    return sourceProjects.filter((project) =>
      activeEntries.every(([groupKey, selectedValues]) => {
        if (groupKey === 'status') {
          return selectedValues.includes(project.status);
        }
        return project.categories.some((cat) => selectedValues.includes(cat.id));
      })
    );
  }, [sourceProjects, selectedByGroup]);

  // Sắp xếp Grid theo sqft / bedrooms
  const sortedProjects = useMemo(() => {
    const list = [...filteredProjects];

    list.sort((a, b) => {
      if (sortBy === 'sqft-asc') {
        const sa = a.sqft > 0 ? a.sqft : Number.POSITIVE_INFINITY;
        const sb = b.sqft > 0 ? b.sqft : Number.POSITIVE_INFINITY;
        if (sa !== sb) return sa - sb;
        return a.title.localeCompare(b.title);
      }

      if (sortBy === 'sqft-desc') {
        const sa = a.sqft > 0 ? a.sqft : -1;
        const sb = b.sqft > 0 ? b.sqft : -1;
        if (sa !== sb) return sb - sa;
        return a.title.localeCompare(b.title);
      }

      if (sortBy === 'bed-asc') {
        const ba = a.bedroomsNum >= 0 ? a.bedroomsNum : 999;
        const bb = b.bedroomsNum >= 0 ? b.bedroomsNum : 999;
        if (ba !== bb) return ba - bb;
        const sa = a.sqft > 0 ? a.sqft : Number.POSITIVE_INFINITY;
        const sb = b.sqft > 0 ? b.sqft : Number.POSITIVE_INFINITY;
        return sa - sb;
      }

      if (b.bedroomsNum !== a.bedroomsNum) return b.bedroomsNum - a.bedroomsNum;
      const sa = a.sqft > 0 ? a.sqft : -1;
      const sb = b.sqft > 0 ? b.sqft : -1;
      return sb - sa;
    });

    return list;
  }, [filteredProjects, sortBy]);

  const visibleProjects = useMemo(
    () => sortedProjects.slice(0, visibleCount),
    [sortedProjects, visibleCount]
  );

  const hasMore = visibleCount < sortedProjects.length;

  return (
    <div className="w-full bg-[#FAF7ED] text-[#1E1414] font-sans selection:bg-[#CBE282] selection:text-[#0C310A] min-h-screen">
      {view === 'grid' ? (
        <section className="bg-[#FAF7ED] px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] pt-[clamp(7.5rem,6.5rem+3vw,10rem)] pb-28">
          {/* Header 2 Columns */}
          <div className="header relative z-[2] grid grid-cols-1 min-[940px]:grid-cols-2 items-end gap-6">
            <h5 className="huts-h5 max-w-[540px]">{portfolioIndex.introText}</h5>

            <menu className="flex items-center justify-end min-[940px]:ml-auto gap-x-[clamp(1rem,0.647887rem+1.50235vw,2rem)]">
              {/* Sort Dropdown */}
              <div ref={sortContainerRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsSortOpen((prev) => !prev)}
                  aria-expanded={isSortOpen}
                  aria-haspopup="listbox"
                  className="py-[clamp(0.5rem,0.323944rem+0.751174vw,1rem)] inline-flex items-center gap-1.5 text-[14px] text-[#0C310A] hover:text-[#57772E] transition-colors cursor-pointer"
                >
                  <span>Sort</span>
                  <svg
                    viewBox="0 0 12 12"
                    fill="none"
                    aria-hidden="true"
                    className={`w-3 h-3 transition-transform duration-200 ${
                      isSortOpen ? 'rotate-180' : 'rotate-0'
                    }`}
                  >
                    <path
                      d="M2.5 4.5L6 8L9.5 4.5"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>

                <div
                  role="listbox"
                  aria-label="Sort portfolio projects"
                  className={`dropdown absolute top-full -left-5 z-[20] bg-[#FFFDF6] border border-[#D0D4C8] rounded-[16px] p-5 w-max overflow-hidden transition-[clip-path] duration-200 ease-[cubic-bezier(0.33,1,0.68,1)] ${
                    isSortOpen
                      ? '[clip-path:inset(0_0_0%_0)] pointer-events-auto'
                      : '[clip-path:inset(0_0_100%_0)] pointer-events-none'
                  }`}
                >
                  <ul className="flex flex-col gap-3 m-0 p-0 list-none">
                    {SORT_OPTIONS.map((opt) => {
                      const isActive = sortBy === opt.key;
                      return (
                        <li key={opt.key}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={isActive}
                            onClick={() => {
                              setSortBy(opt.key);
                              setIsSortOpen(false);
                            }}
                            className={`group/sort inline-flex items-center gap-x-[clamp(0.25rem,0.161972rem+0.375587vw,0.5rem)] whitespace-nowrap cursor-pointer text-[14px] transition-colors ${
                              isActive
                                ? 'text-[#57772E]'
                                : 'text-[#1E1414] hover:text-[#57772E]'
                            }`}
                          >
                            <span>{opt.label}</span>
                            <svg
                              viewBox="0 0 12 18"
                              fill="none"
                              aria-hidden="true"
                              className={`h-[18px] w-auto transition-colors ${
                                isActive
                                  ? 'text-[#57772E]'
                                  : 'text-[#534E4A] group-hover/sort:text-[#57772E]'
                              }`}
                            >
                              {opt.direction === 'up' ? (
                                <path
                                  d="M6 15V3M6 3L2 7M6 3L10 7"
                                  stroke="currentColor"
                                  strokeWidth="1.4"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              ) : (
                                <path
                                  d="M6 3V15M6 15L2 11M6 15L10 11"
                                  stroke="currentColor"
                                  strokeWidth="1.4"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              )}
                            </svg>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>

              {/* Filter + Button */}
              <button
                type="button"
                onClick={() => setIsFilterOpen(true)}
                className="h-[46px] px-8 rounded-[104px] bg-[#FFFDF6] text-[#0C310A] text-[14px] leading-none shadow-[inset_0_0_0_1px_#0C310A] hover:bg-[#D5E798] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>Filter</span>
                {activeFilterCount > 0 && (
                  <span className="text-[#57772E] font-medium">({activeFilterCount})</span>
                )}
                <span aria-hidden="true">+</span>
              </button>
            </menu>
          </div>

          {/* Card Grid or Empty State */}
          {sortedProjects.length === 0 ? (
            <div className="my-24 py-16 px-6 text-center rounded-[24px] border border-[#D0D4C8] bg-[#FFFDF6]">
              <h5 className="huts-h5 mb-3">No matching projects found</h5>
              <p className="huts-p mb-8 max-w-[440px] mx-auto">
                Try clearing or adjusting one or more filters to explore more realized TIE homes.
              </p>
              <button
                type="button"
                onClick={handleClearFilters}
                className="h-[46px] px-8 rounded-[104px] bg-[#FFFDF6] text-[#0C310A] text-[14px] leading-none shadow-[inset_0_0_0_1px_#0C310A] hover:bg-[#D5E798] transition-colors inline-flex items-center justify-center cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <>
              <div className="card-grid mt-[clamp(2rem,1.64789rem+1.50235vw,3rem)] mb-[clamp(2rem,1.47183rem+2.25352vw,3.5rem)] grid grid-cols-1 md:grid-cols-2 min-[1100px]:grid-cols-3 gap-x-[clamp(1rem,0.751174vw+0.823944rem,1.5rem)] gap-y-[clamp(2.25rem,1.75rem+1.5vw,3.25rem)]">
                {visibleProjects.map((project) => (
                  <PortfolioProjectCard key={project.id} project={project} />
                ))}
              </div>

              {hasMore && (
                <div className="flex justify-center pt-2">
                  <HutsButton
                    variant="secondary"
                    withArrow={false}
                    onClick={() => setVisibleCount((prev) => prev + BATCH_SIZE)}
                    className="mx-auto"
                  >
                    Load More
                  </HutsButton>
                </div>
              )}
            </>
          )}
        </section>
      ) : (
        /* Interactive MapLibre GL JS Map Mode (Lazy-loaded chunk) */
        <div className="relative w-full h-[100dvh]">
          <Suspense fallback={<div className="w-full h-[100dvh] bg-[#FAF7ED]" />}>
            <PortfolioMapView
              projects={filteredProjects}
              activeProjectTitle={activeProjectTitle}
              onSelectProject={handleSelectProject}
              onNavigateDetail={handleNavigateDetail}
            />
          </Suspense>

          {/* Floating Filter + button at bottom right in Map mode */}
          <button
            type="button"
            onClick={() => setIsFilterOpen(true)}
            className="fixed bottom-[5.25rem] min-[640px]:bottom-8 right-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] z-[100] h-[46px] px-8 rounded-[104px] bg-[#FFFDF6] text-[#0C310A] text-[14px] leading-none shadow-[inset_0_0_0_1px_#0C310A,0_0.5rem_1.5rem_rgba(30,20,20,0.12)] hover:bg-[#D5E798] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Filter</span>
            {activeFilterCount > 0 && (
              <span className="text-[#57772E] font-medium">({activeFilterCount})</span>
            )}
            <span aria-hidden="true">+</span>
          </button>
        </div>
      )}

      {/* Floating Map | Grid View Toggle */}
      <PortfolioViewToggle view={view} onChange={handleViewChange} />

      {/* Slide-out Filter Drawer */}
      <PortfolioFilterDrawer
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        filterGroups={portfolioIndex.filterGroups}
        selectedByGroup={selectedByGroup}
        onToggleFilter={handleToggleFilter}
        onClearFilters={handleClearFilters}
        totalFilteredCount={filteredProjects.length}
      />
    </div>
  );
};

export default PortfolioPage;
