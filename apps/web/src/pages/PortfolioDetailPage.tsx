import React, { useEffect, useMemo } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ApiHttpError, apiClient } from '../api/client';
import { Footer } from '../components/common/Footer';
import { PreFooterBanner } from '../components/home/PreFooterBanner';
import {
  buildSanityImageUrl,
  PortfolioDetailData,
  PortfolioDetailModules,
} from '../components/portfolio/PortfolioDetailModules';
import { PortfolioCategory } from '../components/portfolio/types';
import { getLocalizedVnPortfolioMeta } from '../data/vnPortfolioMeta';
import { PORTFOLIO_UI_I18N, useLocale, type Locale } from '../i18n';
import { getLenis } from '../utils/smoothScroll';
import { NotFoundPage } from './NotFoundPage';

function getUniqueCategories(categories: PortfolioCategory[]): PortfolioCategory[] {
  const seen = new Set<string>();
  return categories.filter((cat) => {
    const normalizedTitle = cat.title.trim().toLowerCase();
    if (!normalizedTitle || seen.has(normalizedTitle)) {
      return false;
    }
    seen.add(normalizedTitle);
    return true;
  });
}

export interface PortfolioDetailPageProps {
  slug: string;
}

type HydratedPortfolioDetailData = PortfolioDetailData & {
  hidePage?: boolean;
};

export async function fetchPortfolioDetail(
  slug: string,
  locale?: Locale
): Promise<HydratedPortfolioDetailData> {
  const raw = await apiClient.getPortfolioProject(slug, locale);
  if (!raw || !raw.slug) {
    throw new Error(`Project detail "${slug}" not found`);
  }
  const locationObj =
    raw.coordinates &&
    typeof raw.coordinates.lat === 'number' &&
    typeof raw.coordinates.lng === 'number'
      ? { lat: raw.coordinates.lat, lng: raw.coordinates.lng }
      : raw.location && typeof raw.location === 'object'
        ? (raw.location as { lat: number; lng: number })
        : typeof raw.latitude === 'number' && typeof raw.longitude === 'number'
          ? { lat: raw.latitude, lng: raw.longitude }
          : null;

  return {
    id: String(raw.id || raw.slug),
    title: String(raw.title || ''),
    slug: String(raw.slug),
    readableLocation:
      typeof raw.readableLocation === 'string'
        ? raw.readableLocation
        : typeof raw.location === 'string'
          ? raw.location
          : '',
    hidePage: Boolean(raw.hidePage),
    location: locationObj,
    image: String(raw.image || raw.heroImage || raw.heroImageUrl || ''),
    mobileImage: String(raw.mobileImage || raw.mobileImageUrl || ''),
    categories: Array.isArray(raw.categories) ? raw.categories : [],
    pageModules: Array.isArray(raw.pageModules) ? raw.pageModules : [],
    seo: raw.seo ?? undefined,
  };
}

export const PortfolioDetailPage: React.FC<PortfolioDetailPageProps> = ({ slug }) => {
  const { locale } = useLocale();
  const copy = PORTFOLIO_UI_I18N[locale];
  const cleanSlug = useMemo(() => slug.replace(/^\/+|\/+$/g, '').trim(), [slug]);

  const {
    data: project,
    isLoading,
    isError,
  } = useQuery<HydratedPortfolioDetailData>({
    queryKey: ['portfolio-detail', cleanSlug, locale],
    queryFn: () => fetchPortfolioDetail(cleanSlug, locale),
    enabled: Boolean(cleanSlug),
    placeholderData: keepPreviousData,
    staleTime: 30 * 60 * 1000,
    retry: (failureCount, err) => {
      if (err instanceof ApiHttpError && err.status === 404) return false;
      return failureCount < 1;
    },
  });

  const isHiddenOrMissing = !cleanSlug || Boolean(project?.hidePage);

  const localizedVnMeta = useMemo(
    () => (project?.slug ? getLocalizedVnPortfolioMeta(project.slug, locale) : null),
    [project?.slug, locale]
  );

  const displayTitle = project?.title || localizedVnMeta?.title || '';
  const displayModules = project?.pageModules || [];

  const categories = useMemo(
    () => getUniqueCategories(project?.categories || []),
    [project?.categories]
  );

  // Cuộn lên đầu trang mỗi khi đổi slug
  useEffect(() => {
    const lenis = getLenis();
    if (lenis) {
      lenis.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [cleanSlug]);

  // Đồng bộ document.title theo tên dự án & ngôn ngữ (nhường title cho NotFoundPage khi 404)
  useEffect(() => {
    if (displayTitle && !project?.hidePage) {
      document.title = `${displayTitle} — TIE`;
    } else if (cleanSlug && isLoading) {
      document.title = copy.pageTitle;
    }
  }, [displayTitle, project?.hidePage, cleanSlug, isLoading, copy.pageTitle]);

  // Skeleton toàn màn hình sạch sẽ tránh nhấp nháy layout trong lúc tải API
  if (isLoading && Boolean(cleanSlug)) {
    return (
      <div data-tie-locale={locale} className="bg-[#FAF7ED]">
        <section className="relative w-full h-[100dvh] [overflow:clip] bg-[#484631]">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/45" />
          <div className="absolute bottom-0 left-0 right-0 z-10 px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] py-[clamp(3rem,4.35211rem-1.50235vw,4rem)] max-w-[1060px] space-y-5 animate-pulse">
            <div className="h-14 md:h-20 w-72 md:w-[460px] rounded-xl bg-[#FFFDF6]/20" />
            <div className="flex flex-wrap gap-2">
              <div className="h-7 w-24 rounded-full bg-[#FFFDF6]/15" />
              <div className="h-7 w-20 rounded-full bg-[#FFFDF6]/15" />
              <div className="h-7 w-28 rounded-full bg-[#FFFDF6]/15" />
            </div>
          </div>
        </section>

        <div className="py-16 px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] space-y-6 animate-pulse">
          <div className="h-4 w-24 rounded bg-[#0C310A]/10" />
          <div className="h-8 w-full max-w-2xl rounded bg-[#0C310A]/10" />
          <div className="h-8 w-3/4 max-w-xl rounded bg-[#0C310A]/10" />
        </div>
      </div>
    );
  }

  // Trường hợp không tìm thấy JSON hoặc dự án nằm trong danh sách hidePage: true -> đồng nhất NotFoundPage
  if (isHiddenOrMissing || isError || !project) {
    return <NotFoundPage />;
  }

  const desktopHeroUrl = buildSanityImageUrl(project.image, 1920, 85);
  const mobileHeroUrl = project.mobileImage
    ? buildSanityImageUrl(project.mobileImage, 1080, 85)
    : desktopHeroUrl;

  return (
    <article data-tie-locale={locale} className="bg-[#FAF7ED]">
      {/* Section 1: Hero detail-page-header 100dvh */}
      <section className="detail-page-header relative w-full h-[100dvh] [overflow:clip] bg-[#484631]">
        <picture className="block w-full h-full">
          {project.mobileImage && (
            <source media="(max-width: 767px)" srcSet={mobileHeroUrl} />
          )}
          <img
            src={desktopHeroUrl}
            alt={displayTitle}
            loading="eager"
            decoding="async"
            className="w-full h-full object-cover block"
          />
        </picture>

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/45" />

        <div className="content-wrapper absolute bottom-0 left-0 right-0 z-10 px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] py-[clamp(3rem,4.35211rem-1.50235vw,4rem)] max-w-[1060px]">
          <h1 className="huts-h1 !text-[#FFFDF6]">{displayTitle}</h1>

          {categories.length > 0 && (
            <div className="tags mt-4 flex flex-wrap items-start gap-2">
              {categories.map((cat) => (
                <span
                  key={cat.id || cat.title}
                  className="tag dark px-3.5 py-1.5 rounded-full !bg-[#1E1414]/35 backdrop-blur-[8px] !border-[#534E4A] !text-[#FFFDF6] !text-[12px] leading-[1.35] tracking-[-0.0075rem] whitespace-nowrap"
                >
                  {copy.optionLabels[cat.title] || cat.title}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Thân trang: Render động theo pageModules + PreFooterBanner & Footer */}
      <div className="bg-[#FAF7ED]">
        <PortfolioDetailModules modules={displayModules} />
      </div>

      <PreFooterBanner />
      <Footer hasPreFooter />
    </article>
  );
};

export default PortfolioDetailPage;
