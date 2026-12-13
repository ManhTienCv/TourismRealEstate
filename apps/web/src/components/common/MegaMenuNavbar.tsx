import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { useConfiguratorStore } from '../../store/useConfiguratorStore';
import { smoothScrollTo } from '../../utils/smoothScroll';
import { Menu, X } from 'lucide-react';
import { getStoredAuthUser, type StoredAuthUser } from '../../api/authToken';
import {
  MEGA_HOW_IT_WORKS_I18N,
  MEGA_RESOURCES_I18N,
  MEGA_SOLUTIONS_I18N,
  MEGA_STANDARDS_I18N,
  SITE_NAV_I18N,
  useLocale,
} from '../../i18n';
import { MenuType } from './navbar/navbarData';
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

function optimizeMegaMenuSanityUrl(url: string): string {
  if (!url || !url.includes('cdn.sanity.io/images/')) return url;
  const pathWithoutQuery = url.split('?')[0].toLowerCase();
  if (pathWithoutQuery.endsWith('.svg')) return url;
  try {
    const parsed = new URL(url);
    parsed.searchParams.set('w', '240');
    parsed.searchParams.set('q', '80');
    parsed.searchParams.set('auto', 'format');
    return parsed.toString();
  } catch {
    return url;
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

const MEGAMENU_PRELOAD_URLS: string[] = Array.from(
  new Set(
    [
      ...HOUSING_SOLUTIONS_ITEMS,
      ...STANDARDS_ITEMS,
      ...HOW_IT_WORKS_ITEMS,
      ...RESOURCES_ITEMS,
    ].map((item) => optimizeMegaMenuSanityUrl(item.image))
  )
);

export const MegaMenuNavbar: React.FC = () => {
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
  const [renderedMenu, setRenderedMenu] = useState<MenuType>(null);
  const [contentVisible, setContentVisible] = useState<boolean>(false);
  const [panelHeight, setPanelHeight] = useState<number>(0);
  const [panelTransitionMs, setPanelTransitionMs] = useState<number>(450);
  const [contentTransitionMs, setContentTransitionMs] = useState<number>(300);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  // Preload nhẹ toàn bộ thumbnail MegaMenu khi trình duyệt rảnh để mở tab lần đầu không bị pop-in
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;
    const preloadThumbnails = () => {
      if (cancelled) return;
      MEGAMENU_PRELOAD_URLS.forEach((src) => {
        const img = new window.Image();
        img.decoding = 'async';
        img.src = src;
      });
    };
    const winWithIdle = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof winWithIdle.requestIdleCallback === 'function') {
      const idleId = winWithIdle.requestIdleCallback(preloadThumbnails, { timeout: 1200 });
      return () => {
        cancelled = true;
        winWithIdle.cancelIdleCallback?.(idleId);
      };
    }
    const timerId = window.setTimeout(preloadThumbnails, 600);
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, []);
  const [isHidden, setIsHidden] = useState(false);
  const [isHeaderHovered, setIsHeaderHovered] = useState(false);

  const outerPanelRef = useRef<HTMLDivElement | null>(null);
  const contentMeasureRef = useRef<HTMLDivElement | null>(null);
  const activeMenuRef = useRef<MenuType>(null);
  const renderedMenuRef = useRef<MenuType>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const rafIdsRef = useRef<number[]>([]);
  const hoverIntentTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverLeaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastOpenedAtRef = useRef<number>(0);
  const isInitialOpeningRef = useRef<boolean>(false);
  const isFadingOutSwitchRef = useRef<boolean>(false);

  const clearHoverTimers = useCallback(() => {
    if (hoverIntentTimerRef.current) {
      clearTimeout(hoverIntentTimerRef.current);
      hoverIntentTimerRef.current = null;
    }
    if (hoverLeaveTimerRef.current) {
      clearTimeout(hoverLeaveTimerRef.current);
      hoverLeaveTimerRef.current = null;
    }
  }, []);

  const clearPendingTransitions = useCallback(() => {
    for (const timer of timersRef.current) {
      clearTimeout(timer);
    }
    timersRef.current = [];
    for (const rafId of rafIdsRef.current) {
      cancelAnimationFrame(rafId);
    }
    rafIdsRef.current = [];
  }, []);

  const measureContentHeight = useCallback((): number => {
    const el = contentMeasureRef.current;
    if (!el) return 0;
    return Math.max(el.scrollHeight, Math.ceil(el.getBoundingClientRect().height));
  }, []);

  useEffect(() => {
    return () => {
      clearHoverTimers();
      clearPendingTransitions();
    };
  }, [clearHoverTimers, clearPendingTransitions]);

  // Đo và cập nhật chiều cao thật của tab đang mở (cho cả Pha 2 lẫn lúc mở lần đầu)
  useLayoutEffect(() => {
    if (renderedMenu === null) {
      setPanelHeight(0);
      return;
    }

    if (isInitialOpeningRef.current) {
      // Đảm bảo frame 1 sơn xong height: 0px trước khi nâng lên scrollHeight thật
      const raf1 = requestAnimationFrame(() => {
        const raf2 = requestAnimationFrame(() => {
          isInitialOpeningRef.current = false;
          if (renderedMenuRef.current !== null && activeMenuRef.current !== null) {
            const h = measureContentHeight();
            if (h > 0) {
              setPanelHeight(h);
            }
          }
        });
        rafIdsRef.current.push(raf2);
      });
      rafIdsRef.current.push(raf1);
      return;
    }

    if (activeMenuRef.current !== null && !isFadingOutSwitchRef.current) {
      const h = measureContentHeight();
      if (h > 0) {
        setPanelHeight(h);
      }
    }
  }, [renderedMenu, measureContentHeight]);

  // Theo dõi thay đổi kích thước viewport khi MegaMenu đang mở để giữ height luôn khớp
  useEffect(() => {
    const el = contentMeasureRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      if (
        activeMenuRef.current !== null &&
        renderedMenuRef.current === activeMenuRef.current &&
        !isInitialOpeningRef.current &&
        !isFadingOutSwitchRef.current
      ) {
        const h = Math.max(el.scrollHeight, Math.ceil(el.getBoundingClientRect().height));
        if (h > 0) {
          setPanelHeight(h);
        }
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const closeMegaMenu = useCallback(() => {
    clearHoverTimers();
    if (activeMenuRef.current === null && renderedMenuRef.current === null) {
      return;
    }
    clearPendingTransitions();
    isInitialOpeningRef.current = false;
    isFadingOutSwitchRef.current = false;

    activeMenuRef.current = null;
    setActiveMenu(null);
    setContentTransitionMs(180);
    setContentVisible(false);
    setPanelTransitionMs(360);
    setPanelHeight(0);

    const resetTimer = setTimeout(() => {
      renderedMenuRef.current = null;
      setRenderedMenu(null);
    }, 370);
    timersRef.current.push(resetTimer);
  }, [clearHoverTimers, clearPendingTransitions]);

  const openOrSwitchMenu = useCallback(
    (nextMenu: Exclude<MenuType, null>) => {
      if (activeMenuRef.current === nextMenu) {
        return;
      }

      const wasClosedAtZero = renderedMenuRef.current === null;
      const wasActiveMenuNull = activeMenuRef.current === null;
      clearPendingTransitions();
      setIsHidden(false);
      lastOpenedAtRef.current = Date.now();

      // 1. Mở lần đầu (từ trạng thái đóng hoàn toàn)
      if (wasClosedAtZero) {
        isFadingOutSwitchRef.current = false;
        isInitialOpeningRef.current = true;

        activeMenuRef.current = nextMenu;
        renderedMenuRef.current = nextMenu;
        setActiveMenu(nextMenu);
        setRenderedMenu(nextMenu);
        setPanelTransitionMs(450);
        setPanelHeight(0);
        setContentTransitionMs(300);
        setContentVisible(false);

        const revealTimer = setTimeout(() => {
          setContentTransitionMs(300);
          setContentVisible(true);
        }, 100);
        timersRef.current.push(revealTimer);
        return;
      }

      // 2a. Mở lại đúng tab đang thu gọn dở -> bật mở trở lại êm
      if (renderedMenuRef.current === nextMenu) {
        isInitialOpeningRef.current = false;
        isFadingOutSwitchRef.current = false;

        activeMenuRef.current = nextMenu;
        setActiveMenu(nextMenu);
        setPanelTransitionMs(420);
        const h = measureContentHeight();
        if (h > 0) {
          setPanelHeight(h);
        }
        setContentTransitionMs(300);
        setContentVisible(false);

        const revealTimer = setTimeout(() => {
          setContentVisible(true);
        }, 80);
        timersRef.current.push(revealTimer);
        return;
      }

      // 2b. Chuyển giữa 2 tab đang mở (Pha 1: Fade-out 200ms -> Pha 2: Morph chiều cao 420ms + Fade-in 300ms)
      isInitialOpeningRef.current = false;
      isFadingOutSwitchRef.current = true;

      if (wasActiveMenuNull && outerPanelRef.current) {
        const currentVisualH = Math.ceil(outerPanelRef.current.getBoundingClientRect().height);
        setPanelTransitionMs(0);
        setPanelHeight(currentVisualH > 0 ? currentVisualH : measureContentHeight());
      }

      activeMenuRef.current = nextMenu;
      setActiveMenu(nextMenu);
      setContentTransitionMs(200);
      setContentVisible(false);

      const swapTimer = setTimeout(() => {
        isFadingOutSwitchRef.current = false;
        renderedMenuRef.current = nextMenu;
        setPanelTransitionMs(420);
        setRenderedMenu(nextMenu);

        const revealTimer = setTimeout(() => {
          setContentTransitionMs(300);
          setContentVisible(true);
        }, 80);
        timersRef.current.push(revealTimer);
      }, 200);
      timersRef.current.push(swapTimer);
    },
    [clearPendingTransitions, measureContentHeight]
  );

  const handleToggleMenu = useCallback(
    (nextMenu: Exclude<MenuType, null>) => {
      clearHoverTimers();
      if (activeMenuRef.current === nextMenu) {
        // Nếu người dùng vừa rê chuột mở rồi bấm ngay trong <260ms, giữ menu mở tránh tự đóng ngoài ý muốn
        if (Date.now() - lastOpenedAtRef.current < 260) {
          return;
        }
        closeMegaMenu();
        return;
      }
      openOrSwitchMenu(nextMenu);
    },
    [clearHoverTimers, closeMegaMenu, openOrSwitchMenu]
  );

  const handleItemHoverOpen = useCallback(
    (nextMenu: Exclude<MenuType, null>) => {
      if (hoverLeaveTimerRef.current) {
        clearTimeout(hoverLeaveTimerRef.current);
        hoverLeaveTimerRef.current = null;
      }
      if (hoverIntentTimerRef.current) {
        clearTimeout(hoverIntentTimerRef.current);
        hoverIntentTimerRef.current = null;
      }
      setIsHeaderHovered(true);
      setIsHidden(false);

      if (activeMenuRef.current === nextMenu) {
        return;
      }

      // Hover intent debounce (75ms): rê lướt qua nhanh không bị giật, dừng nhẹ là chuyển/mở 2 pha mượt
      hoverIntentTimerRef.current = setTimeout(() => {
        hoverIntentTimerRef.current = null;
        openOrSwitchMenu(nextMenu);
      }, 75);
    },
    [openOrSwitchMenu]
  );

  const handleNonDropdownHover = useCallback(() => {
    if (hoverIntentTimerRef.current) {
      clearTimeout(hoverIntentTimerRef.current);
      hoverIntentTimerRef.current = null;
    }
    if (hoverLeaveTimerRef.current) {
      clearTimeout(hoverLeaveTimerRef.current);
      hoverLeaveTimerRef.current = null;
    }
    if (activeMenuRef.current !== null || renderedMenuRef.current !== null) {
      hoverIntentTimerRef.current = setTimeout(() => {
        hoverIntentTimerRef.current = null;
        closeMegaMenu();
      }, 110);
    }
  }, [closeMegaMenu]);

  // Đóng MegaMenu khi nhấn phím Escape
  useEffect(() => {
    if (activeMenu === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeMegaMenu();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeMenu, closeMegaMenu]);

  // Scroll listener theo cơ chế tích lũy ngưỡng (KHÔNG reset lastAnchorY khi chưa vượt ngưỡng)
  useEffect(() => {
    let lastAnchorY = window.scrollY || document.documentElement.scrollTop || 0;

    const handleScroll = () => {
      const currentY = window.scrollY || document.documentElement.scrollTop || 0;
      const diff = currentY - lastAnchorY;

      setIsScrolled(currentY > 40);

      // Luôn hiện khi ở sát đỉnh trang hoặc đang mở Mega Menu
      if (currentY <= 80 || activeMenu !== null || renderedMenu !== null) {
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
  }, [activeMenu, renderedMenu, isHeaderHovered]);

  const handleHeaderMouseEnter = () => {
    if (hoverLeaveTimerRef.current) {
      clearTimeout(hoverLeaveTimerRef.current);
      hoverLeaveTimerRef.current = null;
    }
    setIsHeaderHovered(true);
    setIsHidden(false);
  };

  const handleHeaderMouseLeave = () => {
    clearHoverTimers();
    hoverLeaveTimerRef.current = setTimeout(() => {
      hoverLeaveTimerRef.current = null;
      setIsHeaderHovered(false);
      closeMegaMenu();
    }, 150);
  };

  const handleStandardItemClick = useCallback(
    (slug: string) => {
      closeMegaMenu();
      setIsHeaderHovered(false);
      if (slug === 'what-is-a-standard') {
        openWhatIsAStandard();
        return;
      }

      const targetSlug = slug === 'adu' ? 'adus' : slug;
      openStandardDetail(targetSlug);
    },
    [closeMegaMenu, openStandardDetail, openWhatIsAStandard]
  );

  const handleSolutionSelect = useCallback(
    (slug: string) => {
      closeMegaMenu();
      setIsHeaderHovered(false);
      openSolutionDetail(slug);
    },
    [closeMegaMenu, openSolutionDetail]
  );

  const scrollToSection = useCallback(
    (id: string, tab: 'home' | 'standards' | 'portfolio' | 'field-report') => {
      closeSolutionDetail();
      closeStandardDetail();
      closeWhatIsAStandard();
      setActiveTab(tab);
      setMobileMenuOpen(false);
      closeMegaMenu();
      setIsHeaderHovered(false);
      if (id) {
        smoothScrollTo(id, { offset: -70, duration: 1.0 });
      } else {
        smoothScrollTo(0, { duration: 1.0 });
      }
    },
    [closeMegaMenu, closeSolutionDetail, closeStandardDetail, closeWhatIsAStandard, setActiveTab]
  );

  const navigateToPortfolio = useCallback(() => {
    closeSolutionDetail();
    closeStandardDetail();
    closeWhatIsAStandard();
    setActiveTab('portfolio');
    setMobileMenuOpen(false);
    closeMegaMenu();
    setIsHeaderHovered(false);
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/portfolio');
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [closeMegaMenu, closeSolutionDetail, closeStandardDetail, closeWhatIsAStandard, setActiveTab]);

  const navigateToFieldReport = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/the-field-report');
    }
    closeSolutionDetail();
    closeStandardDetail();
    closeWhatIsAStandard();
    setMobileMenuOpen(false);
    closeMegaMenu();
    setIsHeaderHovered(false);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [closeMegaMenu, closeSolutionDetail, closeStandardDetail, closeWhatIsAStandard]);

  const navigateToGuides = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/guides');
    }
    closeSolutionDetail();
    closeStandardDetail();
    closeWhatIsAStandard();
    setMobileMenuOpen(false);
    closeMegaMenu();
    setIsHeaderHovered(false);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [closeMegaMenu, closeSolutionDetail, closeStandardDetail, closeWhatIsAStandard]);

  const navigateToDevelopments = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/developments');
    }
    closeSolutionDetail();
    closeStandardDetail();
    closeWhatIsAStandard();
    setMobileMenuOpen(false);
    closeMegaMenu();
    setIsHeaderHovered(false);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [closeMegaMenu, closeSolutionDetail, closeStandardDetail, closeWhatIsAStandard]);

  const navigateToGetStarted = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/get-started');
    }
    closeSolutionDetail();
    closeStandardDetail();
    closeWhatIsAStandard();
    setMobileMenuOpen(false);
    closeMegaMenu();
    setIsHeaderHovered(false);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  }, [closeMegaMenu, closeSolutionDetail, closeStandardDetail, closeWhatIsAStandard]);

  const navigateToAuthOrAccount = useCallback(
    (targetPath: string) => {
      closeSolutionDetail();
      closeStandardDetail();
      closeWhatIsAStandard();
      setMobileMenuOpen(false);
      closeMegaMenu();
      setIsHeaderHovered(false);
      if (typeof window !== 'undefined') {
        window.history.pushState({}, '', targetPath);
        window.dispatchEvent(new PopStateEvent('popstate'));
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
    },
    [closeMegaMenu, closeSolutionDetail, closeStandardDetail, closeWhatIsAStandard]
  );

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
  const isPanelVisible = activeMenu !== null || renderedMenu !== null;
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
    isPanelVisible ||
    mobileMenuOpen;
  const isDarkText = isSolid || !isDarkHeroRoute;

  // Navbar chỉ ẩn khi isHidden === true VÀ người dùng KHÔNG mở menu / KHÔNG hover trên navbar / KHÔNG mở mobile drawer
  const shouldHideNavbar =
    isHidden && !isMenuOpen && !isPanelVisible && !isHeaderHovered && !mobileMenuOpen;

  // Sibling dimming helper: dim other nav items to 60% opacity when a menu is open
  const getItemOpacityClass = (itemKey: MenuType | 'portfolio') => {
    if (!isMenuOpen) return 'opacity-100 transition-opacity duration-150';
    return activeMenu === itemKey
      ? 'opacity-100 transition-opacity duration-150'
      : 'opacity-60 hover:opacity-100 transition-opacity duration-150';
  };

  const authTargetHref = authUser ? '/account' : '/auth/login';

  return (
    <>
      <header
        id="header"
        data-tie-locale={locale}
        data-tie-editorial="true"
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
          (isPortfolioIndex && isSolid) || isMenuOpen || isPanelVisible || isHeaderHovered
            ? 'rounded-b-[clamp(16px,13.1831px+0.751174vw,24px)] border-b border-[#E2DDD5]/70'
            : 'rounded-b-0 border-b-transparent'
        }`}
      >
        {/* Top Navbar Row (HUTS height: ~86px, padding py-6 px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)]) */}
        <div className="w-full py-6 px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] flex items-center justify-between gap-4">
          {/* Left Group: Brand Logo + Bare Minimalist Locale & Account Entry (Desktop) */}
          <div className="flex items-center gap-4 xl:gap-5 shrink-0">
            {/* Brand Logo (Bold geometric SVG: "TIE", height 36px) */}
            <a
              href="/"
              aria-label="TIE"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                  return;
                }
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

            {/* Minimalist borderless VI / EN · Sign In / My Dossier cluster on desktop */}
            <div
              className={`hidden lg:inline-flex items-center gap-2.5 font-sans text-[13px] leading-none tracking-[0.01em] select-none transition-colors duration-200 ${
                isDarkText ? 'text-[#1E1414]' : 'text-[#FAF7ED]'
              }`}
            >
              <span aria-hidden="true" className="opacity-35 font-light">
                |
              </span>
              <div
                role="group"
                aria-label={navCopy.languageLabel}
                className="inline-flex items-center gap-1"
              >
                <button
                  type="button"
                  aria-pressed={locale === 'vi'}
                  onMouseEnter={handleNonDropdownHover}
                  onClick={() => setLocale('vi')}
                  className={`cursor-pointer bg-transparent border-0 p-0.5 text-current transition-opacity duration-150 ${
                    locale === 'vi'
                      ? 'opacity-100 font-semibold'
                      : 'opacity-70 hover:opacity-100 font-normal'
                  }`}
                >
                  VI
                </button>
                <span aria-hidden="true" className="opacity-40">
                  /
                </span>
                <button
                  type="button"
                  aria-pressed={locale === 'en'}
                  onMouseEnter={handleNonDropdownHover}
                  onClick={() => setLocale('en')}
                  className={`cursor-pointer bg-transparent border-0 p-0.5 text-current transition-opacity duration-150 ${
                    locale === 'en'
                      ? 'opacity-100 font-semibold'
                      : 'opacity-70 hover:opacity-100 font-normal'
                  }`}
                >
                  EN
                </button>
              </div>
              <span aria-hidden="true" className="opacity-45">
                ·
              </span>
              <a
                href={authTargetHref}
                onMouseEnter={handleNonDropdownHover}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                    return;
                  }
                  e.preventDefault();
                  navigateToAuthOrAccount(authTargetHref);
                }}
                className="opacity-75 hover:opacity-100 font-normal no-underline text-current transition-opacity duration-150 py-0.5 whitespace-nowrap"
              >
                {authUser ? navCopy.myDossier : navCopy.signIn}
              </a>
            </div>
          </div>

          {/* Right Group: Navigation Links & CTA Button gathered together */}
          <div className="flex items-center gap-x-[clamp(1rem,0.9rem+0.8vw,1.75rem)] ml-auto">
            {/* Desktop Navigation Links (HUTS typography: 14px leading-none font-normal, uniform 24px gap) */}
            <nav className="hidden lg:flex items-center gap-4 xl:gap-6 font-sans text-[14px] leading-none font-normal">
              {/* 1. Housing Solutions + (Hover-intent + Click toggle) */}
              <div
                className="relative"
                onMouseEnter={() => handleItemHoverOpen('solutions')}
              >
                <button
                  type="button"
                  aria-expanded={activeMenu === 'solutions'}
                  onClick={() => handleToggleMenu('solutions')}
                  className={`py-2 flex items-center gap-x-2 whitespace-nowrap cursor-pointer transition-colors duration-150 ease-[cubic-bezier(0.33,1,0.68,1)] ${
                    isDarkText
                      ? 'text-[#1E1414] hover:text-[#0C310A]'
                      : 'text-[#FAF7ED] hover:text-white'
                  } ${getItemOpacityClass('solutions')}`}
                >
                  <span>{navCopy.housingSolutions}</span>
                  <span
                    aria-hidden="true"
                    className={`inline-flex items-center justify-center w-3 h-3 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      activeMenu === 'solutions' ? 'rotate-45' : 'rotate-0'
                    }`}
                  >
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
                      <line x1="5" y1="1" x2="5" y2="9" />
                      <line x1="1" y1="5" x2="9" y2="5" />
                    </svg>
                  </span>
                </button>
              </div>

              {/* 2. Standards + (Hover-intent + Click toggle) */}
              <div
                className="relative"
                onMouseEnter={() => handleItemHoverOpen('standards')}
              >
                <button
                  type="button"
                  aria-expanded={activeMenu === 'standards'}
                  onClick={() => handleToggleMenu('standards')}
                  className={`py-2 flex items-center gap-x-2 whitespace-nowrap cursor-pointer transition-colors duration-150 ease-[cubic-bezier(0.33,1,0.68,1)] ${
                    isDarkText
                      ? 'text-[#1E1414] hover:text-[#0C310A]'
                      : 'text-[#FAF7ED] hover:text-white'
                  } ${getItemOpacityClass('standards')}`}
                >
                  <span>{navCopy.standards}</span>
                  <span
                    aria-hidden="true"
                    className={`inline-flex items-center justify-center w-3 h-3 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      activeMenu === 'standards' ? 'rotate-45' : 'rotate-0'
                    }`}
                  >
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
                      <line x1="5" y1="1" x2="5" y2="9" />
                      <line x1="1" y1="5" x2="9" y2="5" />
                    </svg>
                  </span>
                </button>
              </div>

              {/* 3. How It Works + (Hover-intent + Click toggle) */}
              <div
                className="relative"
                onMouseEnter={() => handleItemHoverOpen('how-it-works')}
              >
                <button
                  type="button"
                  aria-expanded={activeMenu === 'how-it-works'}
                  onClick={() => handleToggleMenu('how-it-works')}
                  className={`py-2 flex items-center gap-x-2 whitespace-nowrap cursor-pointer transition-colors duration-150 ease-[cubic-bezier(0.33,1,0.68,1)] ${
                    isDarkText
                      ? 'text-[#1E1414] hover:text-[#0C310A]'
                      : 'text-[#FAF7ED] hover:text-white'
                  } ${getItemOpacityClass('how-it-works')}`}
                >
                  <span>{navCopy.howItWorks}</span>
                  <span
                    aria-hidden="true"
                    className={`inline-flex items-center justify-center w-3 h-3 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      activeMenu === 'how-it-works' ? 'rotate-45' : 'rotate-0'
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
              <div className="relative">
                <button
                  type="button"
                  onMouseEnter={handleNonDropdownHover}
                  onClick={navigateToPortfolio}
                  className={`py-2 flex items-center whitespace-nowrap cursor-pointer transition-colors duration-150 ease-[cubic-bezier(0.33,1,0.68,1)] ${
                    isDarkText
                      ? 'text-[#1E1414] hover:text-[#0C310A]'
                      : 'text-[#FAF7ED] hover:text-white'
                  } ${getItemOpacityClass('portfolio')}`}
                >
                  <span>{navCopy.portfolio}</span>
                </button>
              </div>

              {/* 5. Resources + (Hover-intent + Click toggle) */}
              <div
                className="relative"
                onMouseEnter={() => handleItemHoverOpen('resources')}
              >
                <button
                  type="button"
                  aria-expanded={activeMenu === 'resources'}
                  onClick={() => handleToggleMenu('resources')}
                  className={`py-2 flex items-center gap-x-2 whitespace-nowrap cursor-pointer transition-colors duration-150 ease-[cubic-bezier(0.33,1,0.68,1)] ${
                    isDarkText
                      ? 'text-[#1E1414] hover:text-[#0C310A]'
                      : 'text-[#FAF7ED] hover:text-white'
                  } ${getItemOpacityClass('resources')}`}
                >
                  <span>{navCopy.resources}</span>
                  <span
                    aria-hidden="true"
                    className={`inline-flex items-center justify-center w-3 h-3 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      activeMenu === 'resources' ? 'rotate-45' : 'rotate-0'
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
              onMouseEnter={handleNonDropdownHover}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                  return;
                }
                e.preventDefault();
                navigateToGetStarted();
              }}
              className="shrink-0 h-[38px] text-[14px] leading-none font-normal rounded-[104px] whitespace-nowrap"
            >
              {navCopy.getStarted}
            </HutsButton>

            {/* Mobile Hamburger Toggle */}
            <button
              type="button"
              aria-label={mobileMenuOpen ? navCopy.closeMenuAria : navCopy.openMenuAria}
              aria-expanded={mobileMenuOpen}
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

        {/* Full-width MegaMenu Dropdown Panels: Chuyển cảnh 2 pha + Co giãn chiều cao mượt chuẩn HUTS */}
        <div
          ref={outerPanelRef}
          data-lenis-prevent
          style={{
            height: `${panelHeight}px`,
            transitionProperty: 'height',
            transitionDuration: `${panelTransitionMs}ms`,
            transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className={`dropdown-menu overflow-hidden ${
            isPanelVisible ? 'pointer-events-auto visible' : 'pointer-events-none invisible'
          }`}
        >
          <div
            ref={contentMeasureRef}
            className="w-full px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] pt-7 pb-12"
          >
            <div
              style={{
                transitionProperty: 'opacity, transform',
                transitionDuration: `${contentTransitionMs}ms`,
                transitionTimingFunction: 'cubic-bezier(0, 0, 0.2, 1)',
              }}
              className={
                contentVisible
                  ? 'opacity-100 translate-y-0 pointer-events-auto'
                  : 'opacity-0 translate-y-1.5 pointer-events-none'
              }
            >
              {/* 1. HOUSING SOLUTIONS: 8 Archetypes */}
              {renderedMenu === 'solutions' && (
                <div className="grid grid-cols-1 md:grid-cols-2 min-[1100px]:grid-cols-3 gap-x-8 gap-y-7">
                  {HOUSING_SOLUTIONS_ITEMS.map((item) => {
                    const localized = MEGA_SOLUTIONS_I18N[item.slug];
                    const itemTitle = localized ? localized.title[locale] : item.title;
                    const itemByline = localized ? localized.byline[locale] : item.byline;
                    return (
                      <a
                        key={item.slug}
                        href={`/housing-solutions/${item.slug}`}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                            return;
                          }
                          e.preventDefault();
                          handleSolutionSelect(item.slug);
                        }}
                        className="group grid grid-cols-[100px_1fr] gap-x-6 gap-y-2 items-start text-[#1E1414] no-underline cursor-pointer"
                      >
                        <figure className="w-[100px] h-[100px] shrink-0 rounded-[16px] bg-[#FFFDF6] border border-[#D0D4C8] overflow-hidden transition-colors duration-200 ease-[cubic-bezier(0.33,1,0.68,1)] group-hover:bg-[#D5E798] flex items-center justify-center">
                          <img
                            src={optimizeMegaMenuSanityUrl(item.image)}
                            alt={itemTitle}
                            className="w-[65%] h-[65%] object-contain select-none pointer-events-none"
                            loading="eager"
                            decoding="async"
                          />
                        </figure>
                        <div className="flex flex-col justify-center min-h-[100px] gap-1.5">
                          <span className="font-serif font-normal text-[20px] leading-[1.2] tracking-[-0.4px] text-[#1E1414] transition-colors duration-200 group-hover:text-[#57772E]">
                            {itemTitle}
                          </span>
                          <p className="font-sans font-normal text-[clamp(0.875rem,0.830986rem+0.187793vw,1rem)] leading-[clamp(1.225rem,1.12817rem+0.413146vw,1.5rem)] text-[#664A42]">
                            {itemByline}
                          </p>
                        </div>
                      </a>
                    );
                  })}
                </div>
              )}

              {/* 2. STANDARDS: 9 items */}
              {renderedMenu === 'standards' && (
                <div className="grid grid-cols-1 md:grid-cols-2 min-[1100px]:grid-cols-3 gap-x-8 gap-y-7">
                  {STANDARDS_ITEMS.map((item) => {
                    const localized = MEGA_STANDARDS_I18N[item.slug];
                    const itemTitle = localized ? localized.title[locale] : item.title;
                    const itemByline = localized ? localized.byline[locale] : item.byline;
                    const itemHref =
                      item.slug === 'what-is-a-standard'
                        ? '/what-is-a-standard'
                        : `/standards/${item.slug === 'adu' ? 'adus' : item.slug}`;
                    return (
                      <a
                        key={item.slug}
                        href={itemHref}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                            return;
                          }
                          e.preventDefault();
                          handleStandardItemClick(item.slug);
                        }}
                        className="group grid grid-cols-[100px_1fr] gap-x-6 gap-y-2 items-start text-[#1E1414] no-underline cursor-pointer"
                      >
                        <figure className="w-[100px] h-[100px] shrink-0 rounded-[16px] bg-[#FFFDF6] border border-[#D0D4C8] overflow-hidden transition-colors duration-200 ease-[cubic-bezier(0.33,1,0.68,1)] group-hover:bg-[#D5E798]">
                          <img
                            src={optimizeMegaMenuSanityUrl(item.image)}
                            alt={itemTitle}
                            className="w-full h-full object-cover select-none pointer-events-none"
                            loading="eager"
                            decoding="async"
                          />
                        </figure>
                        <div className="flex flex-col justify-center min-h-[100px] gap-1.5">
                          <span className="font-serif font-normal text-[20px] leading-[1.2] tracking-[-0.4px] text-[#1E1414] transition-colors duration-200 group-hover:text-[#57772E]">
                            {itemTitle}
                          </span>
                          <p className="font-sans font-normal text-[clamp(0.875rem,0.830986rem+0.187793vw,1rem)] leading-[clamp(1.225rem,1.12817rem+0.413146vw,1.5rem)] text-[#664A42]">
                            {itemByline}
                          </p>
                        </div>
                      </a>
                    );
                  })}
                </div>
              )}

              {/* 3. HOW IT WORKS: 2 Columns Grid (.two-across) */}
              {renderedMenu === 'how-it-works' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-7 max-w-[960px] mx-auto">
                  {HOW_IT_WORKS_ITEMS.map((item) => {
                    const localized = MEGA_HOW_IT_WORKS_I18N[item.slug];
                    const itemTitle = localized ? localized.title[locale] : item.title;
                    const itemByline = localized ? localized.byline[locale] : item.byline;
                    const targetPath =
                      item.slug === 'our-services' ? '/our-services' : '/the-tie-approach';
                    return (
                      <a
                        key={item.slug}
                        href={targetPath}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                            return;
                          }
                          e.preventDefault();
                          closeMegaMenu();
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
                            src={optimizeMegaMenuSanityUrl(item.image)}
                            alt={itemTitle}
                            className="w-[65%] h-[65%] object-contain select-none pointer-events-none"
                            loading="eager"
                            decoding="async"
                          />
                        </figure>
                        <div className="flex flex-col justify-center min-h-[100px] gap-1.5">
                          <span className="font-serif font-normal text-[20px] leading-[1.2] tracking-[-0.4px] text-[#1E1414] transition-colors duration-200 group-hover:text-[#57772E]">
                            {itemTitle}
                          </span>
                          <p className="font-sans font-normal text-[clamp(0.875rem,0.830986rem+0.187793vw,1rem)] leading-[clamp(1.225rem,1.12817rem+0.413146vw,1.5rem)] text-[#664A42]">
                            {itemByline}
                          </p>
                        </div>
                      </a>
                    );
                  })}
                </div>
              )}

              {/* 4. RESOURCES: 6 items (3x2 horizontal grid matching HUTS) */}
              {renderedMenu === 'resources' && (
                <div className="grid grid-cols-1 md:grid-cols-2 min-[1100px]:grid-cols-3 gap-x-8 gap-y-7">
                  {RESOURCES_ITEMS.map((item) => {
                    const localized = MEGA_RESOURCES_I18N[item.slug];
                    const itemTitle = localized ? localized.title[locale] : item.title;
                    const itemByline = localized ? localized.byline[locale] : item.byline;
                    return (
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
                            closeMegaMenu();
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
                            src={optimizeMegaMenuSanityUrl(item.image)}
                            alt={itemTitle}
                            className="w-[65%] h-[65%] object-contain select-none pointer-events-none"
                            loading="eager"
                            decoding="async"
                          />
                        </figure>
                        <div className="flex flex-col justify-center min-h-[100px] gap-1.5">
                          <span className="font-serif font-normal text-[20px] leading-[1.2] tracking-[-0.4px] text-[#1E1414] transition-colors duration-200 group-hover:text-[#57772E]">
                            {itemTitle}
                          </span>
                          <p className="font-sans font-normal text-[clamp(0.875rem,0.830986rem+0.187793vw,1rem)] leading-[clamp(1.225rem,1.12817rem+0.413146vw,1.5rem)] text-[#664A42]">
                            {itemByline}
                          </p>
                        </div>
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Dimmed backdrop overlay when MegaMenu is active */}
      <div
        aria-hidden="true"
        style={{
          transitionProperty: 'opacity',
          transitionDuration: isMenuOpen ? '400ms' : '300ms',
          transitionTimingFunction: 'cubic-bezier(0, 0, 0.2, 1)',
        }}
        className={`fixed inset-0 bg-black/40 z-40 [transform:translateZ(0)] ${
          isMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => {
          closeMegaMenu();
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
