import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useConfiguratorStore } from '../../store/useConfiguratorStore';
import { smoothScrollTo } from '../../utils/smoothScroll';
import { SEED_STANDARD_PLANS } from '@tie/shared';
import { Menu, X } from 'lucide-react';
import { MenuType } from './navbar/navbarData';
import { PlusCrossIcon } from './navbar/PlusCrossIcon';
import { MobileMenuDrawer } from './navbar/MobileMenuDrawer';
import { HutsButton } from './HutsButton';
import portfolioIndexRaw from '../../data/portfolioIndex.json';
import developmentsIndexRaw from '../../data/developmentsIndex.json';

const VALID_DARK_HERO_PORTFOLIO_SLUGS = new Set(
  (portfolioIndexRaw as { projects?: Array<{ slug?: string; hidePage?: boolean }> }).projects
    ?.filter((p) => p.slug && !p.hidePage)
    .map((p) => p.slug as string) || []
);

const VALID_DARK_HERO_DEVELOPMENT_SLUGS = new Set(
  (developmentsIndexRaw as { developments?: Array<{ slug?: string }> }).developments
    ?.filter((d) => d.slug)
    .map((d) => d.slug as string) || []
);

const VALID_DARK_HERO_STANDARD_SLUGS = new Set([
  'adus',
  'small-bar',
  'medium-bar',
  'big-bar',
  'small-l',
  'big-l',
  'dogtrot',
  'village',
]);

function normalizeNavbarPathname(pathname: string): string {
  const pathOnly = pathname.split(/[?#]/)[0] || '/';
  return pathOnly.replace(/\/+$/, '') || '/';
}

function parseNavbarSingleSegmentSlug(pathname: string, prefix: string): string | null {
  const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = pathname.match(new RegExp(`^${escapedPrefix}/([^/]+)$`));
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

interface MegaMenuItem {
  slug: string;
  title: string;
  byline: string;
  image: string;
  isCover?: boolean;
}

const HOUSING_SOLUTIONS_ITEMS: MegaMenuItem[] = [
  {
    slug: 'starter-home',
    title: 'Starter Home',
    byline: 'An affordable, thoughtfully designed home that gets you out of your rental and into an asset',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/a0ccbe6d79faab2281bc8839f92faf3f7869f9f7-120x120.svg',
  },
  {
    slug: 'forever-home',
    title: 'Forever Home',
    byline: 'A deeply personal, multi-functional home built to last—and to host every future holiday photo',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/04f505d271689be3485b9196d07c3778cf6ae6cc-120x120.svg',
  },
  {
    slug: 'second-home',
    title: 'Second Home',
    byline: 'A retreat that recharges you, earns for you, and grows with you—whether it’s just for you or part of a rental strategy',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/562af5c7e19af3961fa43255da57792b646c0cf6-120x120.svg',
  },
  {
    slug: 'hybrid-home',
    title: 'Hybrid Home',
    byline: "A flexible home you can enjoy personally and rent when you're not there—built to fit your lifestyle",
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/507ae04cddbe0d5d50216593dd85be21ffe4135e-120x120.svg',
  },
  {
    slug: 'adu',
    title: 'ADU',
    byline: 'A versatile addition to your property that works as a rental, guest suite, or workspace—and makes your land work harder for you',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/42dcdb8469fa2e33e6a0b614be753dde8269d807-120x120.svg',
  },
  {
    slug: 'investment-property',
    title: 'Investment Property',
    byline: 'A purpose-built property designed to deliver long-term returns through smart design, sharp budgeting, and strategic development',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/ac483de1edc2945823170002b1c30ed9583e8d82-120x120.svg',
  },
  {
    slug: 'micro-hospitality',
    title: 'Micro-Hospitality',
    byline: 'A high-design, low-footprint destination where great land meets unforgettable stays—built with both guests and ROI in mind',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/c5340ae58c788a53a90232eb55d0b241fdd93478-120x120.svg',
  },
  {
    slug: 'multi-gen-compound',
    title: 'Multi-Generation Compound',
    byline: 'This isn’t about one house. It’s about designing land, relationships, and legacy.',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/510deebfe5ef8b59dc3bc901a75d659acd21f929-120x120.svg',
  },
];

const STANDARDS_ITEMS: MegaMenuItem[] = [
  {
    slug: 'what-is-a-standard',
    title: 'What is a Standard?',
    byline: 'TIE base plans that can be modified for your home site and unique lifestyle',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/34fd9ee2836af6151ba6c0b074af234f8866d5dc-1330x1330.jpg?w=320&q=80&auto=format',
    isCover: true,
  },
  {
    slug: 'adu',
    title: 'ADU',
    byline: 'Small-scale structures designed for extra space, homesteading your lot, or generating revenue',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/12b724bfd8e075d0f39a1351f31264a32328f433-1467x1410.jpg?w=320&q=80&auto=format',
    isCover: true,
  },
  {
    slug: 'small-l',
    title: 'Small L',
    byline: 'An elegant assembly of two gable-roofed forms that combines function with grandeur',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/a7b6ffca0d4814f1354cd42e4563a1f43d03e4fd-2061x1932.jpg?w=320&q=80&auto=format',
    isCover: true,
  },
  {
    slug: 'small-bar',
    title: 'Small Bar',
    byline: 'The swiss-army knife of our Standards collection. All the essentials in a beautiful, affordable package',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/49b12a1c850a40727ce6b5d105d21a8459c35389-858x858.jpg?w=320&q=80&auto=format',
    isCover: true,
  },
  {
    slug: 'medium-bar',
    title: 'Medium Bar',
    byline: 'An efficient 2.5 bedroom home that packs big functionality into a small footprint',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/3efc198a66bf6be8c3878cb1e9169689e8f974e9-564x383.png?w=320&q=80&auto=format',
    isCover: true,
  },
  {
    slug: 'big-l',
    title: 'Big L',
    byline: 'The largest Standard plan that combines the efficiency of the Small L with a grand primary suite',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/94475e5020164a6f8ab9320e043f250b2000eb0d-772x703.jpg?w=320&q=80&auto=format',
    isCover: true,
  },
  {
    slug: 'dogtrot',
    title: 'Dogtrot',
    byline: '2 bedroom design that’s marked by a clean separation of public and private functions',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/df0586016b50f5b5e25d3ac82486c15d3c68c501-1733x1733.jpg?w=320&q=80&auto=format',
    isCover: true,
  },
  {
    slug: 'village',
    title: 'Village',
    byline: 'A 3-bedroom village scheme designed for sites where there’s more than just one view or home experience',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/9ee66c5354de48ceb7b2c5e456303301ef947fbe-2367x2160.jpg?w=320&q=80&auto=format',
    isCover: true,
  },
  {
    slug: 'big-bar',
    title: 'Big Bar',
    byline: 'Organized in wings with bedrooms on either side of the public spaces with a single, long roof line',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/7d481791d6139e5f98a1455da75f6e3d63abf1d9-2233x2105.jpg?w=320&q=80&auto=format',
    isCover: true,
  },
];

const HOW_IT_WORKS_ITEMS: MegaMenuItem[] = [
  {
    slug: 'the-tie-approach',
    title: 'The TIE Approach',
    byline: 'We combine our experience in architecture, development, and placemaking to make the home design and building process better',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/1ebb28dcfaa394e36f73bf58f618a500ce9e3471-73x73.svg',
  },
  {
    slug: 'our-services',
    title: 'Our Services',
    byline: 'We simplify and streamline the home design and development process at every step of the way',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/1e6bf92926a1af6998e6faf13da24cb52902a262-73x73.svg',
  },
];

const RESOURCES_ITEMS: Array<MegaMenuItem & { href: string }> = [
  {
    slug: 'the-field-report',
    href: '/the-field-report',
    title: 'The Field Report',
    byline: 'Our living report on the status of all TIE design and development projects.',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/4a83dfcf853f60f5f49439bf329d873f3e1a9fc5-111x106.svg',
  },
  {
    slug: 'the-land-report',
    href: '/land-report',
    title: 'The Land Report',
    byline: 'Curated listings, insights, and ideas on developable land delivered to you each week',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/b282609b7a1e2b383887fdd80ccc790f30e3fd2b-117x106.svg',
  },
  {
    slug: 'tie-guides',
    href: '/guides',
    title: 'TIE Guides',
    byline: 'Learn about all things home development from land, and construction to design and financing.',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/51c01aa58e8bf9861b5afc4958530278b7302324-103x106.svg',
  },
  {
    slug: 'development-opportunities',
    href: '/developments',
    title: 'Development Opportunities',
    byline: 'Step-by-step breakdowns on bringing a property to life.',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/997745ca8c10354d1cb553c5b8c2d1b5892e0b7a-103x106.svg',
  },
  {
    slug: 'tools',
    href: '/tools',
    title: 'Tools',
    byline: 'The tools behind every TIE project.',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/e7de0f76d667f37d82a0e3656302cdd18cbfce82-340x340.svg',
  },
  {
    slug: 'space-planner',
    href: '/space-planner',
    title: 'Space Planner',
    byline: "Start from a proven layout, then tell us what you'd change.",
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/fcd324e9a54a7e8a1beed53e685a65c69c8dcea2-340x340.png',
  },
];

export const MegaMenuNavbar: React.FC = () => {
  // Dùng selector cụ thể để tránh re-render toàn bộ Navbar khi store thay đổi
  const activeTab = useConfiguratorStore((s) => s.activeTab);
  const setActiveTab = useConfiguratorStore((s) => s.setActiveTab);
  const openSolutionDetail = useConfiguratorStore((s) => s.openSolutionDetail);
  const closeSolutionDetail = useConfiguratorStore((s) => s.closeSolutionDetail);
  const openStandardDetail = useConfiguratorStore((s) => s.openStandardDetail);
  const closeStandardDetail = useConfiguratorStore((s) => s.closeStandardDetail);
  const openWhatIsAStandard = useConfiguratorStore((s) => s.openWhatIsAStandard);
  const closeWhatIsAStandard = useConfiguratorStore((s) => s.closeWhatIsAStandard);
  const selectedSolutionSlug = useConfiguratorStore((s) => s.selectedSolutionSlug);
  const selectedStandardSlug = useConfiguratorStore((s) => s.selectedStandardSlug);
  const isWhatIsAStandard = useConfiguratorStore((s) => s.isWhatIsAStandard);

  const [activeMenu, setActiveMenu] = useState<MenuType>(null);
  const lastActiveMenuRef = useRef<MenuType>('solutions');
  if (activeMenu !== null) {
    lastActiveMenuRef.current = activeMenu;
  }
  const currentMenu = activeMenu || lastActiveMenuRef.current;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [isHeaderHovered, setIsHeaderHovered] = useState(false);

  const menuCloseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Scroll listener theo cơ chế tích lũy ngưỡng (KHÔNG reset lastAnchorY khi chưa vượt ngưỡng)
  useEffect(() => {
    let lastAnchorY = window.scrollY || document.documentElement.scrollTop || 0;

    const handleScroll = () => {
      const currentY = window.scrollY || document.documentElement.scrollTop || 0;
      const diff = currentY - lastAnchorY;

      setIsScrolled(currentY > 40);

      // Luôn hiện khi ở sát đỉnh trang hoặc đang mở Mega Menu
      if (currentY <= 80 || activeMenu !== null) {
        setIsHidden(false);
        lastAnchorY = currentY;
        return;
      }

      // Chỉ đổi trạng thái và cập nhật mốc khi đã cuộn tích lũy đủ >= 12px
      if (diff >= 12 && !isHeaderHovered) {
        setIsHidden(true);
        lastAnchorY = currentY;
      } else if (diff <= -12) {
        setIsHidden(false);
        lastAnchorY = currentY;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [activeMenu, isHeaderHovered]);

  const handleHeaderMouseEnter = () => {
    if (menuCloseTimeoutRef.current) {
      clearTimeout(menuCloseTimeoutRef.current);
      menuCloseTimeoutRef.current = null;
    }
    setIsHeaderHovered(true);
    setIsHidden(false);
  };

  const handleHeaderMouseLeave = () => {
    if (menuCloseTimeoutRef.current) clearTimeout(menuCloseTimeoutRef.current);
    // Short 100ms debounce (80-120ms) to close cleanly without hanging for 2-3s
    menuCloseTimeoutRef.current = setTimeout(() => {
      setActiveMenu(null);
      setIsHeaderHovered(false);
    }, 100);
  };

  const handleItemMouseEnter = (menu: MenuType) => {
    if (menuCloseTimeoutRef.current) {
      clearTimeout(menuCloseTimeoutRef.current);
      menuCloseTimeoutRef.current = null;
    }
    setIsHeaderHovered(true);
    setIsHidden(false);
    setActiveMenu(menu);
  };

  const handleStandardItemClick = useCallback(
    (slug: string) => {
      setActiveMenu(null);
      setIsHeaderHovered(false);
      if (slug === 'what-is-a-standard') {
        openWhatIsAStandard();
        return;
      }

      const targetSlug = slug === 'adu' ? 'adus' : slug;
      openStandardDetail(targetSlug);
    },
    [openStandardDetail, openWhatIsAStandard]
  );

  const handleSolutionSelect = useCallback(
    (slug: string) => {
      setActiveMenu(null);
      setIsHeaderHovered(false);
      openSolutionDetail(slug);
    },
    [openSolutionDetail]
  );

  const scrollToSection = useCallback(
    (id: string, tab: 'home' | 'standards' | 'portfolio' | 'field-report') => {
      closeSolutionDetail();
      closeStandardDetail();
      closeWhatIsAStandard();
      setActiveTab(tab);
      setMobileMenuOpen(false);
      setActiveMenu(null);
      setIsHeaderHovered(false);
      if (id) {
        smoothScrollTo(id, { offset: -70, duration: 1.0 });
      } else {
        smoothScrollTo(0, { duration: 1.0 });
      }
    },
    [closeSolutionDetail, setActiveTab]
  );

  const navigateToPortfolio = useCallback(() => {
    closeSolutionDetail();
    closeStandardDetail();
    closeWhatIsAStandard();
    setActiveTab('portfolio');
    setMobileMenuOpen(false);
    setActiveMenu(null);
    setIsHeaderHovered(false);
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/portfolio');
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [closeSolutionDetail, closeStandardDetail, closeWhatIsAStandard, setActiveTab]);

  const navigateToFieldReport = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/the-field-report');
    }
    closeSolutionDetail();
    closeStandardDetail();
    closeWhatIsAStandard();
    setMobileMenuOpen(false);
    setActiveMenu(null);
    setIsHeaderHovered(false);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [closeSolutionDetail, closeStandardDetail, closeWhatIsAStandard]);

  const navigateToGuides = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/guides');
    }
    closeSolutionDetail();
    closeStandardDetail();
    closeWhatIsAStandard();
    setMobileMenuOpen(false);
    setActiveMenu(null);
    setIsHeaderHovered(false);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [closeSolutionDetail, closeStandardDetail, closeWhatIsAStandard]);

  const navigateToDevelopments = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/developments');
    }
    closeSolutionDetail();
    closeStandardDetail();
    closeWhatIsAStandard();
    setMobileMenuOpen(false);
    setActiveMenu(null);
    setIsHeaderHovered(false);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [closeSolutionDetail, closeStandardDetail, closeWhatIsAStandard]);

  const navigateToGetStarted = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/get-started');
    }
    closeSolutionDetail();
    closeStandardDetail();
    closeWhatIsAStandard();
    setMobileMenuOpen(false);
    setActiveMenu(null);
    setIsHeaderHovered(false);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  }, [closeSolutionDetail, closeStandardDetail, closeWhatIsAStandard]);

  const [currentPathname, setCurrentPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? normalizeNavbarPathname(window.location.pathname) : '/'
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncPath = () => {
      setCurrentPathname(normalizeNavbarPathname(window.location.pathname));
    };
    window.addEventListener('popstate', syncPath);
    return () => window.removeEventListener('popstate', syncPath);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setCurrentPathname(normalizeNavbarPathname(window.location.pathname));
  }, [activeTab, selectedSolutionSlug, selectedStandardSlug, isWhatIsAStandard]);

  const isMenuOpen = activeMenu !== null;
  const normalizedPathname = normalizeNavbarPathname(currentPathname);
  const isPortfolioIndex = normalizedPathname === '/portfolio';
  const portfolioDetailSlug = parseNavbarSingleSegmentSlug(normalizedPathname, '/portfolio');
  const developmentDetailSlug = parseNavbarSingleSegmentSlug(normalizedPathname, '/developments');
  const standardDetailSlug = parseNavbarSingleSegmentSlug(normalizedPathname, '/standards');

  const isValidPortfolioDetail =
    portfolioDetailSlug !== null && VALID_DARK_HERO_PORTFOLIO_SLUGS.has(portfolioDetailSlug);
  const isValidDevelopmentDetail =
    developmentDetailSlug !== null &&
    VALID_DARK_HERO_DEVELOPMENT_SLUGS.has(developmentDetailSlug);
  const isValidStandardDetail =
    standardDetailSlug !== null && VALID_DARK_HERO_STANDARD_SLUGS.has(standardDetailSlug);

  // Chỉ bật chế độ chữ trắng (nav-white) cho Trang chủ (/) và đúng 1-segment slug hợp lệ có Hero tối.
  // Mọi trang nền sáng và mọi đường dẫn 404 (sai slug hoặc dư segment) luôn dùng chữ tối #1E1414.
  const isDarkHeroRoute =
    normalizedPathname === '/' ||
    isValidPortfolioDetail ||
    isValidDevelopmentDetail ||
    isValidStandardDetail;

  const isSolid =
    isScrolled ||
    isHeaderHovered ||
    isMenuOpen ||
    mobileMenuOpen ||
    isWhatIsAStandard ||
    selectedSolutionSlug !== null;
  const isDarkText = isSolid || !isDarkHeroRoute;

  // Navbar chỉ ẩn khi isHidden === true VÀ người dùng KHÔNG mở menu / KHÔNG hover trên navbar / KHÔNG mở mobile drawer
  const shouldHideNavbar = isHidden && !isMenuOpen && !isHeaderHovered && !mobileMenuOpen;

  // Sibling dimming helper: dim other nav items to 60% opacity when a menu is open
  const getItemOpacityClass = (itemKey: MenuType | 'portfolio') => {
    if (!isMenuOpen) return 'opacity-100 transition-opacity duration-150';
    return activeMenu === itemKey
      ? 'opacity-100 transition-opacity duration-150'
      : 'opacity-60 hover:opacity-100 transition-opacity duration-150';
  };

  return (
    <>
      <header
        id="header"
        data-lenis-prevent
        onMouseEnter={handleHeaderMouseEnter}
        onMouseLeave={handleHeaderMouseLeave}
        style={{
          transitionProperty: 'transform, border-radius, background-color',
          transitionDuration: '550ms, 250ms, 200ms',
          transitionTimingFunction: 'cubic-bezier(0.33, 1, 0.68, 1)',
        }}
        className={`fixed top-0 left-0 right-0 z-50 will-change-transform transition-transform duration-[550ms] ease-[cubic-bezier(0.33,1,0.68,1)] ${
          shouldHideNavbar ? '-translate-y-full pointer-events-none' : 'translate-y-0 pointer-events-auto'
        } ${
          isSolid
            ? 'bg-[#FAF7ED] text-[#1E1414]'
            : isDarkText
              ? 'bg-transparent text-[#1E1414]'
              : 'bg-transparent text-[#FAF7ED]'
        } ${
          (isPortfolioIndex && isSolid) || isMenuOpen || isHeaderHovered
            ? 'rounded-b-[clamp(16px,13.1831px+0.751174vw,24px)] border-b border-[#E2DDD5]/70'
            : 'rounded-b-0 border-b-transparent'
        }`}
      >
        {/* Top Navbar Row (HUTS height: ~86px, padding py-6 px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)]) */}
        <div className="w-full py-6 px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] flex items-center justify-between">
          
          {/* Brand Logo (Bold geometric SVG: "TIE", height 36px) */}
          <a
            href="/"
            aria-label="TIE"
            onClick={(e) => {
              e.preventDefault();
              if (typeof window !== 'undefined' && window.location.pathname !== '/') {
                window.history.pushState({}, '', '/');
                window.dispatchEvent(new PopStateEvent('popstate'));
              }
              scrollToSection('', 'home');
            }}
            className={`cursor-pointer inline-flex items-center shrink-0 transition-colors duration-200 ${
              isDarkText ? 'text-[#1E1414]' : 'text-[#FAF7ED]'
            }`}
          >
            <svg
              viewBox="0 0 71 36"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="h-[30px] md:h-[36px] w-auto block transition-colors duration-200"
            >
              <path d="M0 0H26V8H17.6V36H8.4V8H0V0Z" fill="currentColor" />
              <path d="M30 0H39.2V36H30V0Z" fill="currentColor" />
              <path d="M45 0H71V7.8H54.2V14.1H68.5V21.5H54.2V28.2H71V36H45V0Z" fill="currentColor" />
            </svg>
          </a>

          {/* Right Group: Navigation Links & CTA Button gathered together */}
          <div className="flex items-center gap-x-[clamp(1.125rem,0.9rem+0.8vw,1.75rem)] ml-auto">
            
            {/* Desktop Navigation Links (HUTS typography: 14px leading-none font-normal, gap-x-6) */}
            <nav className="hidden lg:flex items-center gap-x-6 font-sans text-[14px] leading-none font-normal">
              
              {/* 1. Housing Solutions + */}
              <div
                className="relative"
                onMouseEnter={() => handleItemMouseEnter('solutions')}
              >
                <button
                  onClick={() => scrollToSection('solutions-section', 'home')}
                  className={`py-2 flex items-center gap-x-2 cursor-pointer transition-colors duration-150 ease-[cubic-bezier(0.33,1,0.68,1)] ${
                    isDarkText
                      ? 'text-[#1E1414] hover:text-[#0C310A]'
                      : 'text-[#FAF7ED] hover:text-white'
                  } ${getItemOpacityClass('solutions')}`}
                >
                  <span>Housing Solutions</span>
                  <span
                    aria-hidden="true"
                    className={`inline-flex items-center justify-center w-3 h-3 shrink-0 transition-transform duration-[400ms] ease-[cubic-bezier(0.175,0.885,0.32,1.125)] ${
                      activeMenu === 'solutions' ? 'rotate-[135deg]' : 'rotate-0'
                    }`}
                  >
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
                      <line x1="5" y1="1" x2="5" y2="9" />
                      <line x1="1" y1="5" x2="9" y2="5" />
                    </svg>
                  </span>
                </button>
              </div>

              {/* 2. Standards + */}
              <div
                className="relative"
                onMouseEnter={() => handleItemMouseEnter('standards')}
              >
                <button
                  onClick={() => scrollToSection('standards-section', 'standards')}
                  className={`py-2 flex items-center gap-x-2 cursor-pointer transition-colors duration-150 ease-[cubic-bezier(0.33,1,0.68,1)] ${
                    isDarkText
                      ? 'text-[#1E1414] hover:text-[#0C310A]'
                      : 'text-[#FAF7ED] hover:text-white'
                  } ${getItemOpacityClass('standards')}`}
                >
                  <span>Standards</span>
                  <span
                    aria-hidden="true"
                    className={`inline-flex items-center justify-center w-3 h-3 shrink-0 transition-transform duration-[400ms] ease-[cubic-bezier(0.175,0.885,0.32,1.125)] ${
                      activeMenu === 'standards' ? 'rotate-[135deg]' : 'rotate-0'
                    }`}
                  >
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
                      <line x1="5" y1="1" x2="5" y2="9" />
                      <line x1="1" y1="5" x2="9" y2="5" />
                    </svg>
                  </span>
                </button>
              </div>

              {/* 3. How It Works + */}
              <div
                className="relative"
                onMouseEnter={() => handleItemMouseEnter('how-it-works')}
              >
                <button
                  onClick={() => scrollToSection('process-section', 'home')}
                  className={`py-2 flex items-center gap-x-2 cursor-pointer transition-colors duration-150 ease-[cubic-bezier(0.33,1,0.68,1)] ${
                    isDarkText
                      ? 'text-[#1E1414] hover:text-[#0C310A]'
                      : 'text-[#FAF7ED] hover:text-white'
                  } ${getItemOpacityClass('how-it-works')}`}
                >
                  <span>How It Works</span>
                  <span
                    aria-hidden="true"
                    className={`inline-flex items-center justify-center w-3 h-3 shrink-0 transition-transform duration-[400ms] ease-[cubic-bezier(0.175,0.885,0.32,1.125)] ${
                      activeMenu === 'how-it-works' ? 'rotate-[135deg]' : 'rotate-0'
                    }`}
                  >
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
                      <line x1="5" y1="1" x2="5" y2="9" />
                      <line x1="1" y1="5" x2="9" y2="5" />
                    </svg>
                  </span>
                </button>
              </div>

              {/* 4. Portfolio */}
              <button
                onMouseEnter={() => handleItemMouseEnter(null)}
                onClick={navigateToPortfolio}
                className={`py-2 cursor-pointer transition-colors duration-150 ease-[cubic-bezier(0.33,1,0.68,1)] ${
                  isDarkText
                    ? 'text-[#1E1414] hover:text-[#0C310A]'
                    : 'text-[#FAF7ED] hover:text-white'
                } ${getItemOpacityClass('portfolio')}`}
              >
                <span>Portfolio</span>
              </button>

              {/* 5. Resources + */}
              <div
                className="relative"
                onMouseEnter={() => handleItemMouseEnter('resources')}
              >
                <button
                  onClick={() => scrollToSection('process-section', 'home')}
                  className={`py-2 flex items-center gap-x-2 cursor-pointer transition-colors duration-150 ease-[cubic-bezier(0.33,1,0.68,1)] ${
                    isDarkText
                      ? 'text-[#1E1414] hover:text-[#0C310A]'
                      : 'text-[#FAF7ED] hover:text-white'
                  } ${getItemOpacityClass('resources')}`}
                >
                  <span>Resources</span>
                  <span
                    aria-hidden="true"
                    className={`inline-flex items-center justify-center w-3 h-3 shrink-0 transition-transform duration-[400ms] ease-[cubic-bezier(0.175,0.885,0.32,1.125)] ${
                      activeMenu === 'resources' ? 'rotate-[135deg]' : 'rotate-0'
                    }`}
                  >
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
                      <line x1="5" y1="1" x2="5" y2="9" />
                      <line x1="1" y1="5" x2="9" y2="5" />
                    </svg>
                  </span>
                </button>
              </div>

            </nav>

            {/* Right CTA Button: Signature Soft Lime Pill Button with Scribble Fill Hover */}
            <HutsButton
              variant="nav"
              withArrow={false}
              to="/get-started"
              onMouseEnter={() => handleItemMouseEnter(null)}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                  return;
                }
                e.preventDefault();
                navigateToGetStarted();
              }}
              className="shrink-0 h-[38px] text-[14px] leading-none font-normal rounded-[104px]"
            >
              Get Started
            </HutsButton>

            {/* Mobile Hamburger Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={`p-2 rounded-lg lg:hidden transition-colors ${
                isDarkText
                  ? 'text-[#1E1414] hover:bg-[#F2EFE4]'
                  : 'text-[#FAF7ED] hover:bg-white/10'
              }`}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>

          </div>

        </div>

        {/* Full-width MegaMenu Dropdown Panels: 100% GPU Opacity & Transform transition */}
        <div
          data-lenis-prevent
          className={`dropdown-menu grid transition-[grid-template-rows,opacity] duration-[420ms] ease-[cubic-bezier(0.33,1,0.68,1)] ${
            isMenuOpen
              ? 'grid-rows-[1fr] opacity-100 pointer-events-auto visible'
              : 'grid-rows-[0fr] opacity-0 pointer-events-none invisible'
          }`}
        >
          <div className="overflow-hidden">
            <div className="w-full px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] pt-7 pb-12">
              <div className="relative w-full">
                {/* 1. HOUSING SOLUTIONS: 8 Archetypes */}
                <div
                  className={
                    currentMenu === 'solutions'
                      ? 'opacity-100 translate-y-0 pointer-events-auto relative z-10 transition-opacity duration-150 ease-[cubic-bezier(0.33,1,0.68,1)]'
                      : 'opacity-0 pointer-events-none absolute inset-0 invisible z-0 transition-opacity duration-150 ease-[cubic-bezier(0.33,1,0.68,1)]'
                  }
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 min-[1100px]:grid-cols-3 gap-x-8 gap-y-7">
                    {HOUSING_SOLUTIONS_ITEMS.map((item) => (
                      <a
                        key={item.slug}
                        href={`/housing-solutions/${item.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          handleSolutionSelect(item.slug);
                        }}
                        className="group grid grid-cols-[100px_1fr] gap-x-6 gap-y-2 items-start text-[#1E1414] no-underline cursor-pointer"
                      >
                        <figure className="w-[100px] h-[100px] shrink-0 rounded-[16px] bg-[#FFFDF6] border border-[#D0D4C8] overflow-hidden transition-colors duration-200 ease-[cubic-bezier(0.33,1,0.68,1)] group-hover:bg-[#D5E798] flex items-center justify-center">
                          <img
                            src={item.image}
                            alt={item.title}
                            className="w-[65%] h-[65%] object-contain select-none pointer-events-none"
                            loading="eager"
                            decoding="async"
                          />
                        </figure>
                        <div className="flex flex-col justify-center min-h-[100px] gap-1.5">
                          <span className="font-serif font-normal text-[20px] leading-[1.2] tracking-[-0.4px] text-[#1E1414] transition-colors duration-200 group-hover:text-[#57772E]">
                            {item.title}
                          </span>
                          <p className="font-sans font-normal text-[clamp(0.875rem,0.830986rem+0.187793vw,1rem)] leading-[clamp(1.225rem,1.12817rem+0.413146vw,1.5rem)] text-[#664A42]">
                            {item.byline}
                          </p>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>

                {/* 2. STANDARDS: 9 items */}
                <div
                  className={
                    currentMenu === 'standards'
                      ? 'opacity-100 translate-y-0 pointer-events-auto relative z-10 transition-opacity duration-150 ease-[cubic-bezier(0.33,1,0.68,1)]'
                      : 'opacity-0 pointer-events-none absolute inset-0 invisible z-0 transition-opacity duration-150 ease-[cubic-bezier(0.33,1,0.68,1)]'
                  }
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 min-[1100px]:grid-cols-3 gap-x-8 gap-y-7">
                    {STANDARDS_ITEMS.map((item) => {
                      const itemHref =
                        item.slug === 'what-is-a-standard'
                          ? '/what-is-a-standard'
                          : `/standards/${item.slug === 'adu' ? 'adus' : item.slug}`;
                      const isIllustration = item.slug === 'what-is-a-standard';
                      return (
                        <a
                          key={item.slug}
                          href={itemHref}
                          onClick={(e) => {
                            e.preventDefault();
                            handleStandardItemClick(item.slug);
                          }}
                          className="group grid grid-cols-[100px_1fr] gap-x-6 gap-y-2 items-start text-[#1E1414] no-underline cursor-pointer"
                        >
                          <figure
                            className={`w-[100px] h-[100px] shrink-0 rounded-[16px] bg-[#FFFDF6] border border-[#D0D4C8] overflow-hidden transition-colors duration-200 ease-[cubic-bezier(0.33,1,0.68,1)] group-hover:bg-[#D5E798] ${
                              isIllustration ? 'flex items-center justify-center' : ''
                            }`}
                          >
                            <img
                              src={item.image}
                              alt={item.title}
                              className={`${
                                isIllustration
                                  ? 'w-[65%] h-[65%] object-contain'
                                  : 'w-full h-full object-cover'
                              } select-none pointer-events-none`}
                              loading="eager"
                              decoding="async"
                            />
                          </figure>
                          <div className="flex flex-col justify-center min-h-[100px] gap-1.5">
                            <span className="font-serif font-normal text-[20px] leading-[1.2] tracking-[-0.4px] text-[#1E1414] transition-colors duration-200 group-hover:text-[#57772E]">
                              {item.title}
                            </span>
                            <p className="font-sans font-normal text-[clamp(0.875rem,0.830986rem+0.187793vw,1rem)] leading-[clamp(1.225rem,1.12817rem+0.413146vw,1.5rem)] text-[#664A42]">
                              {item.byline}
                            </p>
                          </div>
                        </a>
                      );
                    })}
                  </div>
                </div>

                {/* 3. HOW IT WORKS: 2 Columns Grid (.two-across) */}
                <div
                  className={
                    currentMenu === 'how-it-works'
                      ? 'opacity-100 translate-y-0 pointer-events-auto relative z-10 transition-opacity duration-150 ease-[cubic-bezier(0.33,1,0.68,1)]'
                      : 'opacity-0 pointer-events-none absolute inset-0 invisible z-0 transition-opacity duration-150 ease-[cubic-bezier(0.33,1,0.68,1)]'
                  }
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-7 max-w-[960px] mx-auto">
                    {HOW_IT_WORKS_ITEMS.map((item) => {
                      const targetPath =
                        item.slug === 'our-services' ? '/our-services' : '/the-tie-approach';
                      return (
                        <a
                          key={item.slug}
                          href={targetPath}
                          onClick={(e) => {
                            e.preventDefault();
                            setActiveMenu(null);
                            setIsHeaderHovered(false);
                            setMobileMenuOpen(false);
                            if (typeof window !== 'undefined') {
                              window.history.pushState({}, '', targetPath);
                              window.dispatchEvent(new PopStateEvent('popstate'));
                              window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
                            }
                          }}
                          className="group grid grid-cols-[100px_1fr] gap-x-6 gap-y-2 items-start text-[#1E1414] no-underline cursor-pointer"
                        >
                          <figure className="w-[100px] h-[100px] shrink-0 rounded-[16px] bg-[#FFFDF6] border border-[#D0D4C8] overflow-hidden transition-colors duration-200 ease-[cubic-bezier(0.33,1,0.68,1)] group-hover:bg-[#D5E798] flex items-center justify-center">
                            <img
                              src={item.image}
                              alt={item.title}
                              className="w-[65%] h-[65%] object-contain select-none pointer-events-none"
                              loading="eager"
                              decoding="async"
                            />
                          </figure>
                          <div className="flex flex-col justify-center min-h-[100px] gap-1.5">
                            <span className="font-serif font-normal text-[20px] leading-[1.2] tracking-[-0.4px] text-[#1E1414] transition-colors duration-200 group-hover:text-[#57772E]">
                              {item.title}
                            </span>
                            <p className="font-sans font-normal text-[clamp(0.875rem,0.830986rem+0.187793vw,1rem)] leading-[clamp(1.225rem,1.12817rem+0.413146vw,1.5rem)] text-[#664A42]">
                              {item.byline}
                            </p>
                          </div>
                        </a>
                      );
                    })}
                  </div>
                </div>

                {/* 4. RESOURCES: 6 items (3x2 horizontal grid matching HUTS) */}
                <div
                  className={
                    currentMenu === 'resources'
                      ? 'opacity-100 translate-y-0 pointer-events-auto relative z-10 transition-opacity duration-150 ease-[cubic-bezier(0.33,1,0.68,1)]'
                      : 'opacity-0 pointer-events-none absolute inset-0 invisible z-0 transition-opacity duration-150 ease-[cubic-bezier(0.33,1,0.68,1)]'
                  }
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 min-[1100px]:grid-cols-3 gap-x-8 gap-y-7">
                    {RESOURCES_ITEMS.map((item) => (
                      <a
                        key={item.slug}
                        href={item.href}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                            return;
                          }
                          e.preventDefault();
                          if (item.slug === 'the-field-report') {
                            navigateToFieldReport();
                          } else if (item.slug === 'tie-guides') {
                            navigateToGuides();
                          } else if (item.slug === 'development-opportunities') {
                            navigateToDevelopments();
                          } else {
                            let targetPath = item.href;
                            if (item.slug === 'space-planner' && typeof window !== 'undefined') {
                              let hasAuth = false;
                              try {
                                hasAuth = Boolean(window.localStorage.getItem('tie_auth_user'));
                              } catch {
                                hasAuth = false;
                              }
                              if (!hasAuth) {
                                targetPath = '/auth/register?return_to=%2Fspace-planner';
                              }
                            }
                            closeSolutionDetail();
                            closeStandardDetail();
                            closeWhatIsAStandard();
                            setMobileMenuOpen(false);
                            setActiveMenu(null);
                            setIsHeaderHovered(false);
                            if (typeof window !== 'undefined') {
                              window.history.pushState({}, '', targetPath);
                              window.dispatchEvent(new PopStateEvent('popstate'));
                            }
                          }
                        }}
                        className="group grid grid-cols-[100px_1fr] gap-x-6 gap-y-2 items-start text-[#1E1414] no-underline cursor-pointer"
                      >
                        <figure className="w-[100px] h-[100px] shrink-0 rounded-[16px] bg-[#FFFDF6] border border-[#D0D4C8] overflow-hidden transition-colors duration-200 ease-[cubic-bezier(0.33,1,0.68,1)] group-hover:bg-[#D5E798] flex items-center justify-center m-0">
                          <img
                            src={item.image}
                            alt={item.title}
                            className="w-[65%] h-[65%] object-contain select-none pointer-events-none"
                            loading="eager"
                            decoding="async"
                          />
                        </figure>
                        <div className="flex flex-col justify-center min-h-[100px] gap-1.5">
                          <span className="font-serif font-normal text-[20px] leading-[1.2] tracking-[-0.4px] text-[#1E1414] transition-colors duration-200 group-hover:text-[#57772E]">
                            {item.title}
                          </span>
                          <p className="font-sans font-normal text-[clamp(0.875rem,0.830986rem+0.187793vw,1rem)] leading-[clamp(1.225rem,1.12817rem+0.413146vw,1.5rem)] text-[#664A42]">
                            {item.byline}
                          </p>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Dimmed backdrop overlay when MegaMenu is active */}
      <div
        className={`fixed inset-0 bg-[#1E1414]/60 z-40 transition-opacity duration-[350ms] ease-[cubic-bezier(0.33,1,0.68,1)] [transform:translateZ(0)] ${
          isMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => {
          setActiveMenu(null);
          setIsHeaderHovered(false);
        }}
      />

      {/* Mobile Drawer Menu */}
      <MobileMenuDrawer
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        onScrollToSection={scrollToSection}
        onOpenConfigurator={navigateToGetStarted}
      />
    </>
  );
};

export default MegaMenuNavbar;
