import React, { useCallback, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { buildDevelopmentImageUrl, DevelopmentCategoryRef } from './DevelopmentsPage';
import {
  normalizeInternalPath,
  navigateSpa,
  PortfolioDetailModules,
  PortfolioPageModule,
  TextBlockModule,
} from '../components/portfolio/PortfolioDetailModules';
import { TabbedNav, TabbedNavItem } from '../components/resources/TabbedNav';
import { HutsButton } from '../components/common/HutsButton';
import { PreFooterBanner } from '../components/home/PreFooterBanner';
import { Footer } from '../components/common/Footer';
import { getLenis } from '../utils/smoothScroll';

interface RawTabbedNav {
  active?: boolean;
  tabs?: Array<{
    title?: string;
    scrollTarget?: string;
  }>;
}

interface ClaudeDesignBlockModule {
  _type: 'claudeDesignBlock';
  styles?: string;
  body?: string;
  sourceLabel?: string;
}

type DevelopmentModule = PortfolioPageModule | ClaudeDesignBlockModule;

interface DevelopmentDetailData {
  id: string;
  title: string;
  slug: string;
  readableLocation?: string;
  image?: string;
  location?: { lat: number; lng: number } | null;
  categories?: DevelopmentCategoryRef[];
  tabbedNav?: RawTabbedNav | null;
  pageModules?: DevelopmentModule[];
  seo?: {
    title?: string;
    description?: string;
  };
}

const CUSTOM_HTML_ROOT_VARS = {
  '--font-display': '"HW Cigars", serif',
  '--font-text': '"ABC Walter Neue", sans-serif',
  '--font-body': '"ABC Walter Neue", sans-serif',
  '--huts-sand': '#FAF7ED',
  '--huts-cream': '#FFFDF6',
  '--huts-pine': '#0C310A',
  '--huts-sap': '#57772E',
  '--huts-meadow': '#D5E798',
  '--huts-spring': '#F5FFD5',
  '--huts-sunshine': '#FFFF84',
  '--huts-beige': '#E4DAB4',
  '--huts-sky': '#D7E2F6',
  '--huts-lavender': '#CDC1F0',
  '--huts-berry': '#BF2724',
  '--huts-soil': '#664A42',
  '--huts-moss': '#1E1414',
  '--huts-deciduous': '#924D0C',
  '--huts-stroke-light': '#D0D4C8',
  '--huts-stroke-dark': '#534E4A',
} as React.CSSProperties;

function getUniqueCategories(categories: DevelopmentCategoryRef[] = []): DevelopmentCategoryRef[] {
  const seen = new Set<string>();
  return categories.filter((cat) => {
    const normalized = (cat.title || '').trim().toLowerCase();
    if (!normalized || seen.has(normalized)) return false;
    seen.add(normalized);
    return true;
  });
}

function getTextBlockPlainTitle(mod: TextBlockModule): string {
  return (mod.blockText || [])
    .map((item) =>
      item._type === 'block' ? (item.children || []).map((c) => c.text || '').join('') : ''
    )
    .join(' ')
    .trim();
}

async function fetchDevelopmentDetail(cleanSlug: string): Promise<DevelopmentDetailData> {
  const res = await fetch(`/data/developments/${encodeURIComponent(cleanSlug)}.json`);
  if (!res.ok) {
    throw new Error(`Development not found: ${cleanSlug}`);
  }
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json') && !contentType.includes('text/plain')) {
    throw new Error(`Invalid response type for development: ${cleanSlug}`);
  }
  const data = (await res.json()) as DevelopmentDetailData;
  if (!data || !data.slug) {
    throw new Error(`Invalid development data: ${cleanSlug}`);
  }
  return data;
}

export interface DevelopmentDetailPageProps {
  slug: string;
}

export const DevelopmentDetailPage: React.FC<DevelopmentDetailPageProps> = ({ slug }) => {
  const cleanSlug = useMemo(() => slug.replace(/^\/+|\/+$/g, ''), [slug]);

  const { data: dev, isLoading, isError } = useQuery({
    queryKey: ['development-detail', cleanSlug],
    queryFn: () => fetchDevelopmentDetail(cleanSlug),
    staleTime: 30 * 60 * 1000,
    retry: 1,
  });

  useEffect(() => {
    document.title = dev
      ? `${dev.title} — Development Opportunities — TIE`
      : 'Development Opportunities — TIE';
  }, [dev]);

  const claudeBlocks = useMemo(
    () =>
      (dev?.pageModules || []).filter(
        (m): m is ClaudeDesignBlockModule => m._type === 'claudeDesignBlock'
      ),
    [dev?.pageModules]
  );

  const combinedCustomStyles = useMemo(
    () =>
      claudeBlocks
        .map((b) => (b.styles || '').replace(/html\s*\{[^}]*scroll-behavior\s*:\s*smooth[^}]*\}/gi, ''))
        .filter(Boolean)
        .join('\n'),
    [claudeBlocks]
  );

  const standardModules = useMemo(
    () =>
      (dev?.pageModules || []).filter(
        (m): m is PortfolioPageModule => m._type !== 'claudeDesignBlock'
      ),
    [dev?.pageModules]
  );

  const { mappedTabs, moduleIds } = useMemo(() => {
    const rawTabs = dev?.tabbedNav?.active ? dev.tabbedNav.tabs || [] : [];
    if (rawTabs.length === 0) {
      return { mappedTabs: [] as TabbedNavItem[], moduleIds: {} as Record<number, string> };
    }

    const headlineIndices: number[] = [];
    standardModules.forEach((mod, idx) => {
      if (mod._type !== 'textBlock' || !mod.isHeadline) return;
      const plain = getTextBlockPlainTitle(mod);
      if (plain.toLowerCase() === 'timeline') return;
      headlineIndices.push(idx);
    });

    const ids: Record<number, string> = {};
    const tabs: TabbedNavItem[] = [];
    rawTabs.forEach((tab, idx) => {
      const targetModIdx = headlineIndices[idx];
      if (targetModIdx === undefined || !tab.title) return;
      const anchorId = `dev-phase-${idx}`;
      ids[targetModIdx] = anchorId;
      tabs.push({ id: anchorId, title: tab.title });
    });

    return { mappedTabs: tabs, moduleIds: ids };
  }, [dev?.tabbedNav, standardModules]);

  const handleGoDevelopments = useCallback((e?: React.MouseEvent) => {
    if (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      e.preventDefault();
    }
    navigateSpa('/developments');
  }, []);

  const handleCustomHtmlClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const targetEl = e.target as HTMLElement | null;
    const anchor = targetEl?.closest('a') as HTMLAnchorElement | null;
    if (!anchor) return;

    const rawHref = (anchor.getAttribute('href') || '').trim();
    if (!rawHref) return;

    if (rawHref.startsWith('#')) {
      const anchorId = rawHref.slice(1).trim();
      if (!anchorId) return;
      const scrollTarget = document.getElementById(anchorId);
      if (scrollTarget) {
        e.preventDefault();
        const lenis = getLenis();
        if (lenis) {
          lenis.scrollTo(scrollTarget, { offset: -90, duration: 0.85 });
        } else {
          scrollTarget.scrollIntoView({ behavior: 'smooth' });
        }
      }
      return;
    }

    if (rawHref.startsWith('/')) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      e.preventDefault();
      navigateSpa(normalizeInternalPath(rawHref));
      return;
    }

    if (/^https?:\/\//i.test(rawHref) && !anchor.getAttribute('target')) {
      e.preventDefault();
      window.open(rawHref, '_blank', 'noopener,noreferrer');
    }
  }, []);

  if (isLoading) {
    return <div className="min-h-screen bg-[#FAF7ED]" />;
  }

  if (isError || !dev) {
    return (
      <div className="bg-[#FAF7ED] text-[#1E1414] min-h-screen flex flex-col">
        <div className="flex-1 flex flex-col items-center justify-center px-6 pt-32 pb-20 text-center">
          <h1 className="huts-h3 text-[#0C310A] mb-4">Development not found</h1>
          <p className="huts-p text-[#664A42] max-w-md mb-8">
            The development opportunity you are looking for may no longer be available.
          </p>
          <HutsButton
            variant="primary"
            withArrow
            href="/developments"
            onClick={handleGoDevelopments}
          >
            All Developments
          </HutsButton>
        </div>
        <div className="relative z-20">
          <PreFooterBanner />
          <Footer hasPreFooter />
        </div>
      </div>
    );
  }

  // Nhánh B: 6 dự án Custom HTML (claudeDesignBlock)
  if (claudeBlocks.length > 0) {
    return (
      <article className="bg-[#FAF7ED] text-[#1E1414] min-h-screen font-sans selection:bg-[#CBE282] selection:text-[#0C310A]">
        <div
          className="tie-dev-custom-root relative w-full bg-[#FAF7ED]"
          style={CUSTOM_HTML_ROOT_VARS}
          onClick={handleCustomHtmlClick}
        >
          {combinedCustomStyles && (
            <style dangerouslySetInnerHTML={{ __html: combinedCustomStyles }} />
          )}

          {claudeBlocks.map((block, idx) => (
            <div
              key={`${dev.slug}-custom-${idx}`}
              dangerouslySetInnerHTML={{ __html: block.body || '' }}
            />
          ))}
        </div>

        <div className="relative z-20">
          <PreFooterBanner />
          <Footer hasPreFooter />
        </div>
      </article>
    );
  }

  // Nhánh A: 8 dự án chuẩn module + Hero 100dvh + TabbedNav
  const heroUrl = buildDevelopmentImageUrl(dev.image, 1920, 85);
  const categories = getUniqueCategories(dev.categories || []);

  return (
    <article className="bg-[#FAF7ED] text-[#1E1414] min-h-screen font-sans selection:bg-[#CBE282] selection:text-[#0C310A]">
      {/* 1. Fullscreen Hero Photography */}
      <section className="detail-page-header relative w-full h-[100dvh] min-h-[580px] bg-[#1E1414] overflow-hidden flex items-end">
        {heroUrl && (
          <img
            src={heroUrl}
            alt={dev.title}
            className="absolute inset-0 w-full h-full object-cover block"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-black/0 via-black/15 to-black/55 pointer-events-none"
        />

        <div className="relative z-10 w-full px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] pb-[clamp(3rem,2.2rem+3vw,5.5rem)]">
          <h1 className="huts-h1 !text-[#FFFDF6]">{dev.title}</h1>
          {dev.readableLocation && (
            <p className="mt-2 text-[#FFFDF6]/85 huts-p">{dev.readableLocation}</p>
          )}
          {categories.length > 0 && (
            <div className="tags flex flex-wrap gap-2 mt-4">
              {categories.map((cat) => (
                <span
                  key={cat.id || cat.title}
                  className="tag dark px-[clamp(0.5rem,0.323944rem+0.751174vw,1rem)] py-[clamp(0.25rem,0.161972rem+0.375587vw,0.5rem)] rounded-full !bg-[#1E1414]/35 backdrop-blur-[8px] border border-[#534E4A] text-[#FFFDF6] text-[clamp(0.625rem,0.580986rem+0.187793vw,0.75rem)] leading-[1.5] whitespace-nowrap"
                >
                  {cat.title}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 2. Optional TabbedNav */}
      {mappedTabs.length > 0 && (
        <div className="pt-8">
          <TabbedNav tabs={mappedTabs} />
        </div>
      )}

      {/* 3. Standard Portfolio Modules + FAQ */}
      <div className="bg-[#FAF7ED]">
        <PortfolioDetailModules modules={standardModules} moduleIds={moduleIds} />
      </div>

      {/* 4. Global PreFooter & Footer */}
      <div className="relative z-20">
        <PreFooterBanner />
        <Footer hasPreFooter />
      </div>
    </article>
  );
};

export default DevelopmentDetailPage;
