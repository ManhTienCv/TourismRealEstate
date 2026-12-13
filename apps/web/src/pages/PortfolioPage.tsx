import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiClient, normalizePortfolioProjectItem } from '../api/client';
import {
  PORTFOLIO_COUNTRY_LABELS_I18N,
  PORTFOLIO_UI_I18N,
  useLocale,
} from '../i18n';
import { getLenis } from '../utils/smoothScroll';
import portfolioIndexRaw from '../data/portfolioIndex.json';
import { HutsButton } from '../components/common/HutsButton';
import { PortfolioProjectCard } from '../components/portfolio/PortfolioProjectCard';
import { PortfolioFilterDrawer } from '../components/portfolio/PortfolioFilterDrawer';
import { PortfolioViewToggle } from '../components/portfolio/PortfolioViewToggle';
import {
  PortfolioCountryFilter,
  PortfolioIndexData,
  PortfolioProjectItem,
  PortfolioViewMode,
  SortOption,
} from '../components/portfolio/types';

const PortfolioMapView = lazy(() => import('../components/portfolio/PortfolioMapView'));

const portfolioIndex = portfolioIndexRaw as PortfolioIndexData;
const STATIC_PORTFOLIO_BY_SLUG = new Map(
  portfolioIndex.projects.map((p) => [p.slug, p] as const)
);
const BATCH_SIZE = 18;

const AREA_TIER_BY_ID: Record<string, number> = {};
const AREA_TIER_BY_LABEL: Record<string, number> = {};

const AREA_GROUP = portfolioIndex.filterGroups.find((g) => g.key === 'area');
if (AREA_GROUP) {
  AREA_GROUP.options.forEach((opt, idx) => {
    AREA_TIER_BY_ID[opt.id] = idx;
    AREA_TIER_BY_LABEL[opt.label.trim().toLowerCase().replace(/\s+/g, '')] = idx;
  });
}

function getAreaTierRank(project: PortfolioProjectItem): number {
  let matchedTier = Number.POSITIVE_INFINITY;
  for (const cat of project.categories || []) {
    if (cat.id in AREA_TIER_BY_ID) {
      matchedTier = Math.min(matchedTier, AREA_TIER_BY_ID[cat.id]);
      continue;
    }
    const compactLabel = cat.title.trim().toLowerCase().replace(/\s+/g, '');
    if (compactLabel in AREA_TIER_BY_LABEL) {
      matchedTier = Math.min(matchedTier, AREA_TIER_BY_LABEL[compactLabel]);
    }
  }
  if (Number.isFinite(matchedTier)) {
    return matchedTier;
  }

  if (project.sqft > 0) {
    if (project.sqft < 500) return 0;
    if (project.sqft < 1000) return 1;
    if (project.sqft < 1500) return 2;
    if (project.sqft < 2000) return 3;
    if (project.sqft < 3000) return 4;
    return 5;
  }

  return 999;
}

const SORT_OPTIONS: { key: SortOption; label: string; labelVi: string; direction: 'up' | 'down' }[] = [
  { key: 'featured', label: 'Featured (VN First)', labelVi: 'Nổi bật (Ưu tiên VN)', direction: 'up' },
  { key: 'sqft-asc', label: 'Square Footage', labelVi: 'Diện tích tăng dần', direction: 'up' },
  { key: 'sqft-desc', label: 'Square Footage', labelVi: 'Diện tích giảm dần', direction: 'down' },
  { key: 'bed-asc', label: 'Bedrooms', labelVi: 'Phòng ngủ tăng dần', direction: 'up' },
  { key: 'bed-desc', label: 'Bedrooms', labelVi: 'Phòng ngủ giảm dần', direction: 'down' },
];

const COUNTRY_SCOPE_ORDER: PortfolioCountryFilter[] = ['VN', 'ALL', 'US'];

function resolveProjectCountry(project: PortfolioProjectItem): 'VN' | 'US' {
  if (typeof project.country === 'string' && project.country.trim().toUpperCase() === 'VN') {
    return 'VN';
  }
  return project.slug.startsWith('vn-') ? 'VN' : 'US';
}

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
  if (window.location.pathname.replace(/\/+$/, '') !== '/portfolio') return;

  let nextUrl = '/portfolio';
  if (nextView === 'grid') {
    nextUrl = '/portfolio?view=grid';
  } else if (projectTitle) {
    nextUrl = `/portfolio?project=${encodeURIComponent(projectTitle)}`;
  }
  window.history.replaceState({}, '', nextUrl);
}

function projectMatchesTitleOrSlug(project: PortfolioProjectItem, titleOrSlug: string): boolean {
  const normalized = titleOrSlug.trim().toLowerCase();
  if (!normalized) return false;
  return (
    project.title.trim().toLowerCase() === normalized ||
    project.slug.trim().toLowerCase() === normalized
  );
}

function scrollPortfolioTop(): void {
  if (typeof window === 'undefined') return;
  const lenis = getLenis();
  if (lenis) {
    lenis.scrollTo(0, { immediate: true });
  } else {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }
}

export const PortfolioPage: React.FC = () => {
  const { locale } = useLocale();
  const copy = PORTFOLIO_UI_I18N[locale];
  const initialState = useMemo(() => readSearchState(), []);

  const [allProjects, setAllProjects] = useState<PortfolioProjectItem[]>(
    () => portfolioIndex.projects
  );
  const [countryScope, setCountryScope] = useState<PortfolioCountryFilter>(() => {
    if (initialState.projectTitle) {
      const deepLinked = portfolioIndex.projects.find((p) =>
        projectMatchesTitleOrSlug(p, initialState.projectTitle!)
      );
      if (deepLinked && resolveProjectCountry(deepLinked) === 'US') {
        return 'ALL';
      }
    }
    return 'VN';
  });
  const [view, setView] = useState<PortfolioViewMode>(initialState.view);
  const [hasMountedMap, setHasMountedMap] = useState<boolean>(initialState.view === 'map');
  const [activeProjectTitle, setActiveProjectTitle] = useState<string | null>(
    initialState.projectTitle
  );
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedByGroup, setSelectedByGroup] = useState<Record<string, string[]>>({});
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);

  const sortContainerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<PortfolioViewMode>(view);
  viewRef.current = view;

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = copy.pageTitle;
    }
  }, [copy.pageTitle]);

  // Hydrate toàn bộ dự án từ PostgreSQL/PostGIS API (giữ portfolioIndex làm initial state 0 CLS)
  useEffect(() => {
    let cancelled = false;
    apiClient
      .getPortfolioProjects({ includeHidden: true })
      .then((apiItems) => {
        if (cancelled || !Array.isArray(apiItems) || apiItems.length === 0) return;
        const normalized = apiItems.map((item) =>
          normalizePortfolioProjectItem(item as Record<string, any>, STATIC_PORTFOLIO_BY_SLUG)
        );
        setAllProjects(normalized);
      })
      .catch(() => {
        // Giữ dữ liệu fallback tĩnh nếu server tạm gián đoạn
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const countryCounts = useMemo(() => {
    let vn = 0;
    let us = 0;
    for (const p of allProjects) {
      if (resolveProjectCountry(p) === 'VN') vn += 1;
      else us += 1;
    }
    return { VN: vn, ALL: allProjects.length, US: us };
  }, [allProjects]);

  const countryFilteredProjects = useMemo(() => {
    if (countryScope === 'ALL') return allProjects;
    return allProjects.filter((p) => resolveProjectCountry(p) === countryScope);
  }, [allProjects, countryScope]);

  // Multi-facet filter dùng chung: OR trong cùng nhóm, AND giữa các nhóm
  const mapFilteredProjects = useMemo(() => {
    const activeEntries = Object.entries(selectedByGroup).filter(
      ([, values]) => values.length > 0
    );

    if (activeEntries.length === 0) {
      return countryFilteredProjects;
    }

    return countryFilteredProjects.filter((project) =>
      activeEntries.every(([groupKey, selectedValues]) => {
        if (groupKey === 'status') {
          return selectedValues.includes(project.status);
        }
        return project.categories.some((cat) => selectedValues.includes(cat.id));
      })
    );
  }, [countryFilteredProjects, selectedByGroup]);

  // Grid lọc trên 93 dự án có trang chi tiết
  const gridFilteredProjects = useMemo(
    () => mapFilteredProjects.filter((p) => !p.hidePage),
    [mapFilteredProjects]
  );

  const handleViewChange = useCallback(
    (nextView: PortfolioViewMode) => {
      setView(nextView);
      setIsSortOpen(false);
      if (nextView === 'grid') {
        // Giữ nguyên activeProjectTitle trong React state để khôi phục khi quay về Map
        syncPortfolioUrl('grid', null);
      } else {
        setHasMountedMap(true);
        const stillInFilter =
          activeProjectTitle !== null &&
          mapFilteredProjects.some((p) => projectMatchesTitleOrSlug(p, activeProjectTitle));
        const resolvedTitle = stillInFilter ? activeProjectTitle : null;
        if (!stillInFilter && activeProjectTitle !== null) {
          setActiveProjectTitle(null);
        }
        syncPortfolioUrl('map', resolvedTitle);
      }
      scrollPortfolioTop();
    },
    [activeProjectTitle, mapFilteredProjects]
  );

  const handleSelectProject = useCallback((project: PortfolioProjectItem | null) => {
    const nextTitle = project ? project.title : null;
    setActiveProjectTitle(nextTitle);
    if (viewRef.current === 'map') {
      syncPortfolioUrl('map', nextTitle);
    }
  }, []);

  const handleNavigateDetail = useCallback((slug: string) => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', `/portfolio/${slug}`);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  }, []);

  // Đồng bộ view & ?project= khi điều hướng browser Back/Forward
  useEffect(() => {
    const syncFromSearch = () => {
      if (window.location.pathname.replace(/\/+$/, '') !== '/portfolio') return;
      const next = readSearchState();
      setView(next.view);
      if (next.view === 'map') {
        setHasMountedMap(true);
        setActiveProjectTitle(next.projectTitle);
      }
    };
    window.addEventListener('popstate', syncFromSearch);
    return () => window.removeEventListener('popstate', syncFromSearch);
  }, []);

  // Cuộn về đỉnh trang khi mới vào /portfolio
  useEffect(() => {
    scrollPortfolioTop();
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

  const handleCountryScopeChange = useCallback(
    (nextScope: PortfolioCountryFilter) => {
      setCountryScope(nextScope);
      setVisibleCount(BATCH_SIZE);
      if (activeProjectTitle) {
        const stillMatches = allProjects.some(
          (p) =>
            (nextScope === 'ALL' || resolveProjectCountry(p) === nextScope) &&
            projectMatchesTitleOrSlug(p, activeProjectTitle)
        );
        if (!stillMatches) {
          setActiveProjectTitle(null);
          if (viewRef.current === 'map') {
            syncPortfolioUrl('map', null);
          }
        }
      }
    },
    [activeProjectTitle, allProjects]
  );

  // Sắp xếp Grid: mặc định "featured" ưu tiên dự án thật Việt Nam lên đầu (sortOrder ASC)
  const sortedProjects = useMemo(() => {
    const indexed = gridFilteredProjects.map((project, origIdx) => ({ project, origIdx }));

    indexed.sort((a, b) => {
      if (sortBy === 'featured') {
        const orderA =
          typeof a.project.sortOrder === 'number'
            ? a.project.sortOrder
            : resolveProjectCountry(a.project) === 'VN'
              ? 50
              : 999;
        const orderB =
          typeof b.project.sortOrder === 'number'
            ? b.project.sortOrder
            : resolveProjectCountry(b.project) === 'VN'
              ? 50
              : 999;
        if (orderA !== orderB) return orderA - orderB;
        return a.origIdx - b.origIdx;
      }

      if (sortBy === 'sqft-asc') {
        const rankA = getAreaTierRank(a.project);
        const rankB = getAreaTierRank(b.project);
        if (rankA !== rankB) return rankA - rankB;
        return a.origIdx - b.origIdx;
      }

      if (sortBy === 'sqft-desc') {
        const rankA = getAreaTierRank(a.project);
        const rankB = getAreaTierRank(b.project);
        const descA = rankA === 999 ? -1 : rankA;
        const descB = rankB === 999 ? -1 : rankB;
        if (descA !== descB) return descB - descA;
        return b.origIdx - a.origIdx;
      }

      if (sortBy === 'bed-asc') {
        const ba = a.project.bedroomsNum >= 0 ? a.project.bedroomsNum : 999;
        const bb = b.project.bedroomsNum >= 0 ? b.project.bedroomsNum : 999;
        if (ba !== bb) return ba - bb;
        const sa = a.project.sqft > 0 ? a.project.sqft : Number.POSITIVE_INFINITY;
        const sb = b.project.sqft > 0 ? b.project.sqft : Number.POSITIVE_INFINITY;
        if (sa !== sb) return sa - sb;
        return a.origIdx - b.origIdx;
      }

      if (b.project.bedroomsNum !== a.project.bedroomsNum) {
        return b.project.bedroomsNum - a.project.bedroomsNum;
      }
      const sa = a.project.sqft > 0 ? a.project.sqft : -1;
      const sb = b.project.sqft > 0 ? b.project.sqft : -1;
      if (sb !== sa) return sb - sa;
      return b.origIdx - a.origIdx;
    });

    return indexed.map((item) => item.project);
  }, [gridFilteredProjects, sortBy]);

  const visibleProjects = useMemo(
    () => sortedProjects.slice(0, visibleCount),
    [sortedProjects, visibleCount]
  );

  const hasMore = visibleCount < sortedProjects.length;
  const drawerFilteredCount =
    view === 'map' ? mapFilteredProjects.length : gridFilteredProjects.length;

  const renderCountrySwitcher = (floating = false) => (
    <div
      role="group"
      aria-label={locale === 'vi' ? 'Chuyển vùng bản đồ dự án' : 'Filter portfolio region'}
      className={`inline-flex items-center gap-1 rounded-[104px] border border-[#D0D4C8] bg-[#FFFDF6]/95 backdrop-blur-md p-1 ${
        floating ? 'shadow-[0_0.5rem_1.5rem_rgba(30,20,20,0.12)]' : ''
      }`}
    >
      {COUNTRY_SCOPE_ORDER.map((scope) => {
        const isActive = countryScope === scope;
        const label = PORTFOLIO_COUNTRY_LABELS_I18N[scope][locale];
        return (
          <button
            key={scope}
            type="button"
            aria-pressed={isActive}
            onClick={() => handleCountryScopeChange(scope)}
            className={`px-3.5 max-[420px]:px-2.5 py-1.5 rounded-[104px] text-[13px] max-[420px]:text-[12px] leading-none font-medium transition-colors cursor-pointer whitespace-nowrap ${
              isActive
                ? 'bg-[#0C310A] text-[#FAF7ED]'
                : 'text-[#0C310A] hover:bg-[#EDF4D4]'
            }`}
          >
            <span>{label}</span>
            <span className={`ml-1.5 text-[11.5px] ${isActive ? 'text-[#CBE282]' : 'text-[#664A42]'}`}>
              ({countryCounts[scope]})
            </span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div
      data-tie-locale={locale}
      data-tie-editorial="true"
      className="w-full bg-[#FAF7ED] text-[#1E1414] font-sans selection:bg-[#CBE282] selection:text-[#0C310A] min-h-screen"
    >
      {view === 'grid' && (
        <section className="bg-[#FAF7ED] px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] pt-[clamp(9.5rem,8.4rem+3.2vw,12rem)] pb-28">
          {/* Header 2 Columns */}
          <div className="header relative z-[2] grid grid-cols-1 min-[940px]:grid-cols-2 items-end gap-6">
            <h1 className="huts-h5 max-w-[40rem]">
              {locale === 'vi' ? copy.introText : portfolioIndex.introText}
            </h1>

            <menu className="flex flex-wrap items-center justify-end min-[940px]:ml-auto gap-y-3 gap-x-[clamp(0.75rem,0.5rem+1vw,1.5rem)]">
              {renderCountrySwitcher(false)}
              {/* Sort Dropdown */}
              <div ref={sortContainerRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsSortOpen((prev) => !prev)}
                  aria-expanded={isSortOpen}
                  aria-haspopup="listbox"
                  className="py-[clamp(0.5rem,0.323944rem+0.751174vw,1rem)] inline-flex items-center gap-1.5 text-[14px] text-[#0C310A] hover:text-[#57772E] transition-colors cursor-pointer"
                >
                  <span>{copy.sortButton}</span>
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
                  aria-label={copy.sortAria}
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
                            <span>{locale === 'vi' ? opt.labelVi : opt.label}</span>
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
                <span>{copy.filterButton}</span>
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
              <h5 className="huts-h5 mb-3">{copy.emptyTitle}</h5>
              <p className="huts-p mb-8 max-w-[440px] mx-auto">
                {copy.emptyDesc}
              </p>
              <button
                type="button"
                onClick={handleClearFilters}
                className="h-[46px] px-8 rounded-[104px] bg-[#FFFDF6] text-[#0C310A] text-[14px] leading-none shadow-[inset_0_0_0_1px_#0C310A] hover:bg-[#D5E798] transition-colors inline-flex items-center justify-center cursor-pointer"
              >
                {copy.clearFilters}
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
                    {copy.loadMore}
                  </HutsButton>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* Keep-alive Interactive MapLibre GL JS Map Mode: giữ nguyên 100% center, zoom & Popup khi đổi Map <-> Grid */}
      {hasMountedMap && (
        <div className={view === 'map' ? 'block' : 'hidden'} aria-hidden={view !== 'map'}>
          <div className="relative w-full h-[100dvh]">
            <Suspense fallback={<div className="w-full h-[100dvh] bg-[#FAF7ED]" />}>
              <PortfolioMapView
                projects={mapFilteredProjects}
                activeProjectTitle={activeProjectTitle}
                countryScope={countryScope}
                isVisible={view === 'map'}
                onSelectProject={handleSelectProject}
                onNavigateDetail={handleNavigateDetail}
              />
            </Suspense>

            {/* Quick Region Switcher (Vietnam | All | US) floating clearly below navbar in Map mode */}
            {view === 'map' && (
              <div className="fixed top-[96px] left-[clamp(1rem,3.75587vw,4rem)] z-[35] max-w-[calc(100vw-2rem)]">
                {renderCountrySwitcher(true)}
              </div>
            )}

            {/* Floating Filter + button at bottom right in Map mode */}
            {view === 'map' && (
              <button
                type="button"
                onClick={() => setIsFilterOpen(true)}
                className="fixed bottom-[5.25rem] min-[640px]:bottom-8 right-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] z-[35] h-[46px] px-8 rounded-[104px] bg-[#FFFDF6] text-[#0C310A] text-[14px] leading-none shadow-[inset_0_0_0_1px_#0C310A,0_0.5rem_1.5rem_rgba(30,20,20,0.12)] hover:bg-[#D5E798] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>{copy.filterButton}</span>
                {activeFilterCount > 0 && (
                  <span className="text-[#57772E] font-medium">({activeFilterCount})</span>
                )}
                <span aria-hidden="true">+</span>
              </button>
            )}
          </div>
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
        totalFilteredCount={drawerFilteredCount}
      />
    </div>
  );
};

export default PortfolioPage;
