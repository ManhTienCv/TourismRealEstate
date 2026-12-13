import React, { useCallback, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ApiHttpError, apiClient } from '../api/client';
import guidesIndexRaw from '../data/guidesIndex.json';
import {
  buildGuideImageUrl,
  GuideCard,
  GuideCategoryRef,
  GuideSummary,
} from '../components/resources/GuideCard';
import { HutsButton } from '../components/common/HutsButton';
import { PreFooterBanner } from '../components/home/PreFooterBanner';
import { Footer } from '../components/common/Footer';
import { NotFoundPage } from './NotFoundPage';
import { useLocale } from '../i18n';
import { GUIDES_UI_VI, translateGuideCategoryVi } from '../i18n/resourcesVi';

interface GuideSpan {
  _type?: string;
  _key?: string;
  marks?: string[];
  text?: string;
}

interface GuideMarkDef {
  _key?: string;
  _type?: string;
  href?: string;
  url?: string;
  entry?: {
    resolved?: {
      slug?: string;
      title?: string | null;
    };
  };
}

interface GuideTextBlock {
  _type: 'block';
  _key?: string;
  style?: string;
  listItem?: string;
  children?: GuideSpan[];
  markDefs?: GuideMarkDef[];
}

interface GuideImageBlock {
  _type: 'image';
  _key?: string;
  asset?: {
    url?: string;
  };
  caption?: string;
}

type GuideContentBlock = GuideTextBlock | GuideImageBlock;

interface GuideDetailData {
  id: string;
  title: string;
  slug: string;
  date: string;
  author: string;
  heroImage: string;
  categories: GuideCategoryRef[];
  content: GuideContentBlock[];
  relatedArticles?: GuideSummary[];
  seo?: {
    title?: string;
    description?: string;
  };
}

interface GuidesIndexDataset {
  introText: string;
  categories: GuideCategoryRef[];
  guides: GuideSummary[];
}

const guidesIndex = guidesIndexRaw as GuidesIndexDataset;
const STANDARD_TEXT_MARKS = new Set(['strong', 'em', 'underline', 'strike-through', 'code']);

function formatGuideDate(isoDate?: string, locale: 'en' | 'vi' = 'en'): string {
  if (!isoDate) return '';
  const match = isoDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const utcDate = new Date(Date.UTC(year, month, day));
  if (Number.isNaN(utcDate.getTime())) return isoDate;
  return new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(utcDate);
}

function normalizeInternalLink(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith('/')) return trimmed;
  let normalized = trimmed.replace(/^\/portfolio\/\?/, '/portfolio?');
  if (normalized.length > 1 && normalized.endsWith('/') && !normalized.includes('?')) {
    normalized = normalized.slice(0, -1);
  }
  return normalized;
}

function navigateSpa(url: string): void {
  if (typeof window === 'undefined' || !url) return;
  const normalized = normalizeInternalLink(url);
  window.history.pushState({}, '', normalized);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

async function fetchGuideDetail(
  cleanSlug: string,
  locale: 'vi' | 'en'
): Promise<GuideDetailData> {
  const data = await apiClient.getGuide(cleanSlug, { locale });
  if (!data || !data.slug) {
    throw new Error(`Invalid guide data: ${cleanSlug}`);
  }
  const blocks = (Array.isArray(data.content)
    ? data.content
    : Array.isArray(data.contentBlocks)
      ? data.contentBlocks
      : []) as GuideContentBlock[];

  const relatedArticles: GuideSummary[] = Array.isArray(data.relatedArticles)
    ? data.relatedArticles.map((r) => ({
        id: r.id,
        slug: r.slug,
        title: r.title,
        date: r.date || r.publishedDate || '',
        author: r.author || 'TIE',
        heroImage: r.heroImage || r.heroImageUrl || '',
        excerpt: r.excerpt || '',
        categories: r.categories || [],
      }))
    : [];

  return {
    id: data.id,
    title: data.title,
    slug: data.slug,
    date: data.date || data.publishedDate || '',
    author: data.author || 'TIE',
    heroImage: data.heroImage || data.heroImageUrl || '',
    categories: data.categories || [],
    content: blocks,
    relatedArticles,
  };
}

function buildBlockMarkDefMap(block: GuideTextBlock): Map<string, GuideMarkDef> {
  const map = new Map<string, GuideMarkDef>();
  const markDefs = block.markDefs || [];
  if (markDefs.length === 0) return map;

  const customMarkOrder: string[] = [];
  for (const child of block.children || []) {
    for (const mark of child.marks || []) {
      if (!STANDARD_TEXT_MARKS.has(mark) && !customMarkOrder.includes(mark)) {
        customMarkOrder.push(mark);
      }
    }
  }

  for (let i = 0; i < customMarkOrder.length; i++) {
    const key = customMarkOrder[i];
    const matchedByKey = markDefs.find((md) => md._key && md._key === key);
    if (matchedByKey) {
      map.set(key, matchedByKey);
    } else if (i < markDefs.length) {
      map.set(key, markDefs[i]);
    }
  }

  return map;
}

function renderSpanTextWithBreaks(text: string): React.ReactNode {
  if (!text.includes('\n')) return text;
  const parts = text.split('\n');
  return parts.map((part, idx) => (
    <React.Fragment key={idx}>
      {part}
      {idx < parts.length - 1 && <br />}
    </React.Fragment>
  ));
}

function renderBlockChildren(block: GuideTextBlock): React.ReactNode {
  const rawChildren = block.children || [];
  const markDefMap = buildBlockMarkDefMap(block);

  // Loại bỏ khoảng trắng/xuống dòng thừa ở mép đầu và cuối block
  const cleanedTexts = rawChildren.map((c) => c.text || '');
  if (cleanedTexts.length > 0) {
    cleanedTexts[0] = cleanedTexts[0].replace(/^\n+/, '');
    const lastIdx = cleanedTexts.length - 1;
    cleanedTexts[lastIdx] = cleanedTexts[lastIdx].replace(/\n+$/, '');
  }

  return rawChildren.map((span, idx) => {
    const text = cleanedTexts[idx];
    if (!text) return null;

    let node: React.ReactNode = renderSpanTextWithBreaks(text);
    const marks = span.marks || [];

    if (marks.includes('code')) {
      node = (
        <code className="px-1.5 py-0.5 rounded bg-[#E9E4D4] font-mono text-[0.9em]">
          {node}
        </code>
      );
    }
    if (marks.includes('strike-through')) {
      node = <s>{node}</s>;
    }
    if (marks.includes('underline')) {
      node = <span className="underline">{node}</span>;
    }
    if (marks.includes('em')) {
      node = <em>{node}</em>;
    }
    if (marks.includes('strong')) {
      node = <strong className="font-semibold text-[#0C310A]">{node}</strong>;
    }

    const customMarkKey = marks.find((m) => !STANDARD_TEXT_MARKS.has(m) && markDefMap.has(m));
    if (customMarkKey) {
      const def = markDefMap.get(customMarkKey);
      const rawTarget = def?.url || def?.href || def?.entry?.resolved?.slug || '';
      if (rawTarget) {
        const isInternal = rawTarget.startsWith('/');
        const finalHref = isInternal ? normalizeInternalLink(rawTarget) : rawTarget;
        node = (
          <a
            href={finalHref}
            target={isInternal ? undefined : '_blank'}
            rel={isInternal ? undefined : 'noopener noreferrer'}
            onClick={(e) => {
              if (!isInternal) return;
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                return;
              }
              e.preventDefault();
              navigateSpa(finalHref);
            }}
            className="underline text-[#0C310A] hover:text-[#57772E] hover:no-underline transition-colors"
          >
            {node}
          </a>
        );
      }
    }

    return <React.Fragment key={span._key || idx}>{node}</React.Fragment>;
  });
}

function isBlockEmpty(block: GuideContentBlock): boolean {
  if (block._type === 'image') {
    return !block.asset?.url;
  }
  const text = (block.children || []).map((c) => c.text || '').join('');
  return text.trim().length === 0;
}

type RenderGroup =
  | { kind: 'bulletList'; items: GuideTextBlock[] }
  | { kind: 'single'; block: GuideContentBlock };

function groupGuideBlocks(blocks: GuideContentBlock[]): RenderGroup[] {
  const groups: RenderGroup[] = [];
  for (const block of blocks) {
    if (isBlockEmpty(block)) continue;
    if (block._type === 'block' && block.listItem === 'bullet') {
      const last = groups[groups.length - 1];
      if (last && last.kind === 'bulletList') {
        last.items.push(block);
      } else {
        groups.push({ kind: 'bulletList', items: [block] });
      }
    } else {
      groups.push({ kind: 'single', block });
    }
  }
  return groups;
}

export interface GuideDetailPageProps {
  slug: string;
}

export const GuideDetailPage: React.FC<GuideDetailPageProps> = ({ slug }) => {
  const { locale } = useLocale();
  const isVi = locale === 'vi';
  const cleanSlug = useMemo(() => slug.replace(/^\/+|\/+$/g, '').trim(), [slug]);

  const {
    data: guide,
    isLoading,
    isError,
    isFetching,
    isPlaceholderData,
  } = useQuery({
    queryKey: ['guide-detail', cleanSlug, locale],
    queryFn: () => fetchGuideDetail(cleanSlug, locale),
    enabled: Boolean(cleanSlug),
    placeholderData: (prev) => (prev?.slug === cleanSlug ? prev : undefined),
    staleTime: 30 * 60 * 1000,
    retry: (failureCount, err) => {
      if (err instanceof ApiHttpError && err.status === 404) return false;
      return failureCount < 1;
    },
  });

  useEffect(() => {
    if (guide?.title) {
      document.title = isVi
        ? `${guide.title} — ${GUIDES_UI_VI.detailTitleSuffix}`
        : `${guide.title} — TIE Guides`;
    } else if (cleanSlug && isLoading) {
      document.title = isVi ? GUIDES_UI_VI.pageTitle : 'TIE Guides — TIE';
    }
  }, [guide?.title, cleanSlug, isLoading, isVi]);

  const relatedGuides = useMemo(() => {
    if (!guide) return [];
    if (guide.relatedArticles && guide.relatedArticles.length > 0) {
      return guide.relatedArticles.slice(0, 3);
    }
    const primaryCatSlugs = new Set((guide.categories || []).map((c) => c.slug));
    const candidates = guidesIndex.guides.filter((g) => g.slug !== guide.slug);
    const sameCategory = candidates.filter((g) =>
      (g.categories || []).some((c) => primaryCatSlugs.has(c.slug))
    );
    const others = candidates.filter(
      (g) => !(g.categories || []).some((c) => primaryCatSlugs.has(c.slug))
    );
    return [...sameCategory, ...others].slice(0, 3);
  }, [guide]);

  const contentGroups = useMemo(
    () => groupGuideBlocks(guide?.content || []),
    [guide?.content]
  );

  const handleGoGuides = useCallback(
    (e?: React.MouseEvent, categorySlug?: string) => {
      if (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
          return;
        }
        e.preventDefault();
      }
      navigateSpa(categorySlug ? `/guides?category=${encodeURIComponent(categorySlug)}` : '/guides');
    },
    []
  );

  if (isLoading && Boolean(cleanSlug)) {
    return <div className="min-h-screen bg-[#FAF7ED]" />;
  }

  if (!cleanSlug || isError || !guide) {
    return <NotFoundPage />;
  }

  const formattedDate = formatGuideDate(guide.date, locale);
  const heroUrl = buildGuideImageUrl(guide.heroImage, 1800, 85);

  return (
    <article className="bg-[#FAF7ED] text-[#1E1414] min-h-screen font-sans selection:bg-[#CBE282] selection:text-[#0C310A]">
      {/* 1. Article Editorial Header */}
      <header className="pt-[clamp(8rem,6.5rem+4vw,11rem)] pb-[clamp(2rem,1.5rem+2vw,3.5rem)] px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] max-w-[1040px] mx-auto">
        <div className="flex flex-wrap items-center gap-3">
          <a
            href="/guides"
            onClick={(e) => handleGoGuides(e)}
            className="text-[13px] leading-none text-[#57772E] hover:text-[#0C310A] transition-colors no-underline mr-2"
          >
            {isVi ? GUIDES_UI_VI.backAllGuidesLabel : '← All Guides'}
          </a>

          {(guide.categories || []).map((cat) => (
            <a
              key={cat.id || cat.slug || cat.title}
              href={`/guides?category=${encodeURIComponent(cat.slug)}`}
              onClick={(e) => handleGoGuides(e, cat.slug)}
              className="tag px-3.5 py-1 rounded-full bg-[#FFFDF6]/60 border border-[#D0D4C8] text-[11.5px] leading-[1.35] text-[#1E1414] hover:bg-[#D5E798] hover:border-[#57772E] transition-colors no-underline whitespace-nowrap"
            >
              {isVi ? translateGuideCategoryVi(cat.slug, cat.title) : cat.title}
            </a>
          ))}

          {isVi && isFetching && isPlaceholderData && (
            <span className="text-[12px] text-[#57772E] bg-[#F5FFD5] border border-[#D0D4C8] rounded-full px-3 py-1">
              {GUIDES_UI_VI.translatingHint}
            </span>
          )}
        </div>

        <h1 className="huts-h2 mt-5 text-[#0C310A]">{guide.title}</h1>

        {(guide.author || formattedDate) && (
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-[#664A42]/75">
            {guide.author && (
              <span>
                {isVi ? `${GUIDES_UI_VI.byAuthorPrefix}: ${guide.author}` : `By ${guide.author}`}
              </span>
            )}
            {guide.author && formattedDate && <span aria-hidden="true">·</span>}
            {formattedDate && <time dateTime={guide.date}>{formattedDate}</time>}
          </div>
        )}
      </header>

      {/* 2. Hero Photography */}
      {heroUrl && (
        <div className="px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] max-w-[1280px] mx-auto">
          <figure className="w-full rounded-[clamp(16px,13.1831px+0.751174vw,24px)] [overflow:clip] bg-[#E9E4D4] m-0">
            <img
              src={heroUrl}
              alt={guide.title}
              className="w-full h-auto max-h-[75vh] object-cover block"
            />
          </figure>
        </div>
      )}

      {/* 3. PortableText Body */}
      <div className="block-text is-guide px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] py-[clamp(3rem,2.2rem+3vw,5rem)] max-w-[820px] mx-auto">
        {contentGroups.map((group, groupIdx) => {
          if (group.kind === 'bulletList') {
            return (
              <ul key={`ul-${groupIdx}`} className="my-6 flex flex-col gap-y-2.5 pl-5">
                {group.items.map((item, itemIdx) => (
                  <li
                    key={item._key || `li-${groupIdx}-${itemIdx}`}
                    className="flex items-start gap-3 huts-p leading-[1.7] text-[#664A42]"
                  >
                    <svg
                      width="14"
                      height="13"
                      viewBox="0 0 19 18"
                      fill="none"
                      aria-hidden="true"
                      className="shrink-0 mt-[0.45rem]"
                    >
                      <path d="M0 8.99805H16.7802" stroke="#57772E" strokeWidth="1.8" />
                      <path
                        d="M11.0684 17.7976C11.0684 12.77 14.3032 8.99938 18.0001 8.99938C15.6895 8.41283 11.0684 5.83203 11.0684 0.201172"
                        stroke="#57772E"
                        strokeWidth="1.8"
                      />
                    </svg>
                    <span className="min-w-0 flex-1">{renderBlockChildren(item)}</span>
                  </li>
                ))}
              </ul>
            );
          }

          const block = group.block;
          if (block._type === 'image') {
            const imgUrl = buildGuideImageUrl(block.asset?.url, 1400, 85);
            if (!imgUrl) return null;
            return (
              <figure
                key={block._key || `img-${groupIdx}`}
                className="my-10 rounded-[clamp(16px,13.1831px+0.751174vw,24px)] [overflow:clip] bg-[#E9E4D4]"
              >
                <img
                  src={imgUrl}
                  alt={block.caption || guide.title}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-auto block"
                />
              </figure>
            );
          }

          const content = renderBlockChildren(block);
          switch (block.style) {
            case 'h4':
              return (
                <h4
                  key={block._key || `h4-${groupIdx}`}
                  className="huts-h4 mt-14 mb-6 text-[#0C310A] first:mt-0"
                >
                  {content}
                </h4>
              );
            case 'h5':
              return (
                <h5
                  key={block._key || `h5-${groupIdx}`}
                  className="huts-h5 my-12 text-[#0C310A] first:mt-0"
                >
                  {content}
                </h5>
              );
            case 'label':
              return (
                <p
                  key={block._key || `label-${groupIdx}`}
                  className="huts-p !text-[#57772E] mt-8 mb-3"
                >
                  {content}
                </p>
              );
            case 'largeText':
              return (
                <p
                  key={block._key || `large-${groupIdx}`}
                  className="huts-p-large mb-6 text-[#0C310A]"
                >
                  {content}
                </p>
              );
            case 'blockquote':
              return (
                <blockquote
                  key={block._key || `quote-${groupIdx}`}
                  className="my-8 pl-6 border-l-2 border-[#57772E] font-serif text-[clamp(1.25rem,1.1rem+0.6vw,1.65rem)] leading-[1.45] text-[#0C310A]"
                >
                  {content}
                </blockquote>
              );
            default:
              return (
                <p
                  key={block._key || `p-${groupIdx}`}
                  className="huts-p mb-5 leading-[1.7] text-[#664A42]"
                >
                  {content}
                </p>
              );
          }
        })}
      </div>

      {/* 4. More Guides (Related 3 cards) */}
      {relatedGuides.length > 0 && (
        <section className="mx-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] pt-[clamp(3rem,2.2rem+3vw,5rem)] pb-[clamp(5rem,4rem+4vw,8rem)] border-t border-[#D0D4C8]">
          <h3 className="huts-h3 text-[#0C310A] mb-10">
            {isVi ? GUIDES_UI_VI.moreGuidesHeading : 'More Guides'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-x-[clamp(1rem,0.823944rem+0.751174vw,1.5rem)] gap-y-10">
            {relatedGuides.map((rel) => (
              <GuideCard
                key={rel.id || rel.slug}
                guide={rel}
                onNavigate={(nextSlug) => navigateSpa(`/guides/${nextSlug}`)}
              />
            ))}
          </div>
          <div className="mt-14 flex justify-center">
            <HutsButton
              variant="primary"
              withArrow
              href="/guides"
              onClick={(e) => handleGoGuides(e)}
            >
              {isVi ? GUIDES_UI_VI.allGuidesLabel : 'All Guides'}
            </HutsButton>
          </div>
        </section>
      )}

      {/* 5. Global PreFooter & Footer */}
      <div className="relative z-20">
        <PreFooterBanner />
        <Footer hasPreFooter />
      </div>
    </article>
  );
};

export default GuideDetailPage;
