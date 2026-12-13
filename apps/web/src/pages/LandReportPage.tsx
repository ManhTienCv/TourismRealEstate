import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ApiHttpError,
  LandReportArticleDto,
  LandReportNoteDto,
  apiClient,
} from '../api/client';
import { PreFooterBanner } from '../components/home/PreFooterBanner';
import { Footer } from '../components/common/Footer';
import { getLenis } from '../utils/smoothScroll';
import { useLocale } from '../i18n';
import { LAND_REPORT_UI_VI } from '../i18n/resourcesVi';
import {
  LAND_REPORT_ARTICLES,
  LAND_REPORT_NOTES,
  LandReportArticle,
  LandReportArticleKind,
  LandReportNote,
} from '../data/landReportData';

type PublicationTab = 'Home' | 'Town Guides' | 'Notes' | 'Archive';
type HomeSortMode = 'Latest' | 'Top';
type ArchiveFilterKind = 'All' | LandReportArticleKind;

const TABS: PublicationTab[] = ['Home', 'Town Guides', 'Notes', 'Archive'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const STATIC_LAND_REPORT_BY_SLUG = new Map(
  LAND_REPORT_ARTICLES.map((art) => [art.id, art] as const)
);

interface HydratedLandReportArticle extends LandReportArticle {
  slug?: string;
}

function mapDtoToLandReportArticle(dto: LandReportArticleDto): HydratedLandReportArticle {
  const staticFallback =
    STATIC_LAND_REPORT_BY_SLUG.get(dto.slug) || STATIC_LAND_REPORT_BY_SLUG.get(dto.id);
  const kind: LandReportArticleKind =
    dto.kind === 'TOWN_GUIDE' || dto.kindLabel === 'Town Guides'
      ? 'Town Guides'
      : 'Land Report';

  return {
    id: dto.slug || dto.id,
    slug: dto.slug || dto.id,
    kind,
    categoryLabel: dto.categoryLabel,
    townGuideNumber: dto.townGuideNumber || undefined,
    areaName: dto.areaName || undefined,
    region: dto.region || undefined,
    dateLabel: dto.dateLabel,
    monthGroup: dto.monthGroup,
    sortOrderLatest: dto.sortOrderLatest,
    topScore: dto.topScore,
    readTime: dto.readTime,
    title: dto.title,
    subtitle: dto.subtitle,
    coverImage: dto.coverImage || dto.coverImageUrl || staticFallback?.coverImage || '',
    keyTakeaways: Array.isArray(dto.keyTakeaways)
      ? dto.keyTakeaways
      : staticFallback?.keyTakeaways || [],
    sections:
      Array.isArray(dto.sections) && dto.sections.length > 0
        ? dto.sections
        : staticFallback?.sections || [],
  };
}

function mapDtoToLandReportNote(dto: LandReportNoteDto): LandReportNote {
  return {
    id: dto.id || dto.code,
    author: dto.author || 'TIE Land Research',
    date: dto.date || dto.dateLabel || '',
    body: dto.body,
    attachedArticleId: dto.attachedArticleId || dto.article?.slug || dto.articleId,
  };
}

function buildSanityUrl(url: string | undefined, width = 1200): string {
  if (!url) return '';
  if (!url.includes('cdn.sanity.io') || /\.svg(?:\?.*)?$/i.test(url)) return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}w=${width}&q=84&auto=format`;
}

function navigateSpa(targetPath: string): void {
  if (typeof window === 'undefined') return;
  window.history.pushState({}, '', targetPath);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

function scrollPageToTopSmooth(): void {
  if (typeof window === 'undefined') return;
  const lenis = getLenis();
  if (lenis) {
    lenis.scrollTo(0, { duration: 0.55 });
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

export const LandReportPage: React.FC = () => {
  const { locale, setLocale } = useLocale();
  const isVi = locale === 'vi';
  const [articles, setArticles] = useState<HydratedLandReportArticle[]>(
    () => LAND_REPORT_ARTICLES
  );
  const [notes, setNotes] = useState<LandReportNote[]>(() => LAND_REPORT_NOTES);
  const [activeTab, setActiveTab] = useState<PublicationTab>('Home');
  const [homeSort, setHomeSort] = useState<HomeSortMode>('Latest');
  const [archiveFilter, setArchiveFilter] = useState<ArchiveFilterKind>('All');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArticle, setSelectedArticle] =
    useState<HydratedLandReportArticle | null>(null);
  const [isTranslatingArticle, setIsTranslatingArticle] = useState(false);
  const [subscriberEmail, setSubscriberEmail] = useState('');
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [subscribeError, setSubscribeError] = useState('');
  const [subscribedMessage, setSubscribedMessage] = useState('');

  const subscribeInputRef = useRef<HTMLInputElement>(null);
  const headerSearchInputRef = useRef<HTMLInputElement>(null);

  // Hydrate Land Report articles & Field Notes từ PostgreSQL API (giữ static initial state 0 CLS)
  useEffect(() => {
    let cancelled = false;
    Promise.all([apiClient.getLandReports({ locale }), apiClient.getLandReportNotes()])
      .then(([apiArticles, apiNotes]) => {
        if (cancelled) return;
        if (Array.isArray(apiArticles) && apiArticles.length > 0) {
          setArticles(apiArticles.map(mapDtoToLandReportArticle));
        }
        if (Array.isArray(apiNotes) && apiNotes.length > 0) {
          setNotes(apiNotes.map(mapDtoToLandReportNote));
        }
      })
      .catch(() => {
        // Giữ fallback tĩnh nếu server tạm gián đoạn
      });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  // Đồng bộ lại bài đang mở khi người dùng chuyển VI <-> EN ngay trong trình đọc
  useEffect(() => {
    const currentSlug = selectedArticle?.slug || selectedArticle?.id;
    if (!currentSlug) return;
    let cancelled = false;
    setIsTranslatingArticle(true);
    apiClient
      .getLandReport(currentSlug, { locale })
      .then((detailDto) => {
        if (cancelled) return;
        const hydrated = mapDtoToLandReportArticle(detailDto);
        setSelectedArticle((current) =>
          current && (current.id === currentSlug || current.slug === currentSlug)
            ? hydrated
            : current
        );
      })
      .catch(() => {
        // Giữ nội dung hiện có nếu offline
      })
      .finally(() => {
        if (!cancelled) setIsTranslatingArticle(false);
      });
    return () => {
      cancelled = true;
    };
  }, [locale, selectedArticle?.id, selectedArticle?.slug]);

  // Sync document.title and close internal reader on Escape
  useEffect(() => {
    document.title = selectedArticle
      ? isVi
        ? `${selectedArticle.title} — ${LAND_REPORT_UI_VI.titleSuffix}`
        : `${selectedArticle.title} — The Land Report — TIE`
      : isVi
        ? LAND_REPORT_UI_VI.pageTitle
        : 'The Land Report — TIE';
  }, [selectedArticle, isVi]);

  useEffect(() => {
    if (!selectedArticle) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedArticle(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedArticle]);

  const articleById = useMemo(() => {
    const map = new Map<string, HydratedLandReportArticle>();
    for (const art of articles) {
      map.set(art.id, art);
      if (art.slug) {
        map.set(art.slug, art);
      }
    }
    return map;
  }, [articles]);

  const articlesSortedLatest = useMemo(
    () => [...articles].sort((a, b) => b.sortOrderLatest - a.sortOrderLatest),
    [articles]
  );

  const latestDispatch = useMemo(
    () =>
      articlesSortedLatest.find((art) => art.kind === 'Land Report') || articlesSortedLatest[0],
    [articlesSortedLatest]
  );

  const mostPopularArticles = useMemo(
    () =>
      [...articles]
        .filter((art) => art.id !== latestDispatch.id)
        .sort((a, b) => b.topScore - a.topScore)
        .slice(0, 4),
    [articles, latestDispatch.id]
  );

  const homeFeedArticles = useMemo(() => {
    const base = [...articles];
    if (homeSort === 'Top') {
      return base.sort((a, b) => b.topScore - a.topScore).slice(0, 6);
    }
    return base.sort((a, b) => b.sortOrderLatest - a.sortOrderLatest).slice(0, 6);
  }, [articles, homeSort]);

  const townGuides = useMemo(
    () => articlesSortedLatest.filter((art) => art.kind === 'Town Guides'),
    [articlesSortedLatest]
  );

  const latestTownGuide = townGuides[0];

  const archiveFilteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articlesSortedLatest.filter((art) => {
      if (archiveFilter !== 'All' && art.kind !== archiveFilter) {
        return false;
      }
      if (!q) return true;
      return (
        art.title.toLowerCase().includes(q) ||
        art.subtitle.toLowerCase().includes(q) ||
        (art.areaName || '').toLowerCase().includes(q) ||
        (art.region || '').toLowerCase().includes(q) ||
        art.categoryLabel.toLowerCase().includes(q) ||
        art.monthGroup.toLowerCase().includes(q)
      );
    });
  }, [archiveFilter, articlesSortedLatest, searchQuery]);

  const archiveGroupedByMonth = useMemo(() => {
    const groups: Array<{ month: string; items: HydratedLandReportArticle[] }> = [];
    const seenIndex = new Map<string, number>();
    for (const art of archiveFilteredArticles) {
      const idx = seenIndex.get(art.monthGroup);
      if (idx === undefined) {
        seenIndex.set(art.monthGroup, groups.length);
        groups.push({ month: art.monthGroup, items: [art] });
      } else {
        groups[idx].items.push(art);
      }
    }
    return groups;
  }, [archiveFilteredArticles]);

  const openArticleReader = useCallback(
    (article: HydratedLandReportArticle) => {
      setSelectedArticle(article);
      scrollPageToTopSmooth();
      const lookupKey = article.slug || article.id;
      setIsTranslatingArticle(true);
      apiClient
        .getLandReport(lookupKey, { locale })
        .then((detailDto) => {
          const hydrated = mapDtoToLandReportArticle(detailDto);
          setSelectedArticle((current) =>
            current && (current.id === article.id || current.slug === lookupKey)
              ? hydrated
              : current
          );
        })
        .catch(() => {
          // Giữ sections đã có trong state
        })
        .finally(() => {
          setIsTranslatingArticle(false);
        });
    },
    [locale]
  );

  const closeArticleReader = useCallback(() => {
    setSelectedArticle(null);
    scrollPageToTopSmooth();
  }, []);

  const handleTabSelect = useCallback((tab: PublicationTab) => {
    setSelectedArticle(null);
    setActiveTab(tab);
    scrollPageToTopSmooth();
  }, []);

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

  const handleScrollToSubscribe = () => {
    const el = document.getElementById('land-report-subscribe');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    setTimeout(() => {
      subscribeInputRef.current?.focus();
    }, 350);
  };

  const handleSubscribeSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubscribing) return;
    const cleaned = subscriberEmail.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(cleaned)) {
      setSubscribeError(isVi ? LAND_REPORT_UI_VI.invalidEmail : 'Please enter a valid email address.');
      return;
    }

    setSubscribeError('');
    setSubscribedMessage('');
    setIsSubscribing(true);
    try {
      const res = await apiClient.subscribeNewsletter({
        email: cleaned,
        sourcePage: '/land-report',
      });
      if (res.alreadySubscribed) {
        setSubscribedMessage(
          isVi
            ? LAND_REPORT_UI_VI.alreadySubscribed(cleaned)
            : `${cleaned} is already subscribed to The Land Report.`
        );
      } else {
        setSubscribedMessage(
          isVi
            ? LAND_REPORT_UI_VI.subscribeSuccess(cleaned)
            : `You're subscribed with ${cleaned}. Expect our next Land Report dispatch soon.`
        );
      }
      setSubscriberEmail('');
    } catch (err) {
      if (err instanceof ApiHttpError) {
        setSubscribeError(
          err.message ||
            (isVi ? LAND_REPORT_UI_VI.invalidEmail : 'Please enter a valid email address.')
        );
      } else {
        setSubscribeError(
          isVi
            ? LAND_REPORT_UI_VI.subscribeGenericError
            : 'Unable to subscribe right now. Please try again in a moment.'
        );
      }
    } finally {
      setIsSubscribing(false);
    }
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-[#FAF7ED] text-[#1E1414] font-sans selection:bg-[#CBE282] selection:text-[#0C310A] flex flex-col">
      {/* Header ấn phẩm TIE Land Report nền sáng #FAF7ED, chữ tối #1E1414 rõ ràng */}
      <header className="border-b border-[#E2DDD5] bg-[#FAF7ED]/95 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-[1180px] mx-auto px-3.5 sm:px-8 py-3.5 sm:py-4 flex items-center justify-between gap-2 sm:gap-3">
          {/* Trái: Quay về Trang chủ TIE + nút chuyển VI/EN gọn */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, '/')}
              aria-label={isVi ? LAND_REPORT_UI_VI.backHomeAria : 'Back to TIE home'}
              className="text-[13px] sm:text-[14px] font-bold tracking-[0.04em] text-[#1E1414] hover:text-[#57772E] transition-colors no-underline"
            >
              ← TIE
            </a>
            <span aria-hidden="true" className="text-[#1E1414]/25 text-[12px]">
              |
            </span>
            <div className="inline-flex items-center gap-1 text-[12px] sm:text-[12.5px] font-sans">
              <button
                type="button"
                onClick={() => setLocale('vi')}
                aria-pressed={locale === 'vi'}
                className={`cursor-pointer transition-opacity ${
                  locale === 'vi' ? 'font-semibold text-[#0C310A] opacity-100' : 'text-[#664A42] opacity-65 hover:opacity-100'
                }`}
              >
                VI
              </button>
              <span aria-hidden="true" className="text-[#664A42]/45">
                /
              </span>
              <button
                type="button"
                onClick={() => setLocale('en')}
                aria-pressed={locale === 'en'}
                className={`cursor-pointer transition-opacity ${
                  locale === 'en' ? 'font-semibold text-[#0C310A] opacity-100' : 'text-[#664A42] opacity-65 hover:opacity-100'
                }`}
              >
                EN
              </button>
            </div>
          </div>

          {/* Giữa: Tiêu đề ấn phẩm */}
          <button
            type="button"
            onClick={() => {
              setSelectedArticle(null);
              setActiveTab('Home');
              setSearchQuery('');
              scrollPageToTopSmooth();
            }}
            className="font-serif text-[16px] sm:text-[24px] font-normal tracking-[-0.02em] text-[#1E1414] hover:text-[#0C310A] leading-none cursor-pointer truncate min-w-0"
          >
            {isVi ? LAND_REPORT_UI_VI.publicationName : 'The Land Report'}
          </button>

          {/* Phải: Search + Subscribe */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSelectedArticle(null);
                setActiveTab('Archive');
                setSearchOpen((prev) => {
                  const next = !prev;
                  if (next) {
                    setTimeout(() => headerSearchInputRef.current?.focus(), 120);
                  }
                  return next;
                });
              }}
              aria-label={isVi ? LAND_REPORT_UI_VI.searchAria : 'Search Land Report articles'}
              aria-expanded={searchOpen}
              className="w-9 h-9 rounded-full hover:bg-[#EAE5D7] text-[#1E1414] flex items-center justify-center transition-colors cursor-pointer"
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
              className="rounded-full bg-[#0C310A] hover:bg-[#57772E] text-[#FAF7ED] text-[12px] sm:text-[13px] font-medium px-3 sm:px-4 py-1.5 sm:py-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              {isVi ? (
                <>
                  <span className="sm:hidden">Đăng ký</span>
                  <span className="hidden sm:inline">{LAND_REPORT_UI_VI.subscribeBtn}</span>
                </>
              ) : (
                'Subscribe'
              )}
            </button>
          </div>
        </div>

        {/* Thanh tìm kiếm nhanh trên header */}
        <AnimatePresence initial={false}>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-t border-[#E2DDD5]"
            >
              <div className="max-w-[1180px] mx-auto px-5 sm:px-8 py-3 flex items-center gap-3">
                <input
                  ref={headerSearchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (activeTab !== 'Archive') {
                      setActiveTab('Archive');
                    }
                    if (selectedArticle) {
                      setSelectedArticle(null);
                    }
                  }}
                  placeholder={
                    isVi
                      ? LAND_REPORT_UI_VI.searchPlaceholder
                      : 'Search dispatches & town guides by title, region, or month...'
                  }
                  className="w-full rounded-xl bg-white/80 border border-[#D0D4C8] focus:border-[#57772E] px-4 py-2 text-[14px] text-[#1E1414] outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-[13px] text-[#664A42] hover:text-[#1E1414] shrink-0 cursor-pointer"
                  >
                    {isVi ? LAND_REPORT_UI_VI.clearBtn : 'Clear'}
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Thanh điều hướng 4 tab: Home | Town Guides | Notes | Archive */}
        <nav
          aria-label={isVi ? LAND_REPORT_UI_VI.sectionsNavAria : 'Land Report sections'}
          className="max-w-[1180px] mx-auto px-4 flex items-center justify-center gap-6 sm:gap-9 text-[14px] overflow-x-auto"
        >
          {TABS.map((tab) => {
            const isActive = !selectedArticle && activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => handleTabSelect(tab)}
                className={`py-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'border-[#0C310A] text-[#1E1414] font-medium'
                    : 'border-transparent text-[#664A42] hover:text-[#1E1414]'
                }`}
              >
                {isVi ? LAND_REPORT_UI_VI.tabs[tab] : tab}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="flex-1 w-full max-w-[1180px] mx-auto px-5 sm:px-8 pb-20">
        <AnimatePresence mode="wait">
          {selectedArticle ? (
            /* CHẾ ĐỘ TRÌNH ĐỌC NỘI BỘ (INTERNAL ARTICLE READER) */
            <motion.article
              key={`reader-${selectedArticle.id}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-[820px] mx-auto pt-8 sm:pt-12"
            >
              {/* Nút quay lại + Meta */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-[#E2DDD5]">
                <button
                  type="button"
                  onClick={closeArticleReader}
                  className="inline-flex items-center gap-2 text-[14px] font-medium text-[#1E1414] hover:text-[#57772E] transition-colors cursor-pointer"
                >
                  {isVi ? LAND_REPORT_UI_VI.backToReport : '← Back to Land Report'}
                </button>

                <div className="flex flex-wrap items-center gap-2 text-[11.5px] uppercase tracking-[0.09em] text-[#664A42]">
                  {isVi && isTranslatingArticle && (
                    <span className="normal-case tracking-normal text-[12px] text-[#57772E] bg-[#F5FFD5] border border-[#D0D4C8] rounded-full px-2.5 py-0.5">
                      {LAND_REPORT_UI_VI.translatingDetailHint}
                    </span>
                  )}
                  <span className="font-semibold text-[#57772E]">
                    {selectedArticle.townGuideNumber || selectedArticle.categoryLabel}
                  </span>
                  <span>·</span>
                  <span>{selectedArticle.dateLabel}</span>
                  <span>·</span>
                  <span>{selectedArticle.readTime}</span>
                </div>
              </div>

              {/* Tiêu đề bài + Sapo mở bài */}
              <header className="mt-8">
                {selectedArticle.region && (
                  <p className="text-[12px] uppercase tracking-[0.12em] text-[#57772E] font-medium mb-3">
                    {selectedArticle.areaName
                      ? `${selectedArticle.areaName} — ${selectedArticle.region}`
                      : selectedArticle.region}
                  </p>
                )}

                <h1 className="font-serif font-normal text-[clamp(2rem,4vw,3.4rem)] leading-[1.08] tracking-[-0.025em] text-[#0C310A]">
                  {selectedArticle.title}
                </h1>

                <p className="mt-5 text-[18px] sm:text-[20px] leading-[1.55] text-[#664A42] font-normal">
                  {selectedArticle.subtitle}
                </p>
              </header>

              {/* Ảnh bìa 16:9 bo góc rounded-2xl */}
              <figure className="mt-8 aspect-[16/9] w-full rounded-2xl overflow-hidden bg-[#EAE5D7] m-0">
                <img
                  src={buildSanityUrl(selectedArticle.coverImage, 1600)}
                  alt={selectedArticle.title}
                  className="w-full h-full object-cover"
                />
              </figure>

              {/* Khung điểm nhấn Key Takeaways */}
              <section className="mt-9 rounded-2xl bg-[#F2EDE0] border border-[#0C310A]/10 p-6 sm:p-8">
                <h2 className="text-[12px] uppercase tracking-[0.12em] font-semibold text-[#0C310A] mb-3.5">
                  {isVi ? LAND_REPORT_UI_VI.keyTakeaways : 'Key Takeaways'}
                </h2>
                <ul className="space-y-2.5">
                  {selectedArticle.keyTakeaways.map((point, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 text-[15px] leading-[1.6] text-[#1E1414]"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-[0.55rem] w-1.5 h-1.5 rounded-full bg-[#57772E] shrink-0"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Nội dung phân tích có cấu trúc 3–4 mục */}
              <div className="mt-10 space-y-9">
                {selectedArticle.sections.map((section) => (
                  <section key={section.heading}>
                    <h2 className="font-serif font-normal text-[24px] sm:text-[28px] leading-[1.2] text-[#0C310A] mb-3.5">
                      {section.heading}
                    </h2>
                    <div className="space-y-4">
                      {section.paragraphs.map((p, idx) => (
                        <p key={idx} className="text-[16px] sm:text-[17px] leading-[1.72] text-[#1E1414]/85">
                          {p}
                        </p>
                      ))}
                    </div>
                  </section>
                ))}
              </div>

              {/* Khối CTA nhẹ cuối bài dẫn sang /get-started hoặc /space-planner */}
              <section className="mt-12 rounded-2xl bg-white/75 border border-[#0C310A]/12 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="max-w-[460px]">
                  <p className="text-[11.5px] uppercase tracking-[0.12em] font-semibold text-[#57772E]">
                    {isVi ? LAND_REPORT_UI_VI.nextStepEyebrow : 'Next Step With TIE'}
                  </p>
                  <h3 className="font-serif text-[23px] sm:text-[26px] text-[#0C310A] mt-1 leading-[1.18]">
                    {isVi
                      ? LAND_REPORT_UI_VI.nextStepTitle
                      : 'Have a parcel in mind or exploring a layout?'}
                  </h3>
                  <p className="text-[14px] text-[#664A42] mt-1.5 leading-[1.55]">
                    {isVi
                      ? LAND_REPORT_UI_VI.nextStepBody
                      : 'Run an architectural & site feasibility intake or customize a proven floorplan for your topography.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <a
                    href="/tools/land-evaluator"
                    onClick={(e) => handleLinkClick(e, '/tools/land-evaluator')}
                    className="rounded-full bg-[#0C310A] hover:bg-[#57772E] text-[#FAF7ED] text-[13.5px] font-medium px-5 py-2.5 transition-colors no-underline"
                  >
                    {isVi ? LAND_REPORT_UI_VI.evaluateParcelCta : 'Evaluate a Parcel →'}
                  </a>
                  <a
                    href="/space-planner"
                    onClick={(e) => handleLinkClick(e, '/space-planner')}
                    className="rounded-full border border-[#0C310A]/25 hover:border-[#0C310A] text-[#0C310A] text-[13.5px] font-medium px-5 py-2.5 transition-colors no-underline"
                  >
                    {isVi ? LAND_REPORT_UI_VI.spacePlannerCta : 'Space Planner'}
                  </a>
                </div>
              </section>
            </motion.article>
          ) : (
            <motion.div
              key={`tab-${activeTab}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* ===================================================== */}
              {/* TAB 1: HOME                                           */}
              {/* ===================================================== */}
              {activeTab === 'Home' && (
                <>
                  {/* Hero số mới nhất */}
                  <section className="mt-8 rounded-2xl overflow-hidden relative min-h-[380px] md:min-h-[450px] flex items-end md:items-center bg-[#182016]">
                    <img
                      src={buildSanityUrl(latestDispatch.coverImage, 1800)}
                      alt={latestDispatch.title}
                      className="absolute inset-0 w-full h-full object-cover select-none"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#111510]/90 via-[#111510]/60 to-[#111510]/20" />

                    <div className="relative z-10 p-7 sm:p-10 md:p-14 max-w-[640px] text-white">
                      <span className="inline-block text-[12px] uppercase tracking-[0.14em] text-[#D5E798] font-medium mb-3">
                        {isVi ? LAND_REPORT_UI_VI.latestDispatchPrefix : 'Latest Dispatch'} ·{' '}
                        {latestDispatch.dateLabel} · {latestDispatch.readTime}
                      </span>
                      <h1 className="font-serif font-normal text-[clamp(1.95rem,3.3vw+0.8rem,3.15rem)] leading-[1.08] tracking-[-0.02em] text-white">
                        {latestDispatch.title}
                      </h1>
                      <p className="mt-4 text-[15.5px] md:text-[17px] leading-[1.55] text-white/85">
                        {latestDispatch.subtitle}
                      </p>

                      <button
                        type="button"
                        onClick={() => openArticleReader(latestDispatch)}
                        className="mt-7 inline-flex items-center gap-3.5 group cursor-pointer"
                      >
                        <span className="w-11 h-11 rounded-full bg-[#D5E798] text-[#0C310A] flex items-center justify-center text-[18px] transition-transform duration-200 group-hover:translate-x-1">
                          →
                        </span>
                        <span className="text-[12.5px] font-semibold tracking-[0.12em] uppercase text-white group-hover:text-[#D5E798] transition-colors">
                          {isVi ? LAND_REPORT_UI_VI.readLatestCta : 'READ THE LATEST'}
                        </span>
                      </button>
                    </div>
                  </section>

                  {/* Hàng Most Popular 4 cột phía trên */}
                  <section className="mt-14">
                    <div className="flex items-center justify-between pb-4 border-b border-[#0C310A]/15 mb-6">
                      <h2 className="font-sans font-semibold text-[16px] text-[#0C310A]">
                        {isVi ? LAND_REPORT_UI_VI.mostPopular : 'Most Popular'}
                      </h2>
                      <button
                        type="button"
                        onClick={() => handleTabSelect('Archive')}
                        className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[#664A42] hover:text-[#0C310A] transition-colors cursor-pointer"
                      >
                        {isVi ? LAND_REPORT_UI_VI.viewAllCta : 'VIEW ALL →'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                      {mostPopularArticles.map((article) => (
                        <button
                          key={article.id}
                          type="button"
                          onClick={() => openArticleReader(article)}
                          className="group text-left flex items-start justify-between gap-4 py-1 cursor-pointer"
                        >
                          <div className="min-w-0 flex-1">
                            <h3 className="font-serif font-normal text-[17px] leading-[1.28] text-[#0C310A] group-hover:text-[#57772E] transition-colors line-clamp-3">
                              {article.title}
                            </h3>
                            <div className="mt-2.5 flex items-center gap-2 text-[12px] uppercase tracking-[0.06em] text-[#664A42]">
                              <span>{article.dateLabel}</span>
                              <span>·</span>
                              <span className="font-semibold text-[#0C310A]">TIE</span>
                            </div>
                          </div>

                          <div className="w-[74px] h-[74px] rounded-lg overflow-hidden bg-[#EAE5D7] shrink-0">
                            <img
                              src={buildSanityUrl(article.coverImage, 320)}
                              alt={article.title}
                              loading="lazy"
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>

                  {/* Thân bài viết chính: Thanh chuyển Latest | Top + Lưới 3 cột */}
                  <section className="mt-14 pt-10 border-t border-[#0C310A]/15">
                    <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
                      <div>
                        <h2 className="font-serif font-normal text-[28px] sm:text-[32px] leading-[1.15] text-[#0C310A]">
                          {isVi ? LAND_REPORT_UI_VI.fieldDispatchesTitle : 'Field Dispatches & Analysis'}
                        </h2>
                        <p className="text-[14.5px] text-[#664A42] mt-1">
                          {isVi
                            ? LAND_REPORT_UI_VI.fieldDispatchesSub
                            : 'Deep dives on rural land diligence, zoning corridors, and architecture siting.'}
                        </p>
                      </div>

                      <div
                        role="tablist"
                        aria-label={isVi ? LAND_REPORT_UI_VI.sortAria : 'Sort articles'}
                        className="inline-flex items-center rounded-full bg-[#EFEAD9] p-1 border border-[#0C310A]/10"
                      >
                        {(['Latest', 'Top'] as HomeSortMode[]).map((mode) => {
                          const isSelected = homeSort === mode;
                          return (
                            <button
                              key={mode}
                              type="button"
                              role="tab"
                              aria-selected={isSelected}
                              onClick={() => setHomeSort(mode)}
                              className={`px-4 py-1.5 rounded-full text-[13px] font-medium transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-[#0C310A] text-[#FAF7ED]'
                                  : 'text-[#664A42] hover:text-[#0C310A]'
                              }`}
                            >
                              {isVi ? LAND_REPORT_UI_VI.sortLabels[mode] : mode}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
                      {homeFeedArticles.map((article) => (
                        <button
                          key={article.id}
                          type="button"
                          onClick={() => openArticleReader(article)}
                          className="group text-left flex flex-col cursor-pointer"
                        >
                          <div className="aspect-[16/10] w-full rounded-xl overflow-hidden bg-[#EAE5D7]">
                            <img
                              src={buildSanityUrl(article.coverImage, 900)}
                              alt={article.title}
                              loading="lazy"
                              className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                            />
                          </div>

                          <p className="mt-4 text-[12px] uppercase tracking-[0.09em] text-[#664A42]">
                            {article.categoryLabel} · {article.dateLabel} · {article.readTime}
                          </p>

                          <h3 className="mt-2 font-serif font-normal text-[21px] sm:text-[22px] leading-[1.22] text-[#0C310A] group-hover:text-[#57772E] transition-colors duration-300 line-clamp-2">
                            {article.title}
                          </h3>

                          <p className="mt-2 text-[14px] leading-[1.55] text-[#664A42] line-clamp-2">
                            {article.subtitle}
                          </p>
                        </button>
                      ))}
                    </div>
                  </section>
                </>
              )}

              {/* ===================================================== */}
              {/* TAB 2: TOWN GUIDES                                    */}
              {/* ===================================================== */}
              {activeTab === 'Town Guides' && (
                <section className="mt-8">
                  {/* Hero Banner nền tối #162615 */}
                  <div className="rounded-2xl bg-[#162615] p-8 md:p-12 text-[#FAF7ED]">
                    <span className="inline-block text-[11.5px] uppercase tracking-[0.14em] text-[#D5E798] font-medium">
                      {isVi ? LAND_REPORT_UI_VI.townGuidesEyebrow : 'REGIONAL LAND & ZONING GUIDES'}
                    </span>
                    <h1 className="font-serif font-normal text-[36px] sm:text-[46px] leading-[1.08] tracking-[-0.02em] text-[#FAF7ED] mt-2.5">
                      {isVi ? LAND_REPORT_UI_VI.townGuidesTitle : 'Town Guides'}
                    </h1>
                    <p className="mt-3 max-w-[640px] text-[15.5px] sm:text-[16.5px] leading-[1.6] text-[#FAF7ED]/80">
                      {isVi
                        ? LAND_REPORT_UI_VI.townGuidesSub
                        : 'Field notes on local topography, septic & well depth benchmarks, municipal zoning pathways, and seasonal climate across resort land corridors.'}
                    </p>

                    {latestTownGuide && (
                      <button
                        type="button"
                        onClick={() => openArticleReader(latestTownGuide)}
                        className="mt-6 inline-flex items-center gap-2.5 rounded-full bg-[#D5E798] hover:bg-[#CBE282] text-[#0C310A] text-[13px] font-medium px-5 py-2.5 transition-colors cursor-pointer"
                      >
                        <span>
                          {isVi ? LAND_REPORT_UI_VI.latestPrefix : 'LATEST:'}{' '}
                          {latestTownGuide.townGuideNumber} · {latestTownGuide.areaName}
                        </span>
                        <span aria-hidden="true">→</span>
                      </button>
                    )}
                  </div>

                  {/* Lưới 3 cột Town Guides gọn gàng */}
                  <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-9">
                    {townGuides.map((guide) => (
                      <button
                        key={guide.id}
                        type="button"
                        onClick={() => openArticleReader(guide)}
                        className="group text-left flex flex-col cursor-pointer"
                      >
                        <div className="aspect-[16/10] w-full rounded-xl overflow-hidden bg-[#EAE5D7]">
                          <img
                            src={buildSanityUrl(guide.coverImage, 900)}
                            alt={guide.title}
                            loading="lazy"
                            className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                          />
                        </div>

                        <p className="mt-4 text-[12px] uppercase tracking-[0.09em] text-[#57772E] font-medium">
                          {guide.townGuideNumber || guide.categoryLabel}
                        </p>

                        <h2 className="mt-1.5 font-serif font-normal text-[21px] sm:text-[22px] leading-[1.22] text-[#0C310A] group-hover:text-[#57772E] transition-colors duration-300">
                          {guide.areaName || guide.title}
                          {guide.region ? (
                            <span className="text-[#664A42] font-normal"> · {guide.region}</span>
                          ) : null}
                        </h2>

                        <p className="mt-2 text-[14px] leading-[1.55] text-[#664A42] line-clamp-2">
                          {guide.subtitle}
                        </p>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* ===================================================== */}
              {/* TAB 3: NOTES                                          */}
              {/* ===================================================== */}
              {activeTab === 'Notes' && (
                <section className="max-w-[740px] mx-auto mt-10">
                  <div className="pb-6 border-b border-[#0C310A]/15">
                    <h1 className="font-serif font-normal text-[34px] text-[#0C310A]">
                      {isVi ? LAND_REPORT_UI_VI.notesTitle : 'Field Notes'}
                    </h1>
                    <p className="text-[15px] text-[#664A42] mt-1">
                      {isVi
                        ? LAND_REPORT_UI_VI.notesSub
                        : 'Concise observations from site walks, utility reviews, and rural land diligence.'}
                    </p>
                  </div>

                  <div className="divide-y divide-[#0C310A]/12">
                    {notes.map((note) => {
                      const attachedArticle = articleById.get(note.attachedArticleId);
                      return (
                        <article key={note.id} className="py-7">
                          <div className="flex items-center gap-3 mb-3.5">
                            <span
                              aria-hidden="true"
                              className="w-9 h-9 rounded-full bg-[#0C310A] text-[#D5E798] flex items-center justify-center text-[12px] font-bold tracking-[0.04em] shrink-0"
                            >
                              TIE
                            </span>
                            <div className="flex flex-wrap items-center gap-2 text-[13px]">
                              <span className="font-semibold text-[#0C310A]">{note.author}</span>
                              <span className="text-[#664A42]">·</span>
                              <span className="text-[11.5px] uppercase tracking-[0.06em] text-[#664A42]">
                                {note.date}
                              </span>
                            </div>
                          </div>

                          <p className="text-[15.5px] leading-[1.68] text-[#1E1414]/85">
                            {note.body}
                          </p>

                          {attachedArticle && (
                            <button
                              type="button"
                              onClick={() => openArticleReader(attachedArticle)}
                              className="mt-4 w-full text-left border border-[#0C310A]/12 rounded-xl p-3.5 bg-white/60 flex items-center gap-4 hover:border-[#57772E]/50 transition-colors cursor-pointer group"
                            >
                              <div className="w-[84px] h-[64px] sm:w-[98px] sm:h-[72px] rounded-lg overflow-hidden bg-[#EAE5D7] shrink-0">
                                <img
                                  src={buildSanityUrl(attachedArticle.coverImage, 360)}
                                  alt={attachedArticle.title}
                                  loading="lazy"
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <span className="block text-[10.5px] uppercase tracking-[0.09em] text-[#57772E] font-medium">
                                  {attachedArticle.townGuideNumber || attachedArticle.categoryLabel}
                                </span>
                                <h2 className="font-serif font-normal text-[17px] leading-[1.25] text-[#0C310A] group-hover:text-[#57772E] transition-colors line-clamp-1 mt-0.5">
                                  {attachedArticle.title}
                                </h2>
                                <p className="text-[13px] text-[#664A42] line-clamp-1 mt-1">
                                  {attachedArticle.subtitle}
                                </p>
                              </div>
                            </button>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* ===================================================== */}
              {/* TAB 4: ARCHIVE                                        */}
              {/* ===================================================== */}
              {activeTab === 'Archive' && (
                <section className="max-w-[820px] mx-auto mt-10">
                  <div className="pb-6 border-b border-[#0C310A]/15">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <h1 className="font-serif font-normal text-[34px] text-[#0C310A]">
                          {isVi ? LAND_REPORT_UI_VI.archiveTitle : 'Archive'}
                        </h1>
                        <p className="text-[14.5px] text-[#664A42] mt-1">
                          {archiveFilteredArticles.length}{' '}
                          {isVi
                            ? LAND_REPORT_UI_VI.archiveCountSuffix
                            : 'published dispatches & town guides'}
                          {searchQuery.trim()
                            ? isVi
                              ? `${LAND_REPORT_UI_VI.archiveMatchingPrefix} "${searchQuery.trim()}"`
                              : ` matching "${searchQuery.trim()}"`
                            : ''}
                        </p>
                      </div>
                    </div>

                    {/* Thanh công cụ tìm kiếm + lọc All | Land Report | Town Guides */}
                    <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={
                          isVi
                            ? LAND_REPORT_UI_VI.archiveSearchPlaceholder
                            : 'Search by title, region, or town...'
                        }
                        aria-label={
                          isVi
                            ? LAND_REPORT_UI_VI.archiveSearchAria
                            : 'Filter archive by title or region'
                        }
                        className="w-full sm:max-w-[340px] rounded-xl bg-white/75 border border-[#0C310A]/15 focus:border-[#57772E] px-4 py-2 text-[14px] text-[#1E1414] outline-none"
                      />

                      <div className="flex flex-wrap items-center gap-2">
                        {(['All', 'Land Report', 'Town Guides'] as ArchiveFilterKind[]).map(
                          (filterKind) => {
                            const isActiveFilter = archiveFilter === filterKind;
                            return (
                              <button
                                key={filterKind}
                                type="button"
                                onClick={() => setArchiveFilter(filterKind)}
                                className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium border transition-colors cursor-pointer ${
                                  isActiveFilter
                                    ? 'bg-[#0C310A] border-[#0C310A] text-[#FAF7ED]'
                                    : 'bg-white/60 border-[#0C310A]/15 text-[#664A42] hover:border-[#0C310A]/40 hover:text-[#0C310A]'
                                }`}
                              >
                                {isVi ? LAND_REPORT_UI_VI.archiveFilters[filterKind] : filterKind}
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>
                  </div>

                  {archiveGroupedByMonth.length === 0 ? (
                    <div className="py-14 text-center">
                      <p className="text-[15px] text-[#664A42]">
                        {isVi
                          ? LAND_REPORT_UI_VI.archiveEmpty
                          : 'No Land Report articles matched your filter.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setArchiveFilter('All');
                        }}
                        className="mt-3 text-[13.5px] font-medium text-[#57772E] underline underline-offset-4 cursor-pointer"
                      >
                        {isVi ? LAND_REPORT_UI_VI.resetFilters : 'Reset filters'}
                      </button>
                    </div>
                  ) : (
                    <div className="mt-8 space-y-10">
                      {archiveGroupedByMonth.map((group) => (
                        <div key={group.month}>
                          <h2 className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#57772E] pb-3 border-b border-[#0C310A]/15">
                            {group.month}
                          </h2>

                          <div className="divide-y divide-[#0C310A]/10">
                            {group.items.map((article) => (
                              <button
                                key={article.id}
                                type="button"
                                onClick={() => openArticleReader(article)}
                                className="w-full py-5 flex items-center justify-between gap-6 text-left group cursor-pointer"
                              >
                                <div className="flex-1 min-w-0">
                                  <div className="text-[12px] uppercase tracking-[0.08em] text-[#664A42]">
                                    {article.dateLabel} ·{' '}
                                    {isVi ? LAND_REPORT_UI_VI.archiveFilters[article.kind] : article.kind}
                                  </div>
                                  <h3 className="mt-1 font-serif font-normal text-[21px] leading-[1.24] text-[#0C310A] group-hover:text-[#57772E] transition-colors line-clamp-1">
                                    {article.title}
                                  </h3>
                                  <p className="mt-1 text-[14px] text-[#664A42] line-clamp-1">
                                    {article.subtitle}
                                  </p>
                                </div>

                                <div className="w-[104px] h-[72px] sm:w-[136px] sm:h-[88px] rounded-xl overflow-hidden bg-[#EAE5D7] shrink-0">
                                  <img
                                    src={buildSanityUrl(article.coverImage, 420)}
                                    alt={article.title}
                                    loading="lazy"
                                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                  />
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hộp đăng ký WEEKLY DISPATCH (giữ nguyên tính năng & feedback state) */}
        <section
          id="land-report-subscribe"
          className="mt-16 pt-12 border-t border-[#E2DDD5]"
        >
          <div className="max-w-[640px] mx-auto rounded-2xl bg-[#F2EDE0] border border-[#0C310A]/10 p-7 sm:p-10 text-center">
            <span className="text-[12px] uppercase tracking-[0.12em] text-[#57772E] font-semibold">
              {isVi ? LAND_REPORT_UI_VI.weeklyDispatchEyebrow : 'WEEKLY DISPATCH'}
            </span>
            <h2 className="font-serif font-normal text-[28px] sm:text-[32px] text-[#0C310A] mt-2 leading-[1.15]">
              {isVi
                ? LAND_REPORT_UI_VI.weeklyDispatchTitle
                : 'Get curated land listings delivered to your inbox.'}
            </h2>
            <p className="text-[14.5px] text-[#664A42] mt-2.5 leading-[1.55]">
              {isVi
                ? LAND_REPORT_UI_VI.weeklyDispatchSub
                : 'Join readers tracking vetted rural parcels, regional town guides, and practical feasibility insights.'}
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
                placeholder={isVi ? LAND_REPORT_UI_VI.emailPlaceholder : 'Type your email...'}
                aria-label={isVi ? LAND_REPORT_UI_VI.emailAria : 'Email address for The Land Report'}
                className="flex-1 rounded-full bg-white border border-[#D0D4C8] focus:border-[#57772E] px-5 py-2.5 text-[14.5px] text-[#1E1414] outline-none"
              />
              <button
                type="submit"
                disabled={isSubscribing}
                className="rounded-full bg-[#57772E] hover:bg-[#0C310A] disabled:opacity-65 text-white text-[14px] font-medium px-6 py-2.5 transition-colors cursor-pointer shrink-0"
              >
                {isSubscribing
                  ? isVi
                    ? LAND_REPORT_UI_VI.subscribingBtn
                    : 'Subscribing...'
                  : isVi
                    ? LAND_REPORT_UI_VI.subscribeBtn
                    : 'Subscribe'}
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
        </section>
      </main>

      {/* PreFooterBanner & Footer chuẩn TIE */}
      <div className="relative z-20">
        <PreFooterBanner />
        <Footer hasPreFooter />
      </div>
    </div>
  );
};

export default LandReportPage;
