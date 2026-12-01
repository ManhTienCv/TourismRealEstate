import React, { Suspense, lazy, useCallback, useEffect, useLayoutEffect } from 'react';
import { motion } from 'framer-motion';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { getLenis, setLenis } from './utils/smoothScroll';
import { useConfiguratorStore } from './store/useConfiguratorStore';
import { MegaMenuNavbar } from './components/common/MegaMenuNavbar';
import { Footer } from './components/common/Footer';
import { HeroSection } from './components/home/HeroSection';
import { UseCaseSelector } from './components/home/UseCaseSelector';
import { NarrativeJourneySection } from './components/home/NarrativeJourneySection';
import { StandardsCatalogGrid } from './components/home/StandardsCatalogGrid';
import { RealizedPortfolioSection } from './components/home/RealizedPortfolioSection';
import { TrustMetricsSection } from './components/home/TrustMetricsSection';
import { PreFooterBanner } from './components/home/PreFooterBanner';

// Lazy-loaded sub-pages & interactive modals for optimal initial Home bundle
const PlanDetailModal = lazy(() =>
  import('./components/standards/PlanDetailModal').then((m) => ({ default: m.PlanDetailModal }))
);
const GetStartedWizard = lazy(() =>
  import('./components/configurator/GetStartedWizard').then((m) => ({ default: m.GetStartedWizard }))
);
const FieldReportPage = lazy(() =>
  import('./pages/FieldReportPage').then((m) => ({ default: m.FieldReportPage }))
);
const GuidesPage = lazy(() =>
  import('./pages/GuidesPage').then((m) => ({ default: m.GuidesPage }))
);
const GuideDetailPage = lazy(() =>
  import('./pages/GuideDetailPage').then((m) => ({ default: m.GuideDetailPage }))
);
const DevelopmentsPage = lazy(() =>
  import('./pages/DevelopmentsPage').then((m) => ({ default: m.DevelopmentsPage }))
);
const DevelopmentDetailPage = lazy(() =>
  import('./pages/DevelopmentDetailPage').then((m) => ({ default: m.DevelopmentDetailPage }))
);
const GetStartedQuizPage = lazy(() =>
  import('./pages/GetStartedQuizPage').then((m) => ({ default: m.GetStartedQuizPage }))
);
const QuizSuccessPage = lazy(() =>
  import('./pages/QuizSuccessPage').then((m) => ({ default: m.QuizSuccessPage }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const LegalPage = lazy(() =>
  import('./pages/LegalPage').then((m) => ({ default: m.LegalPage }))
);
const LandReportPage = lazy(() =>
  import('./pages/LandReportPage').then((m) => ({ default: m.LandReportPage }))
);
const ToolsLandingPage = lazy(() =>
  import('./pages/ToolsLandingPage').then((m) => ({ default: m.ToolsLandingPage }))
);
const AuthPage = lazy(() =>
  import('./pages/AuthPage').then((m) => ({ default: m.AuthPage }))
);
const SpacePlannerPage = lazy(() =>
  import('./pages/SpacePlannerPage').then((m) => ({ default: m.SpacePlannerPage }))
);
const PortfolioGalleryModal = lazy(() =>
  import('./components/portfolio/PortfolioGalleryModal').then((m) => ({ default: m.PortfolioGalleryModal }))
);
const HousingSolutionPage = lazy(() =>
  import('./components/solutions/HousingSolutionPage').then((m) => ({ default: m.HousingSolutionPage }))
);
const StandardDetailPage = lazy(() =>
  import('./components/standards/StandardDetailPage').then((m) => ({ default: m.StandardDetailPage }))
);
const WhatIsAStandardPage = lazy(() =>
  import('./components/standards/WhatIsAStandardPage').then((m) => ({ default: m.WhatIsAStandardPage }))
);
const TheApproachPage = lazy(() =>
  import('./components/how-it-works/TheApproachPage').then((m) => ({ default: m.TheApproachPage }))
);
const OurServicesPage = lazy(() =>
  import('./components/how-it-works/OurServicesPage').then((m) => ({ default: m.OurServicesPage }))
);
const PortfolioPage = lazy(() =>
  import('./pages/PortfolioPage').then((m) => ({ default: m.PortfolioPage }))
);
const PortfolioDetailPage = lazy(() =>
  import('./pages/PortfolioDetailPage').then((m) => ({ default: m.PortfolioDetailPage }))
);

const APPROACH_ROUTES = ['/the-tie-approach', '/the-huts-approach', '/how-it-works/approach'];
const SERVICES_ROUTES = ['/our-services', '/how-it-works/services'];

function parsePortfolioDetailSlug(pathname: string): string | null {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/portfolio' || !clean.startsWith('/portfolio/')) {
    return null;
  }
  const rawSlug = clean.slice('/portfolio/'.length).trim();
  if (!rawSlug) return null;
  try {
    return decodeURIComponent(rawSlug);
  } catch {
    return rawSlug;
  }
}

function parseGuideDetailSlug(pathname: string): string | null {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/guides' || !clean.startsWith('/guides/')) {
    return null;
  }
  const rawSlug = clean.slice('/guides/'.length).trim();
  if (!rawSlug) return null;
  try {
    return decodeURIComponent(rawSlug);
  } catch {
    return rawSlug;
  }
}

function parseDevelopmentDetailSlug(pathname: string): string | null {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/developments' || !clean.startsWith('/developments/')) {
    return null;
  }
  const rawSlug = clean.slice('/developments/'.length).trim();
  if (!rawSlug) return null;
  try {
    return decodeURIComponent(rawSlug);
  } catch {
    return rawSlug;
  }
}

export const App: React.FC = () => {
  const activeTab = useConfiguratorStore((s) => s.activeTab);
  const selectedSolutionSlug = useConfiguratorStore((s) => s.selectedSolutionSlug);
  const selectedStandardSlug = useConfiguratorStore((s) => s.selectedStandardSlug);
  const isWhatIsAStandard = useConfiguratorStore((s) => s.isWhatIsAStandard);
  const isConfiguratorOpen = useConfiguratorStore((s) => s.isConfiguratorOpen);
  const selectedPlanForDetail = useConfiguratorStore((s) => s.selectedPlanForDetail);
  const selectedProjectSlug = useConfiguratorStore((s) => s.selectedProjectSlug);
  const setActiveTab = useConfiguratorStore((s) => s.setActiveTab);
  const openSolutionDetail = useConfiguratorStore((s) => s.openSolutionDetail);
  const closeSolutionDetail = useConfiguratorStore((s) => s.closeSolutionDetail);
  const openStandardDetail = useConfiguratorStore((s) => s.openStandardDetail);
  const closeStandardDetail = useConfiguratorStore((s) => s.closeStandardDetail);
  const openWhatIsAStandard = useConfiguratorStore((s) => s.openWhatIsAStandard);
  const closeWhatIsAStandard = useConfiguratorStore((s) => s.closeWhatIsAStandard);
  const closeConfigurator = useConfiguratorStore((s) => s.closeConfigurator);

  const [pathname, setPathname] = React.useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [search, setSearch] = React.useState<string>(() =>
    typeof window !== 'undefined' ? window.location.search : ''
  );
  const [portfolioDetailSlug, setPortfolioDetailSlug] = React.useState<string | null>(() =>
    typeof window !== 'undefined' ? parsePortfolioDetailSlug(window.location.pathname) : null
  );
  const [guideDetailSlug, setGuideDetailSlug] = React.useState<string | null>(() =>
    typeof window !== 'undefined' ? parseGuideDetailSlug(window.location.pathname) : null
  );
  const [developmentDetailSlug, setDevelopmentDetailSlug] = React.useState<string | null>(() =>
    typeof window !== 'undefined' ? parseDevelopmentDetailSlug(window.location.pathname) : null
  );
  const normalizedPath = pathname.replace(/\/+$/, '') || '/';
  const isGetStarted =
    normalizedPath === '/get-started' || normalizedPath.startsWith('/get-started/');
  const isLandReportPage = normalizedPath === '/land-report';
  const isToolsPage = normalizedPath === '/tools';
  const isAuthRegisterPage = normalizedPath === '/auth/register';
  const isAuthLoginPage = normalizedPath === '/auth/login';
  const isSpacePlannerPage = normalizedPath === '/space-planner';
  const isStandalonePage =
    isGetStarted ||
    isLandReportPage ||
    isToolsPage ||
    isAuthRegisterPage ||
    isAuthLoginPage ||
    isSpacePlannerPage;
  const isQuizSuccess = normalizedPath === '/results/success';
  const isAboutPage = normalizedPath === '/about' || normalizedPath === '/company';
  const isContactPage = normalizedPath === '/contact';
  const isPrivacyPolicyPage = normalizedPath === '/legal/privacy-policy';
  const isTermsOfUsePage = normalizedPath === '/legal/terms-of-use';
  const isCoreStaticPage =
    isAboutPage || isContactPage || isPrivacyPolicyPage || isTermsOfUsePage;
  const isGuidesIndexPage = normalizedPath === '/guides' && !guideDetailSlug;
  const isDevelopmentsIndexPage = normalizedPath === '/developments' && !developmentDetailSlug;
  const isFieldReportPage =
    normalizedPath === '/the-field-report' || normalizedPath === '/field-report';
  const isApproachPage = APPROACH_ROUTES.includes(normalizedPath);
  const isServicesPage = SERVICES_ROUTES.includes(normalizedPath);
  const isPortfolioIndexPage = normalizedPath === '/portfolio' && !portfolioDetailSlug;
  const isPortfolioMapView = React.useMemo(() => {
    if (!isPortfolioIndexPage) return false;
    const params = new URLSearchParams(search);
    if ((params.get('project') || '').trim().length > 0) return true;
    return params.get('view') !== 'grid';
  }, [isPortfolioIndexPage, search]);

  // Sync route /housing-solutions/:slug, /standards/:slug, /what-is-a-standard, /the-tie-approach, /our-services, /portfolio, /portfolio/:slug, /field-report, /get-started, /about, /contact, /legal/*, /land-report, /tools, /auth/*, and /space-planner with browser history
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      const cleanPath = path.replace(/\/+$/, '') || '/';
      const detailSlug = parsePortfolioDetailSlug(path);
      const nextGuideSlug = parseGuideDetailSlug(path);
      const nextDevSlug = parseDevelopmentDetailSlug(path);
      setPathname(path);
      setSearch(window.location.search);
      setPortfolioDetailSlug(detailSlug);
      setGuideDetailSlug(nextGuideSlug);
      setDevelopmentDetailSlug(nextDevSlug);

      if (detailSlug) {
        closeSolutionDetail();
        closeStandardDetail();
        closeWhatIsAStandard();
        setActiveTab('portfolio');
      } else if (cleanPath === '/portfolio') {
        closeSolutionDetail();
        closeStandardDetail();
        closeWhatIsAStandard();
        setActiveTab('portfolio');
      } else if (
        nextGuideSlug ||
        cleanPath === '/guides' ||
        nextDevSlug ||
        cleanPath === '/developments'
      ) {
        closeSolutionDetail();
        closeStandardDetail();
        closeWhatIsAStandard();
      } else if (path.startsWith('/housing-solutions/')) {
        const slug = path.replace('/housing-solutions/', '').replace(/\/$/, '');
        if (slug) {
          openSolutionDetail(slug);
        }
      } else if (cleanPath === '/what-is-a-standard' || cleanPath === '/standards') {
        openWhatIsAStandard();
      } else if (path.startsWith('/standards/')) {
        let slug = path.replace('/standards/', '').replace(/\/$/, '');
        if (slug === 'adu') slug = 'adus';
        if (slug) {
          openStandardDetail(slug);
        }
      } else if (APPROACH_ROUTES.includes(cleanPath) || SERVICES_ROUTES.includes(cleanPath)) {
        closeSolutionDetail();
        closeStandardDetail();
        closeWhatIsAStandard();
      } else if (cleanPath === '/the-field-report' || cleanPath === '/field-report') {
        closeSolutionDetail();
        closeStandardDetail();
        closeWhatIsAStandard();
      } else if (
        cleanPath === '/get-started' ||
        cleanPath.startsWith('/get-started/') ||
        cleanPath === '/results/success' ||
        cleanPath === '/land-report' ||
        cleanPath === '/tools' ||
        cleanPath === '/auth/register' ||
        cleanPath === '/auth/login' ||
        cleanPath === '/space-planner'
      ) {
        closeConfigurator();
        closeSolutionDetail();
        closeStandardDetail();
        closeWhatIsAStandard();
        setActiveTab('home');
      } else if (
        cleanPath === '/about' ||
        cleanPath === '/company' ||
        cleanPath === '/contact' ||
        cleanPath === '/legal/privacy-policy' ||
        cleanPath === '/legal/terms-of-use'
      ) {
        closeSolutionDetail();
        closeStandardDetail();
        closeWhatIsAStandard();
        setActiveTab('home');
      } else if (path === '/' || path === '') {
        setActiveTab('home');
      }
    };

    const originalPushState = window.history.pushState;
    window.history.pushState = function (...args) {
      originalPushState.apply(this, args);
      const nextPath = window.location.pathname;
      setPathname(nextPath);
      setSearch(window.location.search);
      setPortfolioDetailSlug(parsePortfolioDetailSlug(nextPath));
      setGuideDetailSlug(parseGuideDetailSlug(nextPath));
      setDevelopmentDetailSlug(parseDevelopmentDetailSlug(nextPath));
    };

    const originalReplaceState = window.history.replaceState;
    window.history.replaceState = function (...args) {
      originalReplaceState.apply(this, args);
      const nextPath = window.location.pathname;
      setPathname(nextPath);
      setSearch(window.location.search);
      setPortfolioDetailSlug(parsePortfolioDetailSlug(nextPath));
      setGuideDetailSlug(parseGuideDetailSlug(nextPath));
      setDevelopmentDetailSlug(parseDevelopmentDetailSlug(nextPath));
    };

    handlePopState();
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.history.pushState = originalPushState;
      window.history.replaceState = originalReplaceState;
      window.removeEventListener('popstate', handlePopState);
    };
  }, [
    setActiveTab,
    openSolutionDetail,
    closeSolutionDetail,
    openStandardDetail,
    closeStandardDetail,
    openWhatIsAStandard,
    closeWhatIsAStandard,
    closeConfigurator,
  ]);

  // Keep pathname updated with internal store changes
  useEffect(() => {
    const nextPath = window.location.pathname;
    setPathname(nextPath);
    setSearch(window.location.search);
    setPortfolioDetailSlug(parsePortfolioDetailSlug(nextPath));
    setGuideDetailSlug(parseGuideDetailSlug(nextPath));
    setDevelopmentDetailSlug(parseDevelopmentDetailSlug(nextPath));
  }, [activeTab, selectedSolutionSlug, selectedStandardSlug, isWhatIsAStandard]);

  // Initialize Lenis Momentum / Inertia Scrolling (Matches Huts.com smooth luxury scroll physics)
  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.09,
      smoothWheel: true,
      wheelMultiplier: 1.0,
      touchMultiplier: 1.5,
    });

    setLenis(lenis);

    let rafId: number;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    // Anti-jitter: Add .lenis-scrolling to <html> while scrolling to disable card 3D hover-flip
    let scrollTimeout: ReturnType<typeof setTimeout> | null = null;
    const handleScroll = () => {
      document.documentElement.classList.add('lenis-scrolling');
      if (scrollTimeout) clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        document.documentElement.classList.remove('lenis-scrolling');
      }, 150);
    };

    lenis.on('scroll', handleScroll);
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      setLenis(null);
      window.removeEventListener('scroll', handleScroll);
      if (scrollTimeout) clearTimeout(scrollTimeout);
      document.documentElement.classList.remove('lenis-scrolling');
    };
  }, []);

  const scrollTop = useCallback(() => {
    if (typeof window === 'undefined') return;
    const lenis = getLenis();
    if (lenis) {
      lenis.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  const routeTransitionKey = isGetStarted
    ? `${normalizedPath}${search}`
    : normalizedPath !== '/'
      ? normalizedPath
      : activeTab !== 'home'
        ? `tab:${activeTab}`
        : selectedStandardSlug
          ? `std:${selectedStandardSlug}`
          : selectedSolutionSlug
            ? `sol:${selectedSolutionSlug}`
            : '/';

  useLayoutEffect(() => {
    scrollTop();
  }, [routeTransitionKey, scrollTop]);

  return (
    <div className="min-h-screen bg-[#FAF7ED] text-tie-ink flex flex-col font-sans selection:bg-tie-pine selection:text-tie-bg">
      {/* 1. Global MegaMenu Sticky Navigation Bar (hidden on standalone layouts: Quiz, Land Report, Tools, Auth, Space Planner) */}
      {!isStandalonePage && <MegaMenuNavbar />}

      {/* 2. Main Page Content (chuyển cảnh mượt theo routeTransitionKey, bảo toàn Map/Grid state trên /portfolio) */}
      <main className="flex-1 bg-[#FAF7ED]">
        <motion.div
          key={routeTransitionKey}
          initial={{ opacity: 0 }}
          animate={{
            opacity: 1,
            transition: { duration: 0.35, ease: [0.33, 1, 0.68, 1] },
          }}
        >
            {isGetStarted ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <GetStartedQuizPage />
              </Suspense>
            ) : isLandReportPage ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FFFFFF]" />}>
                <LandReportPage />
              </Suspense>
            ) : isToolsPage ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <ToolsLandingPage />
              </Suspense>
            ) : isAuthRegisterPage ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <AuthPage mode="register" />
              </Suspense>
            ) : isAuthLoginPage ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <AuthPage mode="login" />
              </Suspense>
            ) : isSpacePlannerPage ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <SpacePlannerPage />
              </Suspense>
            ) : isQuizSuccess ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <QuizSuccessPage />
              </Suspense>
            ) : isAboutPage ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <AboutPage />
              </Suspense>
            ) : isContactPage ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <ContactPage />
              </Suspense>
            ) : isPrivacyPolicyPage ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <LegalPage type="privacy" />
              </Suspense>
            ) : isTermsOfUsePage ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <LegalPage type="terms" />
              </Suspense>
            ) : portfolioDetailSlug ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <PortfolioDetailPage slug={portfolioDetailSlug} />
              </Suspense>
            ) : isPortfolioIndexPage ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <PortfolioPage />
              </Suspense>
            ) : guideDetailSlug ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <GuideDetailPage slug={guideDetailSlug} />
              </Suspense>
            ) : isGuidesIndexPage ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <GuidesPage />
              </Suspense>
            ) : developmentDetailSlug ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <DevelopmentDetailPage slug={developmentDetailSlug} />
              </Suspense>
            ) : isDevelopmentsIndexPage ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <DevelopmentsPage />
              </Suspense>
            ) : isApproachPage ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <TheApproachPage />
              </Suspense>
            ) : isServicesPage ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <OurServicesPage />
              </Suspense>
            ) : isFieldReportPage || activeTab === 'field-report' ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <FieldReportPage />
              </Suspense>
            ) : isWhatIsAStandard || activeTab === 'standards' ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <WhatIsAStandardPage />
              </Suspense>
            ) : selectedStandardSlug ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <StandardDetailPage slug={selectedStandardSlug} />
              </Suspense>
            ) : selectedSolutionSlug ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <HousingSolutionPage slug={selectedSolutionSlug} />
              </Suspense>
            ) : (
              <>
                {/* 01. Hero with wide cinematic photography, headline & pro-forma teaser */}
                <HeroSection />

                {/* 02. "Whatever type of place you have in mind" (8 Botanical white cards) */}
                <UseCaseSelector />

                {/* 03. "We do it across the country" & "Using a process built around you" (Exact Match to User Image 1) */}
                <NarrativeJourneySection />

                {/* 04. "It all starts with our Standards" (Modular 3D Axonometric cards) */}
                <StandardsCatalogGrid />

                {/* 06. "And we can build it for you on your land" (Realized Projects Photography stack) */}
                <RealizedPortfolioSection />

                {/* 07. Client Testimonial & 4 Massive Stat Counters (200K+, 18, ±5.0%, 5,000+) */}
                <TrustMetricsSection />
              </>
            )}
          </motion.div>
      </main>

      {/* Interactive Drawers & Modals (Mounted & chunk-loaded only when opened) */}
      <Suspense fallback={null}>
        {selectedPlanForDetail && <PlanDetailModal />}
        {isConfiguratorOpen && <GetStartedWizard />}
        {selectedProjectSlug && <PortfolioGalleryModal />}
      </Suspense>

      {/* PreFooterBanner & Footer Group (Always stacked above sticky sections with z-20; hidden on standalone layouts, full-viewport Map View, PortfolioDetailPage, FieldReportPage, Guides, Developments, QuizSuccessPage, and Core Static Pages) */}
      {!isPortfolioMapView &&
        !portfolioDetailSlug &&
        !guideDetailSlug &&
        !isGuidesIndexPage &&
        !developmentDetailSlug &&
        !isDevelopmentsIndexPage &&
        !isStandalonePage &&
        !isQuizSuccess &&
        !isCoreStaticPage &&
        !isFieldReportPage &&
        activeTab !== 'field-report' && (
        <div className="relative z-20">
          {!isStandalonePage && <PreFooterBanner />}
          <Footer hasPreFooter={!isStandalonePage} />
        </div>
      )}
    </div>
  );
};

export default App;
