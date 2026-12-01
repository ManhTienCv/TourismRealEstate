import React, { useCallback, useEffect } from 'react';
import developmentsIndexRaw from '../data/developmentsIndex.json';
import { PreFooterBanner } from '../components/home/PreFooterBanner';
import { Footer } from '../components/common/Footer';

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

function prefetchDevelopmentDetail(slug: string): void {
  if (typeof window === 'undefined' || !slug) return;
  const cleanSlug = slug.replace(/^\/+|\/+$/g, '');
  if (!cleanSlug || prefetchedDevelopmentSlugs.has(cleanSlug)) return;
  prefetchedDevelopmentSlugs.add(cleanSlug);
  fetch(`/data/developments/${encodeURIComponent(cleanSlug)}.json`).catch(() => {
    prefetchedDevelopmentSlugs.delete(cleanSlug);
  });
}

function getUniqueCategories(categories: DevelopmentCategoryRef[] = []): DevelopmentCategoryRef[] {
  const seen = new Set<string>();
  return categories.filter((cat) => {
    const normalized = (cat.title || '').trim().toLowerCase();
    if (!normalized || seen.has(normalized)) return false;
    seen.add(normalized);
    return true;
  });
}

export const DevelopmentsPage: React.FC = () => {
  useEffect(() => {
    document.title = 'Development Opportunities — TIE';
  }, []);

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
              <h5 className="huts-h5 text-[#0C310A] mb-[clamp(1rem,0.823944rem+0.751174vw,1.5rem)]">
                {developmentsIndex.introHeadline}
              </h5>
            )}
            {developmentsIndex.introBody && (
              <p className="huts-p text-[#664A42]">{developmentsIndex.introBody}</p>
            )}
          </div>
          <div aria-hidden="true" className="hidden min-[940px]:block" />
        </div>

        {/* Grid 2 Columns (14 dự án cơ hội phát triển) */}
        <div className="card-grid mt-[clamp(2.5rem,1.9rem+2vw,3.5rem)] grid grid-cols-1 min-[940px]:grid-cols-2 gap-x-[clamp(1rem,0.823944rem+0.751174vw,1.5rem)] gap-y-[clamp(2rem,1.47183rem+2.25352vw,3.5rem)]">
          {developmentsIndex.developments.map((dev) => {
            const imgSrc = buildDevelopmentImageUrl(dev.image, 1200, 82);
            const uniqueCategories = getUniqueCategories(dev.categories || []);
            const href = `/developments/${dev.slug}`;

            return (
              <a
                key={dev.id || dev.slug}
                href={href}
                onMouseEnter={() => prefetchDevelopmentDetail(dev.slug)}
                onClick={(e) => handleNavigateDetail(e, dev.slug)}
                className="group flex flex-col gap-y-4 no-underline text-[#1E1414]"
              >
                <figure className="relative w-full aspect-[5/3.5] rounded-[clamp(16px,13.1831px+0.751174vw,24px)] group-hover:rounded-[calc(1.75*clamp(16px,13.1831px+0.751174vw,24px))] [overflow:clip] bg-[#E9E4D4] transition-[border-radius,filter] duration-[400ms] ease-[cubic-bezier(0.33,1,0.68,1)] group-hover:brightness-[0.65] m-0">
                  {imgSrc && (
                    <img
                      src={imgSrc}
                      alt={dev.title}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="w-full h-full object-cover block select-none pointer-events-none"
                    />
                  )}
                </figure>

                <div>
                  <h5 className="huts-h5 transition-colors duration-300 group-hover:!text-[#57772E]">
                    {dev.title}
                  </h5>

                  {dev.readableLocation && (
                    <p className="huts-p mt-0.5 text-[#664A42]">{dev.readableLocation}</p>
                  )}

                  {uniqueCategories.length > 0 && (
                    <div className="tags flex flex-wrap gap-2 mt-3">
                      {uniqueCategories.map((cat) => (
                        <span
                          key={cat.id || cat.title}
                          className="tag px-3.5 py-1 rounded-full bg-[#FFFDF6]/40 border border-[#D0D4C8] text-[11.5px] leading-[1.35] text-[#1E1414] whitespace-nowrap"
                        >
                          {cat.title}
                        </span>
                      ))}
                    </div>
                  )}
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
