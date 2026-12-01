import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import developmentsIndexRaw from '../data/developmentsIndex.json';
import { getLenis } from '../utils/smoothScroll';

interface AuthUser {
  email: string;
  fullName: string;
  plan?: string;
  loggedInAt?: string;
}

interface DevelopmentRecord {
  id: string;
  title: string;
  slug: string;
  readableLocation?: string;
  image?: string;
  summary?: string;
}

interface LandReportIssue {
  id: string;
  title: string;
  subtitle: string;
  dateLabel: string;
  coverImage: string;
  thumbnailImage: string;
  editorNote: string;
  parcelSlugs: string[];
}

type PublicationTab = 'Home' | 'Notes' | 'Town Guides' | 'Archive' | 'About';

const TABS: PublicationTab[] = ['Home', 'Notes', 'Town Guides', 'Archive', 'About'];
const AUTH_STORAGE_KEY = 'tie_auth_user';
const AUTH_EVENT = 'tie-auth-change';
const SUBSCRIBERS_STORAGE_KEY = 'tie_land_report_subscribers';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const developmentsList: DevelopmentRecord[] =
  (developmentsIndexRaw as { developments?: DevelopmentRecord[] }).developments || [];

function buildSanityUrl(url: string | undefined, width = 1200): string {
  if (!url) return '';
  if (!url.includes('cdn.sanity.io') || /\.svg(?:\?.*)?$/i.test(url)) return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}w=${width}&q=84&auto=format`;
}

function readAuthUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    return parsed && typeof parsed.email === 'string' && parsed.email.trim() ? parsed : null;
  } catch {
    return null;
  }
}

function navigateSpa(targetPath: string): void {
  if (typeof window === 'undefined') return;
  window.history.pushState({}, '', targetPath);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

const LAND_REPORT_ISSUES: LandReportIssue[] = [
  {
    id: 'issue-2026-09',
    title: 'The Land Report: September 21, 2026',
    subtitle:
      'A monthly field report on land, design, and development opportunities across the country.',
    dateLabel: 'SEP 21, 2026',
    coverImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/ef7e94681ee9de81a3a06b626b543c2926eb76b4-2859x1608.jpg',
    thumbnailImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/ef7e94681ee9de81a3a06b626b543c2926eb76b4-2859x1608.jpg',
    editorNote:
      'Early autumn brings crisp light across the Catskills and Hudson Valley—the ideal window to walk wooded ridgelines, check seasonal drainage, and lock in feasible parcels ahead of spring site work.',
    parcelSlugs: ['barbara-drive', 'canoe-hill', 'benton-hollow-road', 'woodland-road'],
  },
  {
    id: 'issue-2026-08',
    title: 'Ridge Lots With Ready Power & Year-Round Access',
    subtitle:
      'Four vetted upland parcels where utility proximity cuts site-development budgets by up to 30%.',
    dateLabel: 'AUG 18, 2026',
    coverImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/1159fe243b18c5b35cd5a42aaef8496424784adf-2091x1394.jpg',
    thumbnailImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/1159fe243b18c5b35cd5a42aaef8496424784adf-2091x1394.jpg',
    editorNote:
      'Long driveway runs and underground trenching quietly inflate rural budgets. This edition focuses on four parcels with clean road frontage, gentle build envelopes, and strong southern exposure.',
    parcelSlugs: ['canoe-hill', 'brush-hollow-road', 'woodard-road', 'barbara-drive'],
  },
  {
    id: 'issue-2026-07',
    title: 'Small Footprint, High Yield: ADU & Starter Lots',
    subtitle:
      'Town-friendly zoning corridors ideal for phased single-family and backyard accessory builds.',
    dateLabel: 'JUL 20, 2026',
    coverImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/04ab563b1dfe835fb05cc7ff78340793bd0f649c-1428x952.jpg',
    thumbnailImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/04ab563b1dfe835fb05cc7ff78340793bd0f649c-1428x952.jpg',
    editorNote:
      'Smaller footprints preserve mature tree canopy and compress permitting timelines. Here are four parcels paired with Small Bar and ADU site plans.',
    parcelSlugs: ['benton-hollow-road', 'woodland-road', 'barbara-drive', 'canoe-hill'],
  },
  {
    id: 'issue-2026-06',
    title: 'Spring-Fed Acreage in Delaware & Sullivan Counties',
    subtitle:
      'Waterfront buffers, natural springs, and buildable clearings two hours from the city.',
    dateLabel: 'JUN 15, 2026',
    coverImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/f94c4aa7e6be63695fa7d3f0f3794cda6098ebd3-968x645.jpg',
    thumbnailImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/f94c4aa7e6be63695fa7d3f0f3794cda6098ebd3-968x645.jpg',
    editorNote:
      'Wetland setbacks do not have to block great architecture when soil testing and house siting happen together from day one.',
    parcelSlugs: ['brush-hollow-road', 'woodard-road', 'benton-hollow-road', 'canoe-hill'],
  },
  {
    id: 'issue-2026-05',
    title: 'Why Soil Perc Tests Should Come Before Your Offer',
    subtitle:
      'A practical field dispatch on contingencies, septic sizing, and rural land due diligence.',
    dateLabel: 'MAY 19, 2026',
    coverImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/cb20f6045bd543fcfb6ddd1dab9ca1c5dfdda84d-2500x1406.jpg',
    thumbnailImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/cb20f6045bd543fcfb6ddd1dab9ca1c5dfdda84d-2500x1406.jpg',
    editorNote:
      'Before closing on raw acreage, a simple feasibility sequence saves tens of thousands in surprises. Explore four already-screened sites below.',
    parcelSlugs: ['woodland-road', 'barbara-drive', 'woodard-road', 'brush-hollow-road'],
  },
];

const FIELD_NOTES = [
  {
    id: 'note-1',
    date: 'SEP 18, 2026',
    author: 'TIE Land Team',
    body: 'Utility pole distance remains the single fastest filter during initial land screening. Keeping your primary structure within 250 feet of an existing distribution line frequently saves $25K–$45K in trenching and transformer costs.',
  },
  {
    id: 'note-2',
    date: 'SEP 10, 2026',
    author: 'TIE Studio',
    body: 'Walking parcels after a heavy rain reveals more than any topo sheet alone: seasonal rivulets, low-lying pockets, and where natural stone outcrops sit close to grade.',
  },
  {
    id: 'note-3',
    date: 'AUG 29, 2026',
    author: 'TIE Development',
    body: 'New municipal ADU allowances across Ulster and Columbia counties now allow detached 600–900 sqft studios with streamlined review when paired with pre-engineered mechanical sets.',
  },
];

const TOWN_GUIDES = [
  {
    town: 'Callicoon, NY',
    region: 'Western Catskills',
    highlight: 'Delaware River corridor, walkable main street, rolling wooded hills.',
    image:
      'https://cdn.sanity.io/images/xi1ruvdt/production/ef7e94681ee9de81a3a06b626b543c2926eb76b4-2859x1608.jpg',
    slug: 'barbara-drive',
  },
  {
    town: 'Saugerties, NY',
    region: 'Hudson Valley',
    highlight: 'Quick Thruway access, strong year-round rental occupancy, mountain meadows.',
    image:
      'https://cdn.sanity.io/images/xi1ruvdt/production/1159fe243b18c5b35cd5a42aaef8496424784adf-2091x1394.jpg',
    slug: 'canoe-hill',
  },
  {
    town: 'Livingston Manor, NY',
    region: 'Sullivan Catskills',
    highlight: 'Trout streams, thriving hospitality scene, spring-fed forested acreage.',
    image:
      'https://cdn.sanity.io/images/xi1ruvdt/production/04ab563b1dfe835fb05cc7ff78340793bd0f649c-1428x952.jpg',
    slug: 'benton-hollow-road',
  },
  {
    town: 'Bovina Center, NY',
    region: 'Delaware County',
    highlight: 'Wide pastoral valleys, starry skies, generous multi-acre build envelopes.',
    image:
      'https://cdn.sanity.io/images/xi1ruvdt/production/f94c4aa7e6be63695fa7d3f0f3794cda6098ebd3-968x645.jpg',
    slug: 'brush-hollow-road',
  },
];

export const LandReportPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<PublicationTab>('Home');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeIssue, setActiveIssue] = useState<LandReportIssue | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => readAuthUser());
  const [subscriberEmail, setSubscriberEmail] = useState('');
  const [subscribeError, setSubscribeError] = useState('');
  const [subscribedMessage, setSubscribedMessage] = useState('');
  const subscribeInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.title = 'The Land Report — TIE';
  }, []);

  useEffect(() => {
    const syncAuth = () => setAuthUser(readAuthUser());
    window.addEventListener(AUTH_EVENT, syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener(AUTH_EVENT, syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  useEffect(() => {
    if (!activeIssue) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const lenis = getLenis();
    lenis?.stop();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveIssue(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      lenis?.start();
    };
  }, [activeIssue]);

  const devBySlug = useMemo(() => {
    const map = new Map<string, DevelopmentRecord>();
    for (const dev of developmentsList) {
      map.set(dev.slug, dev);
    }
    return map;
  }, []);

  const filteredIssues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return LAND_REPORT_ISSUES;
    return LAND_REPORT_ISSUES.filter(
      (issue) =>
        issue.title.toLowerCase().includes(q) ||
        issue.subtitle.toLowerCase().includes(q) ||
        issue.dateLabel.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const latestIssue = LAND_REPORT_ISSUES[0];
  const popularIssues = useMemo(() => LAND_REPORT_ISSUES.slice(1, 5), []);

  const handleLinkClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, targetPath: string) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      e.preventDefault();
      navigateSpa(targetPath);
    },
    []
  );

  const handleSignOut = () => {
    try {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event(AUTH_EVENT));
    setAuthUser(null);
  };

  const handleScrollToSubscribe = () => {
    const el = document.getElementById('land-report-subscribe');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    setTimeout(() => {
      subscribeInputRef.current?.focus();
    }, 350);
  };

  const handleSubscribeSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleaned = subscriberEmail.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(cleaned)) {
      setSubscribeError('Please enter a valid email address.');
      return;
    }

    try {
      const existingRaw = window.localStorage.getItem(SUBSCRIBERS_STORAGE_KEY);
      const existing: Array<{ email: string; subscribedAt: string }> = existingRaw
        ? JSON.parse(existingRaw)
        : [];
      if (!existing.some((item) => item.email === cleaned)) {
        existing.push({ email: cleaned, subscribedAt: new Date().toISOString() });
        window.localStorage.setItem(SUBSCRIBERS_STORAGE_KEY, JSON.stringify(existing));
      }
    } catch {
      // Ignore storage quota / private mode
    }

    setSubscribeError('');
    setSubscribedMessage(`You're subscribed with ${cleaned}. Expect our next Land Report dispatch soon.`);
    setSubscriberEmail('');
  };

  const activeIssueParcels = useMemo(() => {
    if (!activeIssue) return [];
    return activeIssue.parcelSlugs
      .map((slug) => devBySlug.get(slug))
      .filter((item): item is DevelopmentRecord => Boolean(item));
  }, [activeIssue, devBySlug]);

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#1E1414] font-sans selection:bg-[#CBE282] selection:text-[#0C310A]">
      {/* Header ấn phẩm độc lập */}
      <header className="border-b border-[#E5E5E5] bg-[#FFFFFF] sticky top-0 z-30">
        <div className="max-w-[1160px] mx-auto px-5 sm:px-6 py-4 flex items-center justify-between gap-3">
          {/* Trái: nút TIE nhỏ đậm về / */}
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="text-[15px] font-black tracking-tight text-[#1E1414] hover:opacity-70 transition-opacity no-underline shrink-0"
          >
            TIE
          </a>

          {/* Giữa: TIE lớn đậm */}
          <a
            href="/land-report"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('Home');
              setSearchQuery('');
            }}
            className="text-[26px] font-black tracking-tight text-[#1E1414] leading-none no-underline"
          >
            TIE
          </a>

          {/* Phải: Search, Subscribe, Sign in / Account */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSearchOpen((prev) => !prev);
                if (!searchOpen && activeTab !== 'Archive') {
                  setActiveTab('Archive');
                }
              }}
              aria-label="Search Land Report issues"
              aria-expanded={searchOpen}
              className="w-9 h-9 rounded-full hover:bg-[#F5F5F4] text-[#404040] flex items-center justify-center transition-colors cursor-pointer"
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <line x1="20" y1="20" x2="16.2" y2="16.2" />
              </svg>
            </button>

            <button
              type="button"
              onClick={handleScrollToSubscribe}
              className="rounded-[8px] bg-[#57772E] hover:bg-[#476325] text-white text-[13.5px] font-medium px-3.5 sm:px-4 py-2 transition-colors cursor-pointer"
            >
              Subscribe
            </button>

            {authUser ? (
              <div className="hidden sm:flex items-center gap-2 text-[13px]">
                <span className="max-w-[140px] truncate text-[#57772E] font-medium">
                  {authUser.email}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="text-[#664A42] hover:text-[#1E1414] underline underline-offset-4 cursor-pointer"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <a
                href="/auth/login?return_to=%2Fland-report"
                onClick={(e) => handleLinkClick(e, '/auth/login?return_to=%2Fland-report')}
                className="text-[13.5px] font-medium text-[#404040] hover:text-[#1E1414] px-2 py-1.5 transition-colors no-underline"
              >
                Sign in
              </a>
            )}
          </div>
        </div>

        {/* Ô tìm kiếm bật khi click icon Search */}
        <AnimatePresence initial={false}>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-t border-[#F0F0F0]"
            >
              <div className="max-w-[1160px] mx-auto px-6 py-3 flex items-center gap-3">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Land Report issues by title, month, or topic..."
                  className="w-full rounded-[8px] border border-[#D4D4D4] focus:border-[#57772E] px-4 py-2 text-[14px] outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-[13px] text-[#664A42] hover:text-[#1E1414] shrink-0 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hàng tab căn giữa */}
        <nav
          aria-label="Land Report sections"
          className="max-w-[1160px] mx-auto px-4 flex items-center justify-center gap-5 sm:gap-7 text-[14px] overflow-x-auto"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`py-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'border-[#1E1414] text-[#1E1414] font-medium'
                    : 'border-transparent text-[#664A42] hover:text-[#1E1414]'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="max-w-[1100px] mx-auto px-5 sm:px-6 pb-20">
        {/* TAB 1: HOME */}
        {activeTab === 'Home' && (
          <>
            {/* Hero số mới nhất */}
            <section className="mt-8 rounded-[12px] overflow-hidden relative min-h-[400px] md:min-h-[460px] flex items-end md:items-center bg-[#182016]">
              <img
                src={buildSanityUrl(latestIssue.coverImage, 1800)}
                alt={latestIssue.title}
                className="absolute inset-0 w-full h-full object-cover select-none"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#111510]/85 via-[#111510]/55 to-[#111510]/15" />

              <div className="relative z-10 p-7 sm:p-10 md:p-14 max-w-[620px] text-white">
                <span className="inline-block text-[11px] uppercase tracking-[0.14em] text-[#CBE282] font-medium mb-3">
                  Latest Issue · {latestIssue.dateLabel}
                </span>
                <h1 className="font-serif font-normal text-[clamp(2rem,3.4vw+0.8rem,3.25rem)] leading-[1.08] tracking-[-0.02em] text-white">
                  {latestIssue.title}
                </h1>
                <p className="mt-4 text-[16px] md:text-[17px] leading-[1.55] text-white/85">
                  {latestIssue.subtitle}
                </p>

                <button
                  type="button"
                  onClick={() => setActiveIssue(latestIssue)}
                  className="mt-7 inline-flex items-center gap-3.5 group cursor-pointer"
                >
                  <span className="w-11 h-11 rounded-full bg-white text-[#1E1414] flex items-center justify-center text-[18px] transition-transform duration-200 group-hover:translate-x-1">
                    →
                  </span>
                  <span className="text-[12.5px] font-semibold tracking-[0.12em] uppercase text-white group-hover:text-[#CBE282] transition-colors">
                    READ THE LATEST
                  </span>
                </button>
              </div>
            </section>

            {/* Khối Most Popular + VIEW ALL */}
            <section className="mt-14">
              <div className="flex items-center justify-between pb-4 border-b border-[#E5E5E5] mb-6">
                <h2 className="font-sans font-semibold text-[16px] text-[#1E1414]">
                  Most Popular
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('Archive')}
                  className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[#664A42] hover:text-[#1E1414] transition-colors cursor-pointer"
                >
                  VIEW ALL
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {popularIssues.map((issue) => (
                  <button
                    key={issue.id}
                    type="button"
                    onClick={() => setActiveIssue(issue)}
                    className="group text-left flex items-start justify-between gap-4 py-1 cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <h3 className="font-serif font-normal text-[17px] leading-[1.28] text-[#1E1414] group-hover:text-[#57772E] transition-colors line-clamp-3">
                        {issue.title}
                      </h3>
                      <div className="mt-2.5 flex items-center gap-2 text-[11px] uppercase tracking-[0.06em] text-[#737373]">
                        <span>{issue.dateLabel}</span>
                        <span>·</span>
                        <span className="font-semibold text-[#1E1414]">TIE</span>
                      </div>
                    </div>

                    <div className="w-[74px] h-[74px] rounded-[6px] overflow-hidden bg-[#F2F2F0] shrink-0">
                      <img
                        src={buildSanityUrl(issue.thumbnailImage, 320)}
                        alt={issue.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </>
        )}

        {/* TAB 2: NOTES */}
        {activeTab === 'Notes' && (
          <section className="max-w-[680px] mx-auto mt-10 divide-y divide-[#EAEAEA]">
            <div className="pb-5">
              <h1 className="font-serif text-[32px] text-[#0C310A]">Field Notes</h1>
              <p className="text-[15px] text-[#664A42] mt-1">
                Short weekly observations from our site walks, zoning calls, and utility audits.
              </p>
            </div>
            {FIELD_NOTES.map((note) => (
              <article key={note.id} className="py-6">
                <div className="flex items-center gap-2 text-[12px] text-[#737373] mb-2">
                  <span className="font-semibold text-[#1E1414]">{note.author}</span>
                  <span>·</span>
                  <span>{note.date}</span>
                </div>
                <p className="text-[15.5px] leading-[1.68] text-[#262626]">{note.body}</p>
              </article>
            ))}
          </section>
        )}

        {/* TAB 3: TOWN GUIDES */}
        {activeTab === 'Town Guides' && (
          <section className="mt-10">
            <div className="mb-8">
              <h1 className="font-serif text-[34px] text-[#0C310A]">Town Guides</h1>
              <p className="text-[15px] text-[#664A42] mt-1">
                Rural markets where TIE tracks land inventory, builder availability, and zoning.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {TOWN_GUIDES.map((guide) => (
                <a
                  key={guide.town}
                  href={`/developments/${guide.slug}`}
                  onClick={(e) => handleLinkClick(e, `/developments/${guide.slug}`)}
                  className="group border border-[#E5E5E5] rounded-[12px] overflow-hidden bg-white hover:border-[#57772E] transition-colors no-underline block"
                >
                  <div className="aspect-[16/9] overflow-hidden bg-[#F4F4F0]">
                    <img
                      src={buildSanityUrl(guide.image, 900)}
                      alt={guide.town}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-5">
                    <span className="text-[11px] uppercase tracking-[0.08em] text-[#57772E] font-medium">
                      {guide.region}
                    </span>
                    <h2 className="font-serif text-[22px] text-[#0C310A] mt-1 group-hover:text-[#57772E] transition-colors">
                      {guide.town}
                    </h2>
                    <p className="text-[14px] text-[#664A42] mt-2 leading-[1.55]">
                      {guide.highlight}
                    </p>
                  </div>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* TAB 4: ARCHIVE */}
        {activeTab === 'Archive' && (
          <section className="max-w-[780px] mx-auto mt-10">
            <div className="flex items-end justify-between gap-4 pb-5 border-b border-[#E5E5E5]">
              <div>
                <h1 className="font-serif text-[34px] text-[#0C310A]">Archive</h1>
                <p className="text-[14.5px] text-[#664A42] mt-1">
                  {filteredIssues.length} published dispatches
                  {searchQuery.trim() ? ` matching "${searchQuery.trim()}"` : ''}
                </p>
              </div>
            </div>

            {filteredIssues.length === 0 ? (
              <p className="py-12 text-center text-[15px] text-[#664A42]">
                No Land Report issues matched your search.
              </p>
            ) : (
              <div className="divide-y divide-[#EAEAEA]">
                {filteredIssues.map((issue) => (
                  <button
                    key={issue.id}
                    type="button"
                    onClick={() => setActiveIssue(issue)}
                    className="w-full py-6 flex items-start justify-between gap-6 text-left group cursor-pointer"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="text-[11px] uppercase tracking-[0.08em] text-[#737373] mb-1.5">
                        {issue.dateLabel} · TIE
                      </div>
                      <h2 className="font-serif text-[22px] leading-[1.24] text-[#1E1414] group-hover:text-[#57772E] transition-colors">
                        {issue.title}
                      </h2>
                      <p className="text-[14.5px] text-[#664A42] mt-2 leading-[1.55]">
                        {issue.subtitle}
                      </p>
                    </div>
                    <div className="w-[104px] h-[78px] sm:w-[132px] sm:h-[92px] rounded-[8px] overflow-hidden bg-[#F3F3F1] shrink-0">
                      <img
                        src={buildSanityUrl(issue.thumbnailImage, 420)}
                        alt={issue.title}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 5: ABOUT */}
        {activeTab === 'About' && (
          <section className="max-w-[680px] mx-auto mt-10 space-y-5">
            <h1 className="font-serif text-[34px] text-[#0C310A]">About The Land Report</h1>
            <p className="text-[16px] leading-[1.7] text-[#404040]">
              The Land Report is TIE&apos;s curated publication spotlighting developable rural
              parcels, zoning insights, and architectural feasibility across the country.
            </p>
            <p className="text-[16px] leading-[1.7] text-[#404040]">
              Every featured listing is reviewed by our studio for topography, access, utility
              proximity, and pairing potential with TIE Standards—so prospective homeowners and
              developers can move from raw land to buildable clarity.
            </p>
            <div className="pt-3 flex flex-wrap gap-4">
              <a
                href="/developments"
                onClick={(e) => handleLinkClick(e, '/developments')}
                className="text-[14px] font-medium text-[#57772E] underline underline-offset-4 hover:text-[#0C310A]"
              >
                Browse Development Opportunities →
              </a>
              <a
                href="/about"
                onClick={(e) => handleLinkClick(e, '/about')}
                className="text-[14px] font-medium text-[#664A42] underline underline-offset-4 hover:text-[#0C310A]"
              >
                About TIE →
              </a>
            </div>
          </section>
        )}

        {/* Hộp đăng ký nhận bản tin cuối trang */}
        <section
          id="land-report-subscribe"
          className="mt-16 pt-12 border-t border-[#E5E5E5]"
        >
          <div className="max-w-[620px] mx-auto rounded-[16px] bg-[#FAF8F1] border border-[#E2DDD5] p-7 sm:p-9 text-center">
            <span className="text-[12px] uppercase tracking-[0.12em] text-[#57772E] font-semibold">
              Weekly Dispatch
            </span>
            <h2 className="font-serif font-normal text-[28px] sm:text-[32px] text-[#0C310A] mt-2 leading-[1.15]">
              Get curated land listings delivered to your inbox.
            </h2>
            <p className="text-[14.5px] text-[#664A42] mt-2.5 leading-[1.55]">
              Join readers tracking vetted rural parcels, site feasibility tips, and new TIE
              Development Opportunities.
            </p>

            <form
              onSubmit={handleSubscribeSubmit}
              noValidate
              className="mt-6 flex flex-col sm:flex-row gap-2.5 max-w-[460px] mx-auto"
            >
              <input
                ref={subscribeInputRef}
                type="email"
                required
                value={subscriberEmail}
                onChange={(e) => {
                  setSubscriberEmail(e.target.value);
                  if (subscribeError) setSubscribeError('');
                }}
                placeholder="Type your email..."
                aria-label="Email address for The Land Report"
                className="flex-1 rounded-[8px] bg-white border border-[#D4D4D4] focus:border-[#57772E] px-4 py-2.5 text-[14.5px] text-[#1E1414] outline-none"
              />
              <button
                type="submit"
                className="rounded-[8px] bg-[#57772E] hover:bg-[#476325] text-white text-[14px] font-medium px-5 py-2.5 transition-colors cursor-pointer shrink-0"
              >
                Subscribe
              </button>
            </form>

            {subscribeError && (
              <p role="alert" className="text-[13px] text-[#B4432C] mt-2.5">
                {subscribeError}
              </p>
            )}
            {subscribedMessage && (
              <p className="text-[13.5px] text-[#57772E] font-medium mt-3">
                {subscribedMessage}
              </p>
            )}
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 text-[13px] text-[#737373]">
            <span>©2026 TIE · The Land Report</span>
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, '/')}
              className="text-[#1E1414] hover:text-[#57772E] font-medium no-underline transition-colors"
            >
              ← Back to TIE.com
            </a>
          </div>
        </section>
      </main>

      {/* Modal đọc tóm tắt 4 lô đất tuyển chọn của từng số báo */}
      <AnimatePresence>
        {activeIssue && (
          <motion.div
            key={activeIssue.id}
            role="dialog"
            aria-modal="true"
            aria-labelledby="land-report-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setActiveIssue(null)}
            className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-6 bg-[#1E1414]/65 backdrop-blur-[8px]"
          >
            <motion.div
              data-lenis-prevent
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.25, ease: [0.33, 1, 0.68, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative bg-white border border-[#E5E5E5] rounded-[18px] max-w-[820px] w-full max-h-[86dvh] overflow-y-auto p-6 sm:p-9 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setActiveIssue(null)}
                aria-label="Close issue"
                className="absolute top-5 right-5 w-9 h-9 rounded-full border border-[#E5E5E5] bg-[#FAFAFA] hover:border-[#57772E] text-[#1E1414] flex items-center justify-center text-[20px] leading-none cursor-pointer"
              >
                ×
              </button>

              <span className="text-[11px] uppercase tracking-[0.12em] text-[#57772E] font-semibold">
                {activeIssue.dateLabel} · TIE LAND REPORT
              </span>
              <h2
                id="land-report-modal-title"
                className="font-serif text-[28px] sm:text-[34px] leading-[1.12] text-[#0C310A] mt-2 pr-10"
              >
                {activeIssue.title}
              </h2>
              <p className="text-[15.5px] leading-[1.65] text-[#664A42] mt-4">
                {activeIssue.editorNote}
              </p>

              <div className="mt-7 pt-6 border-t border-[#EAEAEA]">
                <h3 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#1E1414] mb-4">
                  4 Curated Parcels in This Dispatch
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {activeIssueParcels.map((parcel) => (
                    <a
                      key={parcel.slug}
                      href={`/developments/${parcel.slug}`}
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                          return;
                        }
                        e.preventDefault();
                        setActiveIssue(null);
                        navigateSpa(`/developments/${parcel.slug}`);
                      }}
                      className="group rounded-[12px] border border-[#E5E5E5] hover:border-[#57772E] overflow-hidden bg-[#FAF8F1] no-underline flex flex-col transition-colors"
                    >
                      <div className="aspect-[16/10] bg-[#EAE6DC] overflow-hidden">
                        <img
                          src={buildSanityUrl(parcel.image, 720)}
                          alt={parcel.title}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="p-4 flex-1 flex flex-col">
                        <span className="text-[12px] text-[#57772E] font-medium">
                          {parcel.readableLocation || 'Rural NY'}
                        </span>
                        <h4 className="font-serif text-[19px] text-[#0C310A] mt-0.5 group-hover:text-[#57772E] transition-colors">
                          {parcel.title}
                        </h4>
                        <p className="text-[13.5px] text-[#664A42] mt-1.5 leading-[1.5] line-clamp-2">
                          {parcel.summary}
                        </p>
                        <span className="mt-auto pt-3 text-[12.5px] font-medium text-[#0C310A] group-hover:text-[#57772E]">
                          View parcel breakdown →
                        </span>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LandReportPage;
