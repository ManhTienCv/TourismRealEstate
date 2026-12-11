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
const LandEvaluatorPage = lazy(() =>
  import('./pages/LandEvaluatorPage').then((m) => ({ default: m.LandEvaluatorPage }))
);
const MyEvaluationsPage = lazy(() =>
  import('./pages/MyEvaluationsPage').then((m) => ({ default: m.MyEvaluationsPage }))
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
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);
const AdminApp = lazy(() =>
  import('./admin/AdminApp').then((m) => ({ default: m.AdminApp }))
);

const APPROACH_ROUTES = ['/the-tie-approach', '/the-huts-approach', '/how-it-works/approach'];
const SERVICES_ROUTES = ['/our-services', '/how-it-works/services'];

const VALID_HOUSING_SOLUTION_SLUGS = new Set([
  'starter-home',
  'forever-home',
  'second-home',
  'hybrid-home',
  'adu',
  'investment-property',
  'micro-hospitality',
  'multi-generational',
  'multi-gen-compound',
  'multi-generation-compound',
]);

const VALID_STANDARD_SLUGS = new Set([
  'adus',
  'small-bar',
  'medium-bar',
  'big-bar',
  'small-l',
  'big-l',
  'dogtrot',
  'village',
]);

function normalizePathname(pathname: string): string {
  const pathOnly = pathname.split(/[?#]/)[0] || '/';
  return pathOnly.replace(/\/+$/, '') || '/';
}

function parseSingleSegmentSlug(pathname: string, prefix: string): string | null {
  const clean = normalizePathname(pathname);
  const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = clean.match(new RegExp(`^${escapedPrefix}/([^/]+)$`));
  if (!match) return null;
  const rawSlug = match[1].trim();
  if (!rawSlug) return null;
  try {
    const decoded = decodeURIComponent(rawSlug);
    return decoded && !decoded.includes('/') ? decoded : null;
  } catch {
    return rawSlug.includes('/') ? null : rawSlug;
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

  const [pathname, setPathname] = React.useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [search, setSearch] = React.useState<string>(() =>
    typeof window !== 'undefined' ? window.location.search : ''
  );

  const normalizedPath = normalizePathname(pathname);
  const isHomePage = normalizedPath === '/';
  const isGetStarted = normalizedPath === '/get-started';
  const isLandReportPage = normalizedPath === '/land-report';
  const isToolsPage = normalizedPath === '/tools';
  const isAuthRegisterPage = normalizedPath === '/auth/register';
  const isAuthLoginPage = normalizedPath === '/auth/login';
  const isSpacePlannerPage = normalizedPath === '/space-planner';
  const isLandEvaluatorPage =
    normalizedPath === '/tools/land-evaluator' || normalizedPath === '/land-evaluator';
  const isMyEvaluationsPage =
    normalizedPath === '/my-evaluations' || normalizedPath === '/account';
  const isAdminRoute =
    normalizedPath === '/admin' || normalizedPath.startsWith('/admin/');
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
  const portfolioDetailSlug = parseSingleSegmentSlug(normalizedPath, '/portfolio');
  const guideDetailSlug = parseSingleSegmentSlug(normalizedPath, '/guides');
  const developmentDetailSlug = parseSingleSegmentSlug(normalizedPath, '/developments');
  const rawStandardSlug = parseSingleSegmentSlug(normalizedPath, '/standards');
  const validStandardSlug =
    rawStandardSlug && VALID_STANDARD_SLUGS.has(rawStandardSlug) ? rawStandardSlug : null;
  const rawSolutionSlug = parseSingleSegmentSlug(normalizedPath, '/housing-solutions');
  const validSolutionSlug =
    rawSolutionSlug && VALID_HOUSING_SOLUTION_SLUGS.has(rawSolutionSlug)
      ? rawSolutionSlug
      : null;
  const isPortfolioIndexPage = normalizedPath === '/portfolio';
  const isGuidesIndexPage = normalizedPath === '/guides';
  const isDevelopmentsIndexPage = normalizedPath === '/developments';
  const isFieldReportPage =
    normalizedPath === '/the-field-report' || normalizedPath === '/field-report';
  const isApproachPage = APPROACH_ROUTES.includes(normalizedPath);
  const isServicesPage = SERVICES_ROUTES.includes(normalizedPath);
  const isWhatIsAStandardPage =
    normalizedPath === '/what-is-a-standard' || normalizedPath === '/standards';
  const isNotFoundPage =
    !isHomePage &&
    !isStandalonePage &&
    !isQuizSuccess &&
    !isCoreStaticPage &&
    !portfolioDetailSlug &&
    !isPortfolioIndexPage &&
    !guideDetailSlug &&
    !isGuidesIndexPage &&
    !developmentDetailSlug &&
    !isDevelopmentsIndexPage &&
    !isApproachPage &&
    !isServicesPage &&
    !isFieldReportPage &&
    !isWhatIsAStandardPage &&
    !isLandEvaluatorPage &&
    !isMyEvaluationsPage &&
    !isAdminRoute &&
    !validStandardSlug &&
    !validSolutionSlug;
  const isPortfolioMapView = React.useMemo(() => {
    if (!isPortfolioIndexPage) return false;
    const params = new URLSearchParams(search);
    if ((params.get('project') || '').trim().length > 0) return true;
    return params.get('view') !== 'grid';
  }, [isPortfolioIndexPage, search]);

  // Sync URL with browser history and keep Zustand store aligned without mutating history on unmatched/404 paths
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      const cleanPath = normalizePathname(path);
      const nextPortfolioSlug = parseSingleSegmentSlug(cleanPath, '/portfolio');
      const nextStandardSlug = parseSingleSegmentSlug(cleanPath, '/standards');
      const nextSolutionSlug = parseSingleSegmentSlug(cleanPath, '/housing-solutions');

      setPathname(path);
      setSearch(window.location.search);

      if (nextPortfolioSlug || cleanPath === '/portfolio') {
        useConfiguratorStore.setState({
          selectedSolutionSlug: null,
          selectedStandardSlug: null,
          isWhatIsAStandard: false,
          activeTab: 'portfolio',
        });
      } else if (nextSolutionSlug && VALID_HOUSING_SOLUTION_SLUGS.has(nextSolutionSlug)) {
        useConfiguratorStore.setState({
          selectedSolutionSlug: nextSolutionSlug,
          selectedStandardSlug: null,
          isWhatIsAStandard: false,
          activeTab: 'home',
        });
      } else if (cleanPath === '/what-is-a-standard' || cleanPath === '/standards') {
        useConfiguratorStore.setState({
          selectedSolutionSlug: null,
          selectedStandardSlug: null,
          isWhatIsAStandard: true,
          activeTab: 'standards',
        });
      } else if (nextStandardSlug && VALID_STANDARD_SLUGS.has(nextStandardSlug)) {
        useConfiguratorStore.setState({
          selectedSolutionSlug: null,
          selectedStandardSlug: nextStandardSlug,
          isWhatIsAStandard: false,
          activeTab: 'home',
        });
      } else if (cleanPath === '/the-field-report' || cleanPath === '/field-report') {
        useConfiguratorStore.setState({
          selectedSolutionSlug: null,
          selectedStandardSlug: null,
          isWhatIsAStandard: false,
          activeTab: 'field-report',
        });
      } else {
        const shouldCloseWizard =
          cleanPath === '/get-started' ||
          cleanPath === '/results/success' ||
          cleanPath === '/land-report' ||
          cleanPath === '/tools' ||
          cleanPath === '/auth/register' ||
          cleanPath === '/auth/login' ||
          cleanPath === '/space-planner' ||
          cleanPath === '/admin' ||
          cleanPath.startsWith('/admin/');
        useConfiguratorStore.setState({
          selectedSolutionSlug: null,
          selectedStandardSlug: null,
          isWhatIsAStandard: false,
          activeTab: 'home',
          ...(shouldCloseWizard ? { isConfiguratorOpen: false } : {}),
        });
      }
    };

    const originalPushState = window.history.pushState;
    window.history.pushState = function (...args) {
      originalPushState.apply(this, args);
      setPathname(window.location.pathname);
      setSearch(window.location.search);
    };

    const originalReplaceState = window.history.replaceState;
    window.history.replaceState = function (...args) {
      originalReplaceState.apply(this, args);
      setPathname(window.location.pathname);
      setSearch(window.location.search);
    };

    handlePopState();
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.history.pushState = originalPushState;
      window.history.replaceState = originalReplaceState;
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  // Keep pathname updated with internal store changes
  useEffect(() => {
    setPathname(window.location.pathname);
    setSearch(window.location.search);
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

  const navigateAdmin = useCallback((to: string, replace = false) => {
    if (typeof window === 'undefined') return;
    if (replace) {
      window.history.replaceState({}, '', to);
    } else {
      window.history.pushState({}, '', to);
    }
  }, []);

  // Reset document.title khi quay lại Trang chủ qua điều hướng SPA
  useEffect(() => {
    if (isHomePage && typeof document !== 'undefined') {
      document.title = 'TIE — Modular Architecture & PropTech Platform';
    }
  }, [isHomePage]);

  if (isAdminRoute) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
        <AdminApp pathname={normalizedPath} navigate={navigateAdmin} />
      </Suspense>
    );
  }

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
            ) : isLandEvaluatorPage ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <LandEvaluatorPage />
              </Suspense>
            ) : isMyEvaluationsPage ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <MyEvaluationsPage />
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
            ) : isFieldReportPage ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <FieldReportPage />
              </Suspense>
            ) : isWhatIsAStandardPage ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <WhatIsAStandardPage />
              </Suspense>
            ) : validStandardSlug ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <StandardDetailPage slug={validStandardSlug} />
              </Suspense>
            ) : validSolutionSlug ? (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <HousingSolutionPage slug={validSolutionSlug} />
              </Suspense>
            ) : isHomePage ? (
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
            ) : (
              <Suspense fallback={<div className="min-h-screen bg-[#FAF7ED]" />}>
                <NotFoundPage />
              </Suspense>
            )}
          </motion.div>
      </main>

      {/* Interactive Drawers & Modals (Mounted & chunk-loaded only when opened) */}
      <Suspense fallback={null}>
        {selectedPlanForDetail && <PlanDetailModal />}
        {isConfiguratorOpen && <GetStartedWizard />}
        {selectedProjectSlug && <PortfolioGalleryModal />}
      </Suspense>

      {/* PreFooterBanner & Footer Group (Always stacked above sticky sections with z-20; hidden on standalone layouts, full-viewport Map View, PortfolioDetailPage, FieldReportPage, Guides, Developments, QuizSuccessPage, Core Static Pages, and NotFoundPage) */}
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
        !isMyEvaluationsPage &&
        !isNotFoundPage && (
        <div className="relative z-20">
          {!isStandalonePage && <PreFooterBanner />}
          <Footer hasPreFooter={!isStandalonePage} />
        </div>
      )}
    </div>
  );
};

export default App;
