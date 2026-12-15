import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ApiHttpError,
  apiClient,
  normalizePortfolioProjectItem,
} from '../api/client';
import fieldReportRaw from '../data/fieldReportData.json';
import portfolioIndexRaw from '../data/portfolioIndex.json';
import { PortfolioIndexData, PortfolioProjectItem } from '../components/portfolio/types';
import { TabbedNav, TabbedNavItem } from '../components/resources/TabbedNav';
import {
  FieldReportCard,
  FieldReportCardView,
  FieldReportChartsStyles,
} from '../components/resources/FieldReportCharts';
import { PreFooterBanner } from '../components/home/PreFooterBanner';
import { Footer } from '../components/common/Footer';
import { useLocale } from '../i18n';
import {
  FIELD_REPORT_UI_VI,
  localizeFieldReportData,
} from '../i18n/resourcesVi';

const PortfolioMapView = lazy(() =>
  import('../components/portfolio/PortfolioMapView').then((m) => ({
    default: m.PortfolioMapView,
  }))
);

type ProjectStatusFilter = 'All' | 'Design & Permitting' | 'In Construction' | 'Completed';

const STATUS_FILTER_OPTIONS: ProjectStatusFilter[] = [
  'All',
  'Design & Permitting',
  'In Construction',
  'Completed',
];

interface FieldReportSectionData {
  id: string;
  heading: string;
  description: string;
  layout?: string;
  cards: FieldReportCard[];
}

interface FieldReportDataset {
  title: string;
  seo?: {
    title?: string;
    description?: string;
  };
  tabs: TabbedNavItem[];
  sections: FieldReportSectionData[];
}

const fieldReportData = fieldReportRaw as FieldReportDataset;
const portfolioIndex = portfolioIndexRaw as PortfolioIndexData;
const STATIC_PORTFOLIO_BY_SLUG = new Map(
  portfolioIndex.projects.map((p) => [p.slug, p] as const)
);

export const FieldReportPage: React.FC = () => {
  const { locale } = useLocale();
  const isVi = locale === 'vi';
  const localizedFieldReport = useMemo(
    () => localizeFieldReportData(fieldReportData, locale),
    [locale]
  );
  const [mapProjects, setMapProjects] = useState<PortfolioProjectItem[]>(
    () => portfolioIndex.projects
  );
  const [reportNotFoundCode, setReportNotFoundCode] = useState<string | null>(null);
  const [activeStatus, setActiveStatus] = useState<ProjectStatusFilter>('All');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [activeProjectTitle, setActiveProjectTitle] = useState<string | null>(null);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = isVi ? FIELD_REPORT_UI_VI.pageTitle : 'The Field Report — TIE';
    }
  }, [isVi]);

  // Hydrate danh sách dự án bản đồ & tra cứu Field Report theo ?code= từ PostgreSQL/PostGIS API
  useEffect(() => {
    let cancelled = false;
    apiClient
      .getPortfolioProjects({ includeHidden: true })
      .then((apiItems) => {
        if (cancelled || !Array.isArray(apiItems) || apiItems.length === 0) return;
        setMapProjects(
          apiItems.map((item) =>
            normalizePortfolioProjectItem(item as Record<string, any>, STATIC_PORTFOLIO_BY_SLUG)
          )
        );
      })
      .catch(() => {
        // Giữ fallback tĩnh nếu server tạm gián đoạn
      });

    const requestedCode =
      typeof window !== 'undefined'
        ? (new URLSearchParams(window.location.search).get('code') || '').trim()
        : '';
    apiClient
      .getFieldReport(requestedCode || 'latest')
      .then(() => {
        if (!cancelled) setReportNotFoundCode(null);
      })
      .catch((err) => {
        if (cancelled) return;
        if (requestedCode && err instanceof ApiHttpError && err.status === 404) {
          setReportNotFoundCode(requestedCode);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredMapProjects = useMemo(() => {
    if (activeStatus === 'All') return mapProjects;
    return mapProjects.filter((project) => project.status === activeStatus);
  }, [activeStatus, mapProjects]);

  const handleSelectProject = useCallback((project: PortfolioProjectItem | null) => {
    setActiveProjectTitle(project ? project.title : null);
  }, []);

  const handleNavigateDetail = useCallback((slug: string) => {
    if (typeof window === 'undefined' || !slug) return;
    window.history.pushState({}, '', `/portfolio/${slug}`);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, []);

  const handleSelectStatus = (status: ProjectStatusFilter) => {
    setActiveStatus(status);
    setMobileFilterOpen(false);
    setActiveProjectTitle(null);
  };

  return (
    <div className="bg-[#FAF7ED] text-[#1E1414] min-h-screen overflow-x-clip font-sans selection:bg-[#CBE282] selection:text-[#0C310A]">
      <FieldReportChartsStyles />

      {/* 1. Simple Centered Page Header */}
      <section className="page-header-simple bg-[#FAF7ED] pt-[clamp(6rem,4.41549rem+6.76056vw,10.5rem)] pb-[clamp(3rem,2.20775rem+3.38028vw,5.25rem)] px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] text-center">
        <h1 className="huts-h1 mx-auto">
          {localizedFieldReport.title || (isVi ? FIELD_REPORT_UI_VI.heading : 'The Field Report')}
        </h1>
        {isVi && (
          <p className="mt-4 max-w-[760px] mx-auto rounded-[16px] border border-[#D0D4C8] bg-[#FFFDF6] px-4 py-2.5 text-[13px] leading-[1.55] text-[#664A42]">
            {FIELD_REPORT_UI_VI.benchmarkContextNote}
          </p>
        )}
        {reportNotFoundCode && (
          <p
            role="alert"
            className="mt-4 inline-block rounded-full border border-[#D0D4C8] bg-[#FFFDF6] px-5 py-2 text-[13.5px] text-[#664A42]"
          >
            {isVi
              ? FIELD_REPORT_UI_VI.notFoundBanner(reportNotFoundCode)
              : `Project field report “${reportNotFoundCode}” was not found. Showing the overall TIE Field Report below.`}
          </p>
        )}
      </section>

      {/* 2. Embedded Interactive Map Module + Floating Status Filter */}
      <section className="map-module mx-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] py-8 md:py-16 h-[72dvh] md:h-[80dvh] relative">
        <div className="relative w-full h-full rounded-[clamp(16px,13.1831px+0.751174vw,24px)] [overflow:clip] border border-[#D0D4C8]/60 bg-[#FAF9F5]">
          <Suspense fallback={<div className="w-full h-full bg-[#F2EFE4]" />}>
            <PortfolioMapView
              projects={filteredMapProjects}
              activeProjectTitle={activeProjectTitle}
              isVisible
              embedded
              onSelectProject={handleSelectProject}
              onNavigateDetail={handleNavigateDetail}
            />
          </Suspense>

          {/* Floating Status Filter Top-Left */}
          <div className="status-filter absolute top-4 left-4 right-4 z-[15] pointer-events-none">
            {/* Desktop Filter Pills (>= 768px) */}
            <menu className="hidden md:flex flex-wrap gap-2 m-0 p-0 list-none">
              {STATUS_FILTER_OPTIONS.map((status) => {
                const isActive = activeStatus === status;
                return (
                  <li key={status}>
                    <button
                      type="button"
                      onClick={() => handleSelectStatus(status)}
                      aria-pressed={isActive}
                      className={`tag large pointer-events-auto whitespace-nowrap cursor-pointer rounded-full border text-[13.5px] leading-[1.4] px-6 py-3 md:px-7 md:py-3.5 backdrop-blur-[8px] transition-colors duration-200 ${
                        isActive
                          ? '!bg-[#D5E798] !border-[#57772E] !text-[#1E1414]'
                          : '!bg-[#FFFDF6]/70 !border-[#D0D4C8] !text-[#1E1414] hover:!bg-[#D5E798] hover:!border-[#57772E]'
                      }`}
                    >
                      {isVi ? FIELD_REPORT_UI_VI.statusLabels[status] : status}
                    </button>
                  </li>
                );
              })}
            </menu>

            {/* Mobile Filter Dropdown (< 768px) */}
            <div className="block md:hidden w-fit max-w-full pointer-events-auto">
              <button
                type="button"
                onClick={() => setMobileFilterOpen((prev) => !prev)}
                aria-expanded={mobileFilterOpen}
                className="flex items-center gap-3 rounded-full border border-[#D0D4C8] bg-[#FFFDF6]/90 backdrop-blur-[8px] px-4 py-2 text-[13px] leading-[1.4] text-[#1E1414] cursor-pointer shadow-sm"
              >
                <span>{isVi ? FIELD_REPORT_UI_VI.statusLabels[activeStatus] : activeStatus}</span>
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                  className={`text-[#57772E] transition-transform duration-300 ${
                    mobileFilterOpen ? 'rotate-180' : 'rotate-0'
                  }`}
                >
                  <path
                    d="M4 6L8 10L12 6"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              <AnimatePresence initial={false}>
                {mobileFilterOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: [0.33, 1, 0.68, 1] }}
                    className="mt-2 rounded-[16px] border border-[#D0D4C8] bg-[#FFFDF6] p-1.5 shadow-[0_12px_32px_rgba(30,20,20,0.12)] flex flex-col min-w-[190px]"
                  >
                    {STATUS_FILTER_OPTIONS.map((status) => {
                      const isActive = activeStatus === status;
                      return (
                        <button
                          key={status}
                          type="button"
                          onClick={() => handleSelectStatus(status)}
                          className={`text-left px-3.5 py-2 rounded-[12px] text-[13px] leading-[1.4] cursor-pointer transition-colors ${
                            isActive
                              ? 'bg-[#D5E798] text-[#1E1414]'
                              : 'text-[#1E1414] hover:bg-[#F5FFD5]'
                          }`}
                        >
                          {isVi ? FIELD_REPORT_UI_VI.statusLabels[status] : status}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Sticky 7-Tab Scrollspy Navigation */}
      <TabbedNav tabs={localizedFieldReport.tabs} scrollOffset={150} />

      {/* 4. 7 Field Report Sections (Regions -> Timeline) */}
      <div>
        {localizedFieldReport.sections.map((section) => (
          <section
            key={section.id}
            id={section.id}
            className="field-report-section px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] py-[clamp(3rem,2.47183rem+2.25352vw,4.5rem)]"
          >
            {/* Split 2-Col Section Header */}
            <div className="block-text split-header grid grid-cols-1 min-[940px]:grid-cols-2 items-start gap-x-8 gap-y-4">
              <h3 className="huts-h3">{section.heading}</h3>
              {section.description && (
                <p className="huts-p min-[940px]:max-w-[30rem] min-[940px]:ml-auto min-[940px]:pt-1.5">
                  {section.description}
                </p>
              )}
            </div>

            {/* Cards Grid (< 1280px: 1-col horizontal CQ, >= 1280px: 3-col cards) */}
            <div className="layout mt-[clamp(2rem,1.64789rem+1.50235vw,3rem)] grid grid-cols-1 min-[1280px]:grid-cols-3 gap-[clamp(1rem,0.823944rem+0.751174vw,1.5rem)]">
              {section.cards.map((card, cardIdx) => (
                <FieldReportCardView key={`${section.id}-card-${cardIdx}`} card={card} />
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* 5. Global PreFooterBanner & Footer (Matches PortfolioDetailPage pattern) */}
      <div className="relative z-20 mt-8">
        <PreFooterBanner />
        <Footer hasPreFooter />
      </div>
    </div>
  );
};

export default FieldReportPage;
