import React, { useCallback, useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import developmentsIndexRaw from '../data/developmentsIndex.json';
import { PreFooterBanner } from '../components/home/PreFooterBanner';
import { Footer } from '../components/common/Footer';
import { useLocale } from '../i18n';
import { DEVELOPMENTS_UI_VI } from '../i18n/resourcesVi';

export interface DevelopmentCategoryRef {
  id: string;
  title: string;
  slug?: string;
}

export interface DevelopmentSummary {
  id: string;
  title: string;
  slug: string;
  readableLocation?: string;
  image?: string;
  location?: { lat: number; lng: number } | null;
  categories?: DevelopmentCategoryRef[];
  summary?: string;
  isCustomHtml?: boolean;
}

interface DevelopmentsIndexDataset {
  introHeadline: string;
  introBody: string;
  developments: DevelopmentSummary[];
}

const developmentsIndex = developmentsIndexRaw as DevelopmentsIndexDataset;
const prefetchedDevelopmentSlugs = new Set<string>();

export function buildDevelopmentImageUrl(
  url: string | undefined,
  width = 1200,
  quality = 82
): string {
  if (!url) return '';
  if (url.includes('res.cloudinary.com') || /\.svg(?:\?.*)?$/i.test(url)) {
    return url;
  }
  if (url.includes('cdn.sanity.io')) {
    try {
      const parsed = new URL(url);
      parsed.searchParams.set('w', String(width));
      parsed.searchParams.set('q', String(quality));
      parsed.searchParams.set('auto', 'format');
      return parsed.toString();
    } catch {
      const sep = url.includes('?') ? '&' : '?';
      return `${url}${sep}w=${width}&q=${quality}&auto=format`;
    }
  }
  return url;
}

function prefetchDevelopmentDetail(slug: string, locale: 'vi' | 'en'): void {
  if (typeof window === 'undefined' || !slug) return;
  const cleanSlug = slug.replace(/^\/+|\/+$/g, '');
  const key = `${cleanSlug}:${locale}`;
  if (!cleanSlug || prefetchedDevelopmentSlugs.has(key)) return;
  prefetchedDevelopmentSlugs.add(key);
  apiClient.getDevelopment(cleanSlug, { locale }).catch(() => {
    prefetchedDevelopmentSlugs.delete(key);
  });
}

export const DevelopmentsPage: React.FC = () => {
  const { locale } = useLocale();
  const isVi = locale === 'vi';
  const [developments, setDevelopments] = useState<DevelopmentSummary[]>(
    () => developmentsIndex.developments
  );

  useEffect(() => {
    document.title = isVi ? DEVELOPMENTS_UI_VI.pageTitle : 'Development Opportunities — TIE';
  }, [isVi]);

  useEffect(() => {
    let cancelled = false;
    apiClient
      .getDevelopments({ locale })
      .then((res) => {
        if (cancelled) return;
        const items = Array.isArray(res) ? res : res?.items || [];
        if (items.length > 0) {
          setDevelopments(
            items.map((d) => ({
              id: d.id,
              title: d.title,
              slug: d.slug,
              readableLocation: d.readableLocation || '',
              image: d.image || d.imageUrl || '',
              location: d.location ?? null,
              categories: (d.categories || []).map((c, idx) => ({
                id: c.id || c.slug || c.title || `dev-cat-${idx}`,
                title: c.title,
                slug: c.slug,
              })),
              summary: d.summary || '',
              isCustomHtml: Boolean(d.isCustomHtml),
            }))
          );
        }
      })
      .catch(() => {
        // Keep static initial fallback if server is temporarily unreachable
      });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const handleNavigateDetail = useCallback((e: React.MouseEvent<HTMLAnchorElement>, slug: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    if (typeof window === 'undefined' || !slug) return;
    window.history.pushState({}, '', `/developments/${slug}`);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, []);

  return (
    <div className="bg-[#FAF7ED] text-[#1E1414] min-h-screen font-sans selection:bg-[#CBE282] selection:text-[#0C310A]">
      <div className="portfolio-page px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] pt-[clamp(8.5rem,7rem+4.5vw,11.5rem)] pb-[clamp(5rem,4rem+4vw,8.5rem)]">
        {/* Header 2 Columns (Cột trái mô tả, cột phải trống khớp HUTS) */}
        <div className="header grid grid-cols-1 min-[940px]:grid-cols-2 items-end gap-6">
          <div className="block-text">
            {developmentsIndex.introHeadline && (
              <h1 className="huts-h5 text-[#0C310A] mb-[clamp(1rem,0.823944rem+0.751174vw,1.5rem)]">
                {isVi ? DEVELOPMENTS_UI_VI.introHeadline : developmentsIndex.introHeadline}
              </h1>
            )}
            {developmentsIndex.introBody && (
              <p className="huts-p text-[#664A42]">
                {isVi ? DEVELOPMENTS_UI_VI.introBody : developmentsIndex.introBody}
              </p>
            )}
          </div>
          <div aria-hidden="true" className="hidden min-[940px]:block" />
        </div>

        {/* Grid 3 Columns chuẩn HUTS (14 dự án cơ hội phát triển) */}
        <div className="card-grid mt-[clamp(2.5rem,1.9rem+2vw,3.5rem)] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 lg:gap-x-8 gap-y-10 lg:gap-y-12">
          {developments.map((dev) => {
            const imgSrc = buildDevelopmentImageUrl(dev.image, 1200, 82);
            const href = `/developments/${dev.slug}`;

            return (
              <a
                key={dev.id || dev.slug}
                href={href}
                onMouseEnter={() => prefetchDevelopmentDetail(dev.slug, locale)}
                onClick={(e) => handleNavigateDetail(e, dev.slug)}
                className="group flex flex-col no-underline text-[#1E1414]"
              >
                <figure className="aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#EAE5D7] m-0">
                  {imgSrc && (
                    <img
                      src={imgSrc}
                      alt={dev.title}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] select-none pointer-events-none"
                    />
                  )}
                </figure>

                <div className="mt-4">
                  <h2 className="font-serif font-normal text-[1.35rem] md:text-[1.5rem] leading-[1.2] tracking-[-0.02em] text-[#0C310A] group-hover:text-[#57772E] transition-colors duration-300">
                    {dev.title}
                  </h2>

                  <p className="font-sans text-[0.9rem] md:text-[0.95rem] leading-[1.4] text-[#664A42] mt-1">
                    {dev.readableLocation?.trim() ? dev.readableLocation : '\u00A0'}
                  </p>
                </div>
              </a>
            );
          })}
        </div>
      </div>

      <div className="relative z-20">
        <PreFooterBanner />
        <Footer hasPreFooter />
      </div>
    </div>
  );
};

export default DevelopmentsPage;
