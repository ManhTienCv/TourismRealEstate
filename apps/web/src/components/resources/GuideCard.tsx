import React from 'react';
import { useLocale } from '../../i18n';
import {
  GUIDES_UI_VI,
  resolveGuideCardTitleVi,
  translateGuideCategoryVi,
} from '../../i18n/resourcesVi';

export interface GuideCategoryRef {
  id: string;
  title: string;
  slug: string;
}

export interface GuideSummary {
  id: string;
  title: string;
  slug: string;
  date: string;
  author: string;
  heroImage: string;
  categories: GuideCategoryRef[];
  excerpt?: string;
}

const prefetchedGuideSlugs = new Set<string>();

export function buildGuideImageUrl(url: string | undefined, width = 900, quality = 82): string {
  if (!url) return '';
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

export function prefetchGuideDetail(slug: string): void {
  if (typeof window === 'undefined' || !slug) return;
  const cleanSlug = slug.replace(/^\/+|\/+$/g, '');
  if (!cleanSlug || prefetchedGuideSlugs.has(cleanSlug)) return;
  prefetchedGuideSlugs.add(cleanSlug);
  fetch(`/data/guides/${encodeURIComponent(cleanSlug)}.json`, { priority: 'low' }).catch(() => {
    prefetchedGuideSlugs.delete(cleanSlug);
  });
}

function getUniqueGuideCategories(categories: GuideCategoryRef[] = []): GuideCategoryRef[] {
  const seen = new Set<string>();
  return categories.filter((cat) => {
    const key = (cat.slug || cat.title || '').trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export interface GuideCardProps {
  guide: GuideSummary;
  onNavigate?: (slug: string) => void;
}

export const GuideCard: React.FC<GuideCardProps> = ({ guide, onNavigate }) => {
  const { locale } = useLocale();
  const isVi = locale === 'vi';
  const uniqueCategories = getUniqueGuideCategories(guide.categories);
  const href = `/guides/${guide.slug}`;
  const imageSrc = buildGuideImageUrl(guide.heroImage, 900, 82);
  const resolvedVi = isVi ? resolveGuideCardTitleVi(guide.slug, guide.title) : null;
  const displayTitle = resolvedVi ? resolvedVi.title : guide.title;

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    if (onNavigate) {
      onNavigate(guide.slug);
      return;
    }
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', href);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  return (
    <a
      href={href}
      onMouseEnter={() => prefetchGuideDetail(guide.slug)}
      onClick={handleClick}
      className="guide-card group flex flex-col gap-y-6 no-underline text-[#1E1414]"
    >
      <figure className="relative w-full aspect-[0.8/1] rounded-[clamp(16px,13.1831px+0.751174vw,24px)] group-hover:rounded-[calc(1.75*clamp(16px,13.1831px+0.751174vw,24px))] [overflow:clip] bg-[#E9E4D4] transition-[border-radius,filter] duration-[400ms] ease-[cubic-bezier(0.33,1,0.68,1)] group-hover:brightness-[0.65] m-0">
        {imageSrc && (
          <img
            src={imageSrc}
            alt={displayTitle}
            loading="lazy"
            decoding="async"
            draggable={false}
            className="w-full h-full object-cover block select-none pointer-events-none"
          />
        )}
      </figure>

      <div>
        <div className="flex flex-nowrap items-center gap-2 overflow-hidden min-h-[28px]">
          {uniqueCategories.map((cat) => (
            <span
              key={cat.id || cat.slug || cat.title}
              className="tag px-3.5 py-1 rounded-full bg-[#FFFDF6]/40 border border-[#D0D4C8] !text-[12px] leading-[1.35] text-[#1E1414] whitespace-nowrap shrink-0"
            >
              {isVi ? translateGuideCategoryVi(cat.slug, cat.title) : cat.title}
            </span>
          ))}
          {isVi && resolvedVi && !resolvedVi.isStaticOrDbLocalized && (
            <span className="tag px-2.5 py-1 rounded-full bg-[#EDF4D4] border border-[#57772E]/35 !text-[11px] leading-[1.35] text-[#0C310A] whitespace-nowrap shrink-0">
              {GUIDES_UI_VI.onDemandBadge}
            </span>
          )}
        </div>

        <h5 className="huts-h5 mt-3 line-clamp-2 min-h-[2.6em] transition-colors duration-300 group-hover:!text-[#57772E]">
          {displayTitle}
        </h5>
      </div>
    </a>
  );
};

export default GuideCard;
