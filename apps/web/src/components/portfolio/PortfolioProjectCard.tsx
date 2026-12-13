import React, { useMemo } from 'react';
import { getLocalizedVnPortfolioMeta } from '../../data/vnPortfolioDetails';
import { PORTFOLIO_UI_I18N, useLocale } from '../../i18n';
import { PortfolioCategory, PortfolioProjectItem } from './types';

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

const prefetchedPortfolioSlugs = new Set<string>();

function prefetchPortfolioDetailJson(slug: string): void {
  if (typeof window === 'undefined' || !slug || prefetchedPortfolioSlugs.has(slug)) return;
  prefetchedPortfolioSlugs.add(slug);
  fetch(`/data/portfolio/${encodeURIComponent(slug)}.json`).catch(() => {
    prefetchedPortfolioSlugs.delete(slug);
  });
}

export interface PortfolioProjectCardProps {
  project: PortfolioProjectItem;
}

export const PortfolioProjectCard: React.FC<PortfolioProjectCardProps> = ({ project }) => {
  const { locale } = useLocale();
  const copy = PORTFOLIO_UI_I18N[locale];
  const localizedMeta = useMemo(
    () => getLocalizedVnPortfolioMeta(project.slug, locale),
    [project.slug, locale]
  );
  const displayTitle = localizedMeta?.title || project.title;
  const displayLocation = localizedMeta?.readableLocation || project.readableLocation;

  const imageSrc = project.image
    ? project.image.includes('?')
      ? project.image
      : `${project.image}?w=800&q=80&auto=format`
    : '';

  const uniqueCategories = useMemo(
    () => getUniqueCategories(project.categories || []),
    [project.categories]
  );
  const visibleCategories = useMemo(
    () => uniqueCategories.slice(0, 3),
    [uniqueCategories]
  );
  const extraCategoryCount = Math.max(0, uniqueCategories.length - visibleCategories.length);

  const handleCardClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    if (typeof window !== 'undefined') {
      const targetUrl = `/portfolio/${project.slug}`;
      window.history.pushState({}, '', targetUrl);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const handleMouseEnter = () => {
    if (project.slug && !project.hidePage) {
      prefetchPortfolioDetailJson(project.slug);
    }
  };

  return (
    <a
      href={`/portfolio/${project.slug}`}
      onMouseEnter={handleMouseEnter}
      onClick={handleCardClick}
      className="group flex flex-col gap-y-4 no-underline"
    >
      <figure className="w-full rounded-[clamp(16px,13.1831px+0.751174vw,24px)] [overflow:clip] transition-[border-radius,filter] duration-[400ms] ease-[cubic-bezier(0.33,1,0.68,1)] group-hover:brightness-[0.65] group-hover:rounded-[calc(1.75*clamp(16px,13.1831px+0.751174vw,24px))] bg-[#E9E4D4]">
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={displayTitle}
            loading="lazy"
            decoding="async"
            className="w-full aspect-[5/3.5] object-cover block"
          />
        ) : (
          <div className="w-full aspect-[5/3.5] bg-[#E9E4D4]" />
        )}
      </figure>

      <div>
        <h5 className="huts-h5 line-clamp-1 transition-colors duration-200 group-hover:text-[#57772E]">
          {displayTitle}
        </h5>
        <p className="huts-p mt-0.5 line-clamp-1">
          {displayLocation?.trim() ? displayLocation : '\u00A0'}
        </p>
      </div>

      <div className="flex flex-nowrap items-center gap-1.5 overflow-hidden min-h-[28px]">
        {visibleCategories.map((cat) => (
          <span
            key={cat.id}
            className="text-[12px] leading-[1.35] tracking-[-0.0075rem] text-[#1E1414] bg-[#FFFDF6]/40 backdrop-blur-[8px] border border-[#D0D4C8] rounded-full px-3 py-1 whitespace-nowrap shrink-0"
          >
            {copy.optionLabels[cat.title] || cat.title}
          </span>
        ))}
        {extraCategoryCount > 0 && (
          <span className="text-[12px] leading-[1.35] tracking-[-0.0075rem] text-[#664A42] bg-[#FFFDF6]/60 border border-[#D0D4C8] rounded-full px-2.5 py-1 whitespace-nowrap shrink-0">
            +{extraCategoryCount}
          </span>
        )}
      </div>
    </a>
  );
};

export default PortfolioProjectCard;
