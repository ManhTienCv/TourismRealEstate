import React, { useMemo } from 'react';
import { getLenis } from '../../utils/smoothScroll';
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
  const imageSrc = project.image
    ? project.image.includes('?')
      ? project.image
      : `${project.image}?w=800&q=80&auto=format`
    : '';

  const uniqueCategories = useMemo(
    () => getUniqueCategories(project.categories || []),
    [project.categories]
  );

  const handleCardClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    if (typeof window !== 'undefined') {
      const targetUrl = `/portfolio/${project.slug}`;
      window.history.pushState({}, '', targetUrl);
      window.dispatchEvent(new PopStateEvent('popstate'));
      const lenis = getLenis();
      if (lenis) {
        lenis.scrollTo(0, { immediate: true });
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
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
            alt={project.title}
            loading="lazy"
            decoding="async"
            className="w-full aspect-[5/3.5] object-cover block"
          />
        ) : (
          <div className="w-full aspect-[5/3.5] bg-[#E9E4D4]" />
        )}
      </figure>

      <div>
        <h5 className="huts-h5 transition-colors duration-200 group-hover:text-[#57772E]">
          {project.title}
        </h5>
        {project.readableLocation && (
          <p className="text-[13.5px] leading-[1.4] text-[#664A42] mt-1">
            {project.readableLocation}
          </p>
        )}
      </div>

      {uniqueCategories.length > 0 && (
        <div className="flex flex-wrap gap-[clamp(0.25rem,0.161972rem+0.375587vw,0.5rem)]">
          {uniqueCategories.map((cat) => (
            <span
              key={cat.id}
              className="text-[clamp(0.625rem,0.580986rem+0.187793vw,0.75rem)] leading-[1.5] tracking-[clamp(-0.0075rem,-0.00580986rem-0.00187793vw,-0.00625rem)] text-[#1E1414] bg-[#FFFDF6]/40 backdrop-blur-[8px] border border-[#D0D4C8] rounded-full px-[clamp(0.5rem,0.323944rem+0.751174vw,1rem)] py-[clamp(0.25rem,0.161972rem+0.375587vw,0.5rem)] whitespace-nowrap"
            >
              {cat.title}
            </span>
          ))}
        </div>
      )}
    </a>
  );
};

export default PortfolioProjectCard;
