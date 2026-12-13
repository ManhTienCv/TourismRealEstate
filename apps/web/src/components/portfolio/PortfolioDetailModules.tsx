import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useScroll, useSpring, useTransform } from 'framer-motion';
import portfolioIndexRaw from '../../data/portfolioIndex.json';
import { useLocale, type Locale } from '../../i18n';
import { HutsButton } from '../common/HutsButton';
import { PortfolioProjectCard } from './PortfolioProjectCard';
import { PortfolioCategory, PortfolioIndexData, PortfolioLocation, PortfolioProjectItem } from './types';

// ============================================================================
// TYPES (Khớp 100% schema JSON đầu ra từ scripts/build-portfolio-data.mjs)
// ============================================================================

export interface SanityAssetRef {
  url?: string;
  _ref?: string;
  _type?: string;
}

export interface SanityMedia {
  _type?: string;
  mediaType?: 'image' | 'video' | string;
  caption?: string;
  image?: {
    _type?: string;
    asset?: SanityAssetRef;
  };
  video?: {
    _type?: string;
    asset?: SanityAssetRef;
  };
}

export interface PortableTextSpan {
  _type?: string;
  _key?: string;
  marks?: string[];
  text?: string;
}

export interface PortableTextMarkDef {
  _key: string;
  _type?: string;
  href?: string;
  url?: string;
}

export interface PortableTextBlock {
  _type: 'block';
  _key?: string;
  style?: 'label' | 'h3' | 'h4' | 'h5' | 'largeText' | 'normal' | string;
  listItem?: 'bullet' | 'number' | string;
  children?: PortableTextSpan[];
  markDefs?: PortableTextMarkDef[];
}

export interface DataTableRow {
  _type?: string;
  _key?: string;
  label?: string;
  text?: string;
}

export interface PortableTextDataTable {
  _type: 'dataTable';
  _key?: string;
  rows?: DataTableRow[];
}

export interface PortableTextButton {
  _type: 'button';
  _key?: string;
  text?: string;
  url?: string;
  textLink?: boolean;
  entry?: {
    resolved?: {
      slug?: string;
      title?: string | null;
    };
  };
}

export type PortableTextItem = PortableTextBlock | PortableTextDataTable | PortableTextButton;

export interface TextBlockModule {
  _type: 'textBlock';
  isHeadline?: boolean;
  blockText?: PortableTextItem[];
}

export interface FullWidthMediaModule {
  _type: 'fullWidthMedia';
  parallax?: boolean;
  media?: SanityMedia;
}

export interface ImageGridItem {
  _type?: string;
  caption?: string;
  image?: {
    _type?: string;
    asset?: SanityAssetRef;
  };
}

export interface ImageGridModule {
  _type: 'imageGrid';
  items?: ImageGridItem[];
}

export interface ImageSliderModule {
  _type: 'imageSlider';
  blockText?: PortableTextItem[];
  items?: ImageGridItem[];
}

export interface BackAndForthModule {
  _type: 'backAndForth';
  mediaSide?: 'left' | 'right' | string;
  multimedia?: boolean;
  element?: SanityMedia;
  elements?: SanityMedia[];
  blockText?: PortableTextItem[];
}

export interface AccordionRow {
  _type?: string;
  headline?: string;
  blockText?: PortableTextItem[];
  rowMedia?: SanityMedia;
}

export interface AccordionModule {
  _type: 'accordion';
  blockText?: PortableTextItem[];
  wMedia?: boolean;
  multiMedia?: boolean;
  mainMedia?: SanityMedia;
  rows?: AccordionRow[];
}

export interface StatEntry {
  _type?: string;
  headline?: string;
  text?: string;
  flourish?: 'shine' | 'stars' | string;
}

export interface StatsModule {
  _type: 'stats';
  label?: string;
  layout?: 'inline' | 'offset' | string;
  stats?: StatEntry[];
}

export interface CardsAcrossItem {
  _type?: string;
  _ref?: string;
  resolved?: {
    _type?: string;
    title?: string;
    slug?: string;
  };
}

export interface CardsAcrossModule {
  _type: 'cardsAcross';
  blockText?: PortableTextItem[];
  cards?: CardsAcrossItem[];
  cta?: PortableTextButton;
  number?: string;
}

export type PortfolioPageModule =
  | TextBlockModule
  | FullWidthMediaModule
  | ImageGridModule
  | ImageSliderModule
  | BackAndForthModule
  | AccordionModule
  | StatsModule
  | CardsAcrossModule;

export interface PortfolioDetailData {
  id: string;
  title: string;
  slug: string;
  readableLocation?: string;
  image: string;
  mobileImage?: string;
  categories?: PortfolioCategory[];
  location?: PortfolioLocation | null;
  seo?: {
    _type?: string;
    noindex?: boolean;
    title?: string;
  };
  pageModules?: PortfolioPageModule[];
}

export type AdjacentSpacingMode = 'default' | 'afterTextBlock' | 'afterHeadlineTextBlock';

// ============================================================================
// SHARED UTILITIES
// ============================================================================

const PORTFOLIO_INDEX = portfolioIndexRaw as PortfolioIndexData;

const SECTION_TOP_PADDING: Record<AdjacentSpacingMode, string> = {
  default: 'pt-[clamp(3rem,2.20775rem+3.38028vw,5.25rem)]',
  afterTextBlock: 'pt-[clamp(2rem,1.29577rem+3.0047vw,4rem)]',
  afterHeadlineTextBlock: 'pt-8 md:pt-10',
};

const SECTION_PADDING_BOTTOM = 'pb-[clamp(3rem,2.20775rem+3.38028vw,5.25rem)]';
const SECTION_PADDING_X = 'px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)]';
const MEDIA_RADIUS_CLASS = 'rounded-[clamp(16px,13.1831px+0.751174vw,24px)] [overflow:clip]';
const BLOCK_MARGIN_BOTTOM = 'mb-[clamp(1rem,0.823944rem+0.751174vw,1.5rem)] last:mb-0';

export function buildSanityImageUrl(url: string | undefined, width: number, quality = 85): string {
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

export function normalizeInternalPath(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith('/')) return trimmed;
  // Chuẩn hóa /portfolio/?project=... -> /portfolio?project=... để router khớp sạch
  let normalized = trimmed.replace(/^\/portfolio\/\?/, '/portfolio?');
  if (normalized.length > 1 && normalized.endsWith('/') && !normalized.includes('?')) {
    normalized = normalized.slice(0, -1);
  }
  return normalized;
}

export function navigateSpa(rawUrl: string): void {
  if (typeof window === 'undefined') return;
  const target = normalizeInternalPath(rawUrl);
  window.history.pushState({}, '', target);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export function hasNonEmptyBlockText(blocks?: PortableTextItem[]): boolean {
  if (!blocks || blocks.length === 0) return false;
  return blocks.some((item) => {
    if (item._type === 'button') return true;
    if (item._type === 'dataTable') return Boolean(item.rows && item.rows.length > 0);
    if (item._type === 'block') {
      const text = (item.children || []).map((c) => c.text || '').join('');
      return text.trim().length > 0;
    }
    return false;
  });
}

// ============================================================================
// AUTOPAUSE VIDEO HELPER
// ============================================================================

export interface AutoPauseVideoProps {
  src: string;
  poster?: string;
  className?: string;
  ariaLabel?: string;
  active?: boolean;
}

export const AutoPauseVideo: React.FC<AutoPauseVideoProps> = ({
  src,
  poster,
  className = 'w-full h-full object-cover block',
  ariaLabel,
  active = true,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const isIntersectingRef = useRef<boolean>(false);
  const activeRef = useRef<boolean>(active);
  activeRef.current = active;

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          isIntersectingRef.current = entry.isIntersecting;
          if (activeRef.current && entry.isIntersecting) {
            videoEl.play().catch(() => {
              // Bỏ qua nếu trình duyệt hạn chế autoplay trước khi có tương tác
            });
          } else {
            videoEl.pause();
          }
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(videoEl);

    return () => {
      isIntersectingRef.current = false;
      videoEl.pause();
      observer.disconnect();
    };
  }, [src]);

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    if (active && isIntersectingRef.current) {
      videoEl.play().catch(() => {
        // Bỏ qua nếu trình duyệt hạn chế autoplay trước khi có tương tác
      });
    } else {
      videoEl.pause();
    }
  }, [active]);

  return (
    <video
      ref={videoRef}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="metadata"
      aria-label={ariaLabel}
      className={className}
    />
  );
};

// ============================================================================
// PORTABLE TEXT RENDERER
// ============================================================================

const STANDARD_PORTABLE_MARKS = new Set([
  'strong',
  'b',
  'em',
  'i',
  'underline',
  'strike-through',
  'code',
]);

function buildBlockMarkDefMap(block: PortableTextBlock): Map<string, PortableTextMarkDef> {
  const map = new Map<string, PortableTextMarkDef>();
  const markDefs = block.markDefs || [];
  if (markDefs.length === 0) return map;

  const customOrder: string[] = [];
  for (const child of block.children || []) {
    for (const mark of child.marks || []) {
      if (!STANDARD_PORTABLE_MARKS.has(mark) && !customOrder.includes(mark)) {
        customOrder.push(mark);
      }
    }
  }

  for (let i = 0; i < customOrder.length; i++) {
    const markKey = customOrder[i];
    const keyed = markDefs.find((d) => d._key && d._key === markKey);
    if (keyed) {
      map.set(markKey, keyed);
    } else if (i < markDefs.length) {
      map.set(markKey, markDefs[i]);
    }
  }

  return map;
}

function renderSpanMarks(block: PortableTextBlock): React.ReactNode {
  const markDefMap = buildBlockMarkDefMap(block);
  const children = block.children || [];

  return children.map((span, idx) => {
    let node: React.ReactNode = span.text || '';
    const marks = span.marks || [];

    for (const mark of marks) {
      if (mark === 'strong' || mark === 'b') {
        node = <strong className="font-bold">{node}</strong>;
        continue;
      }
      if (mark === 'em' || mark === 'i') {
        node = <em className="italic">{node}</em>;
        continue;
      }
      if (mark === 'underline') {
        node = <span className="underline">{node}</span>;
        continue;
      }

      const def = markDefMap.get(mark) as
        | (PortableTextMarkDef & { entry?: { resolved?: { slug?: string } } })
        | undefined;
      const rawHref = def?.href || def?.url || def?.entry?.resolved?.slug;
      if (def && rawHref) {
        const isInternal = rawHref.startsWith('/');
        const isExternalHttp = /^https?:\/\//i.test(rawHref);
        const href = isInternal ? normalizeInternalPath(rawHref) : rawHref;

        node = (
          <a
            href={href}
            target={isExternalHttp ? '_blank' : undefined}
            rel={isExternalHttp ? 'noopener noreferrer' : undefined}
            onClick={
              isInternal
                ? (e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                      return;
                    }
                    e.preventDefault();
                    navigateSpa(href);
                  }
                : undefined
            }
            className="underline underline-offset-2 transition-colors hover:text-[#57772E] hover:no-underline"
          >
            {node}
          </a>
        );
      }
    }

    return <React.Fragment key={span._key || idx}>{node}</React.Fragment>;
  });
}

function getBlockClassName(style: string | undefined): string {
  switch (style) {
    case 'label':
      return `huts-p !text-[#57772E] ${BLOCK_MARGIN_BOTTOM}`;
    case 'h3':
      return `huts-h3 ${BLOCK_MARGIN_BOTTOM}`;
    case 'h4':
      return `huts-h4 ${BLOCK_MARGIN_BOTTOM}`;
    case 'h5':
      return `huts-h5 ${BLOCK_MARGIN_BOTTOM}`;
    case 'largeText':
      return `huts-p-large ${BLOCK_MARGIN_BOTTOM}`;
    case 'normal':
    default:
      return `huts-p ${BLOCK_MARGIN_BOTTOM}`;
  }
}

const STRUCTURAL_LABEL_VI: Record<string, string> = {
  overview: 'Tổng quan',
  'project overview': 'Tổng quan dự án',
  'floor plans': 'Mặt bằng thiết kế',
  'floor plan': 'Mặt bằng thiết kế',
  'project details': 'Thông số dự án',
  details: 'Thông số chi tiết',
  'related projects': 'Dự án liên quan',
  'more projects': 'Khám phá thêm dự án',
  'similar projects': 'Dự án tương tự',
  'all projects': 'Tất cả dự án',
  'learn more': 'Tìm hiểu thêm',
  'get started': 'Bắt đầu dự án',
  explore: 'Khám phá',
  size: 'Diện tích sàn',
  'lot size': 'Diện tích khu đất',
  location: 'Địa điểm',
  bedrooms: 'Số phòng ngủ',
  bathrooms: 'Số phòng tắm',
  standard: 'Mẫu tiêu chuẩn TIE',
  standards: 'Mẫu tiêu chuẩn TIE',
  'housing solution': 'Giải pháp nhà ở',
  environment: 'Môi trường cảnh quan',
  status: 'Trạng thái',
  year: 'Năm hoàn thiện',
  completed: 'Đã hoàn thiện',
  'in construction': 'Đang thi công',
  'design & permitting': 'Thiết kế & Pháp lý',
  forest: 'Rừng cây',
  wooded: 'Rừng cây',
  meadow: 'Đồng cỏ',
  mountain: 'Đồi núi',
  waterfront: 'Ven nước',
  custom: 'Thiết kế riêng',
  'second home': 'Nhà nghỉ cuối tuần',
  'starter home': 'Nhà khởi đầu',
  'forever home': 'Nhà ở lâu dài',
  'hybrid home': 'Nhà ở kết hợp',
  'investment property': 'BĐS đầu tư',
  'micro hospitality': 'Lưu trú sinh thái',
  'multi-generational compound': 'Tổ hợp đa thế hệ',
};

function translateStructuralText(raw: string | undefined, locale: Locale | undefined): string {
  if (!raw) return '';
  if (locale !== 'vi') return raw;
  const trimmed = raw.trim();
  const key = trimmed.toLowerCase();
  return STRUCTURAL_LABEL_VI[key] || raw;
}

export interface RenderBlockTextOptions {
  skipDataTable?: boolean;
  paragraphClassName?: string;
  locale?: Locale;
}

export function renderBlockText(
  blocks?: PortableTextItem[],
  options: RenderBlockTextOptions = {}
): React.ReactNode {
  if (!blocks || blocks.length === 0) return null;

  const elements: React.ReactNode[] = [];
  let bulletBuffer: PortableTextBlock[] = [];

  const flushBulletBuffer = (keyPrefix: string) => {
    if (bulletBuffer.length === 0) return;
    const listItems = bulletBuffer;
    bulletBuffer = [];
    elements.push(
      <ul key={keyPrefix} className={`space-y-2.5 ${BLOCK_MARGIN_BOTTOM}`}>
        {listItems.map((item, idx) => (
          <li key={item._key || `${keyPrefix}-li-${idx}`} className="flex items-start gap-2.5">
            <svg
              width="9"
              height="12"
              viewBox="0 0 9 12"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="shrink-0 mt-[0.3em]"
            >
              <path
                d="M0 6H7.5M4.2 2L7.8 6L4.2 10"
                stroke="#57772E"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className={options.paragraphClassName || 'huts-p'}>
              {renderSpanMarks(item)}
            </span>
          </li>
        ))}
      </ul>
    );
  };

  blocks.forEach((item, index) => {
    if (item._type === 'dataTable') {
      if (options.skipDataTable) return;
      flushBulletBuffer(`ul-before-${index}`);
      if (!item.rows || item.rows.length === 0) return;
      elements.push(
        <div key={item._key || `dt-${index}`} className={BLOCK_MARGIN_BOTTOM}>
          {item.rows.map((row, rowIdx) => (
            <div
              key={row._key || rowIdx}
              className="grid grid-cols-2 gap-x-[clamp(1rem,0.751174vw+0.823944rem,1.5rem)] py-4 min-[940px]:py-6 border-t border-[#D0D4C8] last:border-b"
            >
              <span className="huts-p opacity-50">
                {translateStructuralText(row.label, options.locale)}
              </span>
              <span className="huts-p">{translateStructuralText(row.text, options.locale)}</span>
            </div>
          ))}
        </div>
      );
      return;
    }

    if (item._type === 'button') {
      flushBulletBuffer(`ul-before-${index}`);
      const rawUrl = item.url || item.entry?.resolved?.slug || '/portfolio';
      const isInternal = rawUrl.startsWith('/');
      const isExternalHttp = /^https?:\/\//i.test(rawUrl);
      const href = isInternal ? normalizeInternalPath(rawUrl) : rawUrl;

      if (item.textLink) {
        elements.push(
          <div key={item._key || `btn-${index}`} className={`pt-2 ${BLOCK_MARGIN_BOTTOM}`}>
            <a
              href={href}
              target={isExternalHttp ? '_blank' : undefined}
              rel={isExternalHttp ? 'noopener noreferrer' : undefined}
              onClick={
                isInternal
                  ? (e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                        return;
                      }
                      e.preventDefault();
                      navigateSpa(href);
                    }
                  : undefined
              }
              className="group inline-flex items-center gap-2 font-sans text-[14px] leading-[1.4] text-[#0C310A] hover:text-[#57772E] transition-colors cursor-pointer no-underline"
            >
              <span>
                {translateStructuralText(item.text || 'Learn More', options.locale)}
              </span>
              <svg
                width="13"
                height="12"
                viewBox="0 0 19 18"
                fill="none"
                aria-hidden="true"
                className="shrink-0 transition-transform duration-200 group-hover:-rotate-45"
              >
                <path d="M0 8.99805H16.7802" stroke="currentColor" strokeWidth="1.8" />
                <path
                  d="M11.0684 17.7976C11.0684 12.77 14.3032 8.99938 18.0001 8.99938C15.6895 8.41283 11.0684 5.83203 11.0684 0.201172"
                  stroke="currentColor"
                  strokeWidth="1.8"
                />
              </svg>
            </a>
          </div>
        );
        return;
      }

      elements.push(
        <div key={item._key || `btn-${index}`} className={`pt-2 ${BLOCK_MARGIN_BOTTOM}`}>
          <HutsButton
            withArrow
            href={href}
            target={isExternalHttp ? '_blank' : undefined}
            rel={isExternalHttp ? 'noopener noreferrer' : undefined}
            onClick={
              isInternal
                ? (e) => {
                    e.preventDefault();
                    navigateSpa(href);
                  }
                : undefined
            }
          >
            {translateStructuralText(item.text || 'Learn More', options.locale)}
          </HutsButton>
        </div>
      );
      return;
    }

    // item._type === 'block'
    const rawText = (item.children || []).map((c) => c.text || '').join('');
    if (rawText.trim().length === 0) return;

    if (item.listItem === 'bullet') {
      bulletBuffer.push(item);
      return;
    }

    flushBulletBuffer(`ul-before-${index}`);

    const className =
      item.style === 'normal' && options.paragraphClassName
        ? `${options.paragraphClassName} ${BLOCK_MARGIN_BOTTOM}`
        : getBlockClassName(item.style);
    const key = item._key || `block-${index}`;
    const hasNoCustomMarks =
      (item.children || []).length === 1 &&
      ((item.children?.[0]?.marks || []).length === 0) &&
      (item.markDefs || []).length === 0;
    const isStructuralHeading =
      hasNoCustomMarks &&
      (item.style === 'label' || item.style === 'h3' || item.style === 'h4');
    const content = isStructuralHeading
      ? translateStructuralText(rawText, options.locale)
      : renderSpanMarks(item);

    switch (item.style) {
      case 'h3':
        elements.push(
          <h3 key={key} className={className}>
            {content}
          </h3>
        );
        break;
      case 'h4':
        elements.push(
          <h4 key={key} className={className}>
            {content}
          </h4>
        );
        break;
      case 'h5':
        elements.push(
          <h5 key={key} className={className}>
            {content}
          </h5>
        );
        break;
      case 'label':
      case 'largeText':
      case 'normal':
      default:
        elements.push(
          <p key={key} className={className}>
            {content}
          </p>
        );
        break;
    }
  });

  flushBulletBuffer('ul-end');
  return elements;
}

// ============================================================================
// MEDIA HELPERS & SUB-COMPONENTS
// ============================================================================

function getMediaPosterUrl(media: SanityMedia | undefined, width = 1200): string | undefined {
  const url = media?.image?.asset?.url;
  return url ? buildSanityImageUrl(url, width, 82) : undefined;
}

function resolveMediaHasContent(media?: SanityMedia): boolean {
  if (!media) return false;
  if (media.mediaType === 'video' && media.video?.asset?.url) return true;
  return Boolean(media.image?.asset?.url);
}

// ----------------------------------------------------------------------------
// 1. textBlock (3 biến thể: w-data-table | isHeadline | plain indented)
// ----------------------------------------------------------------------------

const TextBlockSection: React.FC<{
  module: TextBlockModule;
  spacing: AdjacentSpacingMode;
  sectionId?: string;
  locale: Locale;
}> = ({ module, spacing, sectionId, locale }) => {
  const blocks = module.blockText || [];
  const dataTableItem = blocks.find(
    (b): b is PortableTextDataTable =>
      b._type === 'dataTable' && Boolean(b.rows && b.rows.length > 0)
  );
  const leftBlocks = blocks.filter((b) => b._type !== 'dataTable');

  if (!hasNonEmptyBlockText(leftBlocks) && !dataTableItem) return null;

  // Biến thể A: Có dataTable (w-data-table)
  if (dataTableItem && dataTableItem.rows) {
    const firstNonEmpty = leftBlocks.find(
      (b) =>
        b._type !== 'block' ||
        (b.children || []).map((c) => c.text || '').join('').trim().length > 0
    );
    const startsWithLabel =
      firstNonEmpty?._type === 'block' && firstNonEmpty.style === 'label';

    return (
      <section
        id={sectionId}
        className={`text-block w-data-table py-12 min-[940px]:py-[4.5rem] ${SECTION_PADDING_X}`}
      >
        <div className="grid grid-cols-1 min-[940px]:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] gap-y-10 min-[940px]:gap-x-[clamp(4rem,9vw,8rem)] items-start">
          <div className="min-w-0">
            {renderBlockText(leftBlocks, { skipDataTable: true, locale })}
          </div>
          <div className={`data-table ${startsWithLabel ? 'min-[940px]:mt-12' : ''}`}>
            {dataTableItem.rows.map((row, idx) => (
              <div
                key={row._key || idx}
                className="row grid grid-cols-2 gap-x-[clamp(1rem,0.751174vw+0.823944rem,1.5rem)] py-4 min-[940px]:py-6 border-t border-[#D0D4C8] last:border-b"
              >
                <span className="huts-p opacity-50">
                  {translateStructuralText(row.label, locale)}
                </span>
                <span className="huts-p">{translateStructuralText(row.text, locale)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // Biến thể B: isHeadline === true
  if (module.isHeadline) {
    return (
      <section
        id={sectionId}
        className={`text-block pt-12 min-[940px]:pt-[4.5rem] pb-0 ${SECTION_PADDING_X}`}
      >
        <div className="grid grid-cols-1 min-[940px]:grid-cols-2">
          <div>{renderBlockText(leftBlocks, { locale })}</div>
        </div>
      </section>
    );
  }

  // Biến thể C: textBlock thường thụt 1 cột trên desktop
  const topPad =
    spacing === 'default'
      ? 'pt-12 min-[940px]:pt-[4.5rem]'
      : SECTION_TOP_PADDING[spacing];

  return (
    <section
      id={sectionId}
      className={`text-block ${topPad} pb-12 min-[940px]:pb-[4.5rem] ${SECTION_PADDING_X}`}
    >
      <div className="min-[940px]:ml-[8.33%] max-w-[780px]">
        {renderBlockText(leftBlocks, { locale })}
      </div>
    </section>
  );
};

// ----------------------------------------------------------------------------
// 2. fullWidthMedia (parallax / regular image / video + caption)
// ----------------------------------------------------------------------------

const ParallaxFullWidthImage: React.FC<{ url: string; caption?: string }> = ({ url, caption }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], ['-8%', '8%']);

  return (
    <div
      ref={containerRef}
      className={`relative h-[52vh] md:h-[78vh] w-full ${MEDIA_RADIUS_CLASS} bg-[#E9E4D4]`}
    >
      <motion.div
        style={{ y }}
        className="absolute -top-[9%] left-0 w-full h-[118%] will-change-transform"
      >
        <img
          src={buildSanityImageUrl(url, 1800, 85)}
          alt={caption || ''}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover block"
        />
      </motion.div>
    </div>
  );
};

const FullWidthMediaSection: React.FC<{
  module: FullWidthMediaModule;
  spacing: AdjacentSpacingMode;
}> = ({ module, spacing }) => {
  const media = module.media;
  if (!media) return null;

  const isVideo = media.mediaType === 'video' && Boolean(media.video?.asset?.url);
  const imageUrl = media.image?.asset?.url;
  if (!isVideo && !imageUrl) return null;
  const isSvg = Boolean(imageUrl && /\.svg(?:\?.*)?$/i.test(imageUrl));

  return (
    <section className={`full-width-media ${SECTION_TOP_PADDING[spacing]} ${SECTION_PADDING_BOTTOM} ${SECTION_PADDING_X}`}>
      {isVideo && media.video?.asset?.url ? (
        <div className={`${MEDIA_RADIUS_CLASS} bg-[#E9E4D4]`}>
          <AutoPauseVideo
            src={media.video.asset.url}
            poster={getMediaPosterUrl(media, 1800)}
            ariaLabel={media.caption || 'Project video'}
            className="w-full aspect-video object-cover block"
          />
        </div>
      ) : imageUrl && isSvg ? (
        <div className="w-full bg-transparent">
          <img
            src={imageUrl}
            alt={media.caption || ''}
            loading="lazy"
            decoding="async"
            className="w-full h-auto block object-contain"
          />
        </div>
      ) : imageUrl && module.parallax ? (
        <ParallaxFullWidthImage url={imageUrl} caption={media.caption} />
      ) : (
        <div className={`${MEDIA_RADIUS_CLASS} bg-[#E9E4D4]`}>
          <img
            src={buildSanityImageUrl(imageUrl, 1800, 85)}
            alt={media.caption || ''}
            loading="lazy"
            decoding="async"
            className="w-full h-auto block"
          />
        </div>
      )}

      {media.caption && <p className="mt-4 huts-p">{media.caption}</p>}
    </section>
  );
};

// ----------------------------------------------------------------------------
// 3. imageGrid (Lưới 2 cột dọc masonry chuẩn HUTS)
// ----------------------------------------------------------------------------

const ImageGridSection: React.FC<{
  module: ImageGridModule;
  spacing: AdjacentSpacingMode;
}> = ({ module, spacing }) => {
  const validItems = useMemo(
    () => (module.items || []).filter((item) => Boolean(item.image?.asset?.url)),
    [module.items]
  );

  if (validItems.length === 0) return null;

  const evenItems = validItems.filter((_, idx) => idx % 2 === 0);
  const oddItems = validItems.filter((_, idx) => idx % 2 === 1);

  const renderGridFigure = (item: ImageGridItem, key: string) => {
    const url = item.image?.asset?.url;
    if (!url) return null;
    return (
      <div key={key}>
        <figure className={`${MEDIA_RADIUS_CLASS} bg-[#E9E4D4] m-0`}>
          <img
            src={buildSanityImageUrl(url, 1100, 82)}
            alt={item.caption || ''}
            loading="lazy"
            decoding="async"
            className="w-full h-auto block object-cover"
          />
        </figure>
        {item.caption && <p className="mt-4 huts-p">{item.caption}</p>}
      </div>
    );
  };

  return (
    <section className={`image-grid ${SECTION_TOP_PADDING[spacing]} ${SECTION_PADDING_BOTTOM} ${SECTION_PADDING_X}`}>
      {/* Desktop: chia 2 cột đều chẵn/lẻ khớp nhịp chiều cao tự nhiên */}
      <div className="hidden md:flex items-start gap-x-[clamp(1rem,0.751174vw+0.823944rem,1.5rem)]">
        <div className="flex-1 min-w-0 flex flex-col gap-y-8">
          {evenItems.map((item, idx) => renderGridFigure(item, `even-${idx}`))}
        </div>
        <div className="flex-1 min-w-0 flex flex-col gap-y-8">
          {oddItems.map((item, idx) => renderGridFigure(item, `odd-${idx}`))}
        </div>
      </div>

      {/* Mobile: 1 cột tuần tự */}
      <div className="flex md:hidden flex-col gap-y-6">
        {validItems.map((item, idx) => renderGridFigure(item, `mob-${idx}`))}
      </div>
    </section>
  );
};

// ----------------------------------------------------------------------------
// 4. imageSlider (Floor Plans & Drawings + Con trỏ 96px mix-blend-difference)
// ----------------------------------------------------------------------------

const SLIDER_CLICK_COOLDOWN_MS = 350;
const SANITY_DIM_RE = /-(\d+)x(\d+)\.\w+(?:\?.*)?$/;

function parseSanityAspectRatio(url?: string): number {
  if (!url) return 1.5;
  const match = url.match(SANITY_DIM_RE);
  if (!match) return 1.5;
  const w = Number(match[1]);
  const h = Number(match[2]);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return 1.5;
  return w / h;
}

function buildImageSliderUrl(url: string, height = 960, quality = 85): string {
  try {
    const parsed = new URL(url);
    parsed.searchParams.delete('w');
    parsed.searchParams.set('h', String(height));
    parsed.searchParams.set('q', String(quality));
    parsed.searchParams.set('auto', 'format');
    return parsed.toString();
  } catch {
    const sep = url.includes('?') ? '&' : '?';
    return `${url}${sep}h=${height}&q=${quality}&auto=format`;
  }
}

const ImageSliderSection: React.FC<{
  module: ImageSliderModule;
  spacing: AdjacentSpacingMode;
  locale: Locale;
}> = ({ module, spacing, locale }) => {
  const items = useMemo(
    () => (module.items || []).filter((item) => Boolean(item.image?.asset?.url)),
    [module.items]
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [slideTargets, setSlideTargets] = useState<number[]>([0]);
  const [cursorVisible, setCursorVisible] = useState(false);
  const [direction, setDirection] = useState<'prev' | 'next'>('next');

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lastClickAtRef = useRef<number>(0);

  // Con trỏ vòng tròn 96px mượt với lò xo bám theo chuột
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const cursorX = useSpring(rawX, { stiffness: 380, damping: 34, mass: 0.2 });
  const cursorY = useSpring(rawY, { stiffness: 380, damping: 34, mass: 0.2 });

  useEffect(() => {
    slideRefs.current.length = items.length;
    setActiveIndex(0);
  }, [items]);

  useEffect(() => {
    const updateMetrics = () => {
      const viewportEl = viewportRef.current;
      const trackEl = trackRef.current;
      if (!viewportEl || !trackEl) return;

      const gutterPx = parseFloat(window.getComputedStyle(trackEl).paddingLeft) || 0;
      const maxTranslate = Math.max(0, trackEl.scrollWidth - viewportEl.clientWidth);

      const targets = items.map((_, i) => {
        const slideEl = slideRefs.current[i];
        if (!slideEl) return 0;
        const rawOffset = Math.max(0, slideEl.offsetLeft - gutterPx);
        return Math.min(rawOffset, maxTranslate);
      });

      setSlideTargets(targets.length > 0 ? targets : [0]);
      setActiveIndex((prev) => Math.min(prev, Math.max(0, items.length - 1)));
    };

    updateMetrics();

    const viewportEl = viewportRef.current;
    const trackEl = trackRef.current;
    if (!viewportEl || !trackEl) return;

    const ro = new ResizeObserver(updateMetrics);
    ro.observe(viewportEl);
    ro.observe(trackEl);
    window.addEventListener('resize', updateMetrics);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateMetrics);
    };
  }, [items]);

  const safeIndex = Math.min(activeIndex, Math.max(0, slideTargets.length - 1));
  const targetOffset = slideTargets[safeIndex] ?? 0;

  const stopIndices = useMemo(() => {
    if (slideTargets.length === 0) return [0];
    const stops: number[] = [0];
    let lastX = slideTargets[0] ?? 0;
    for (let i = 1; i < slideTargets.length; i++) {
      if (slideTargets[i] > lastX + 4) {
        stops.push(i);
        lastX = slideTargets[i];
      }
    }
    return stops;
  }, [slideTargets]);

  const nextSlideIndex = useMemo(() => {
    for (let i = safeIndex + 1; i < slideTargets.length; i++) {
      if (slideTargets[i] > targetOffset + 4) return i;
    }
    return -1;
  }, [safeIndex, slideTargets, targetOffset]);

  const prevSlideIndex = useMemo(() => {
    for (let i = safeIndex - 1; i >= 0; i--) {
      if (slideTargets[i] < targetOffset - 4) return i;
    }
    return -1;
  }, [safeIndex, slideTargets, targetOffset]);

  if (items.length === 0) return null;

  const hasMultipleStops = stopIndices.length > 1;
  const canGoPrev = prevSlideIndex !== -1;
  const canGoNext = nextSlideIndex !== -1;

  const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!hasMultipleStops) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    rawX.jump(x - 48);
    rawY.jump(y - 48);
    cursorX.jump(x - 48);
    cursorY.jump(y - 48);
    setDirection(x < rect.width / 2 ? 'prev' : 'next');
    setCursorVisible(true);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!hasMultipleStops) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    rawX.set(x - 48);
    rawY.set(y - 48);

    const nextDir = x < rect.width / 2 ? 'prev' : 'next';
    setDirection((prev) => (prev !== nextDir ? nextDir : prev));
    if (!cursorVisible) {
      cursorX.jump(x - 48);
      cursorY.jump(y - 48);
      setCursorVisible(true);
    }
  };

  const handleMouseLeave = () => {
    setCursorVisible(false);
  };

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!hasMultipleStops) return;
    const now = performance.now();
    if (now - lastClickAtRef.current < SLIDER_CLICK_COOLDOWN_MS) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    lastClickAtRef.current = now;

    if (clickX < rect.width / 2) {
      const lastStop = stopIndices[stopIndices.length - 1] ?? 0;
      setActiveIndex(prevSlideIndex !== -1 ? prevSlideIndex : lastStop);
    } else {
      setActiveIndex(nextSlideIndex !== -1 ? nextSlideIndex : 0);
    }
  };

  const isDimmed = (direction === 'prev' && !canGoPrev) || (direction === 'next' && !canGoNext);

  return (
    <section
      className={`image-slider ${SECTION_TOP_PADDING[spacing]} ${SECTION_PADDING_BOTTOM} [overflow-x:clip]`}
    >
      {hasNonEmptyBlockText(module.blockText) && (
        <div
          className={`${SECTION_PADDING_X} mb-[clamp(1.5rem,0.971831rem+2.25352vw,3rem)]`}
        >
          {renderBlockText(module.blockText, { locale })}
        </div>
      )}

      <div
        ref={viewportRef}
        onMouseEnter={handleMouseEnter}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onMouseDown={(e) => e.preventDefault()}
        onClick={handleTrackClick}
        className={`relative overflow-visible select-none ${hasMultipleStops ? 'cursor-pointer' : ''}`}
      >
        <motion.div
          ref={trackRef}
          animate={{ x: -targetOffset }}
          transition={{ duration: 0.6, ease: [0.45, 0, 0.2, 1] }}
          className={`relative flex w-max gap-[clamp(1rem,0.751174vw+0.823944rem,1.5rem)] ${SECTION_PADDING_X} will-change-transform`}
        >
          {items.map((item, idx) => {
            const url = item.image?.asset?.url;
            if (!url) return null;
            const ratio = parseSanityAspectRatio(url);
            return (
              <div
                key={idx}
                ref={(el) => {
                  slideRefs.current[idx] = el;
                }}
                className="w-[82vw] min-[940px]:w-max shrink-0 flex flex-col"
              >
                <figure
                  style={{ aspectRatio: String(ratio) }}
                  className={`w-full h-auto max-h-[68vh] min-[940px]:w-auto min-[940px]:h-[30rem] min-[940px]:max-h-none border border-[#D0D4C8] ${MEDIA_RADIUS_CLASS} bg-[#FFFDF6] m-0`}
                >
                  <img
                    src={buildImageSliderUrl(url, 960, 85)}
                    alt={item.caption || ''}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="block h-full w-full object-cover select-none pointer-events-none"
                  />
                </figure>
                {item.caption && (
                  <p className="mt-4 huts-p w-full min-[940px]:w-0 min-[940px]:min-w-full">
                    {item.caption}
                  </p>
                )}
              </div>
            );
          })}
        </motion.div>

        {/* Con trỏ 96px mix-blend-difference trên Desktop (>= 940px) */}
        {hasMultipleStops && (
          <motion.div
            aria-hidden="true"
            style={{ x: cursorX, y: cursorY }}
            initial={false}
            animate={
              cursorVisible
                ? { scale: 1, opacity: isDimmed ? 0.55 : 1 }
                : { scale: 0, opacity: 0 }
            }
            transition={{ duration: 0.2, ease: [0.33, 1, 0.68, 1] }}
            className="hidden min-[940px]:flex pointer-events-none absolute top-0 left-0 z-30 w-[6rem] h-[6rem] p-[2rem] rounded-full border border-white bg-transparent backdrop-blur-[4px] mix-blend-difference items-center justify-center will-change-transform"
          >
            <motion.div
              animate={{ rotate: direction === 'prev' ? -180 : 0 }}
              transition={{ duration: 0.26, ease: [0.33, 1, 0.68, 1] }}
              className="w-full h-full flex items-center justify-center"
            >
              <svg
                width="19"
                height="18"
                viewBox="0 0 19 18"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full h-full"
              >
                <path d="M0 8.99805H16.7802" stroke="#FFFDF6" strokeWidth="2" />
                <path
                  d="M11.0684 17.7976C11.0684 12.77 14.3032 8.99938 18.0001 8.99938C15.6895 8.41283 11.0684 5.83203 11.0684 0.201172"
                  stroke="#FFFDF6"
                  strokeWidth="2"
                />
              </svg>
            </motion.div>
          </motion.div>
        )}
      </div>

      {/* Pagination dots cho Mobile (< 940px) */}
      {hasMultipleStops && (
        <div className="flex min-[940px]:hidden justify-center items-center gap-2 mt-6">
          {stopIndices.map((stopIdx) => {
            const isActiveDot = Math.abs((slideTargets[stopIdx] ?? 0) - targetOffset) <= 4;
            return (
              <button
                key={stopIdx}
                type="button"
                onClick={() => setActiveIndex(stopIdx)}
                aria-label={`Slide ${stopIdx + 1}`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  isActiveDot ? 'w-6 bg-[#0C310A]' : 'w-2 bg-[#0C310A]/25'
                }`}
              />
            );
          })}
        </div>
      )}
    </section>
  );
};

// ----------------------------------------------------------------------------
// 5. backAndForth (2 cột đối xứng + reverse + multimedia deck)
// ----------------------------------------------------------------------------

const SingleMediaElement: React.FC<{ media: SanityMedia; altFallback?: string }> = ({
  media,
  altFallback = '',
}) => {
  if (media.mediaType === 'video' && media.video?.asset?.url) {
    return (
      <AutoPauseVideo
        src={media.video.asset.url}
        poster={getMediaPosterUrl(media, 1100)}
        ariaLabel={media.caption || altFallback}
        className="w-full h-full object-cover block"
      />
    );
  }
  const imageUrl = media.image?.asset?.url;
  if (!imageUrl) return null;
  return (
    <img
      src={buildSanityImageUrl(imageUrl, 1100, 85)}
      alt={media.caption || altFallback}
      loading="lazy"
      decoding="async"
      className="w-full h-full object-cover block"
    />
  );
};

const BackAndForthMultimediaDeck: React.FC<{ elements: SanityMedia[] }> = ({ elements }) => {
  const [activeIndex, setActiveIndex] = useState(0);

  const cycleNext = () => {
    setActiveIndex((prev) => (prev + 1) % elements.length);
  };

  return (
    <button
      type="button"
      onClick={cycleNext}
      aria-label={`Cycle photo (${activeIndex + 1} of ${elements.length})`}
      className="relative w-full h-full block cursor-pointer text-left focus:outline-none group"
    >
      {elements.map((el, idx) => {
        const isCurrent = idx === activeIndex;
        return (
          <motion.div
            key={idx}
            initial={false}
            animate={{
              opacity: isCurrent ? 1 : 0,
              scale: isCurrent ? 1 : 1.03,
            }}
            transition={{ duration: 0.4, ease: [0.33, 1, 0.68, 1] }}
            className={`absolute inset-0 w-full h-full ${isCurrent ? 'z-10' : 'z-0 pointer-events-none'}`}
          >
            <SingleMediaElement media={el} />
          </motion.div>
        );
      })}
      <span className="pointer-events-none absolute bottom-4 right-4 z-20 px-3 py-1 rounded-full bg-[#1E1414]/65 backdrop-blur-md text-[#FFFDF6] text-xs font-sans tracking-wide transition-transform duration-200 group-hover:scale-105">
        {activeIndex + 1} / {elements.length}
      </span>
    </button>
  );
};

const BackAndForthSection: React.FC<{
  module: BackAndForthModule;
  spacing: AdjacentSpacingMode;
  locale: Locale;
}> = ({ module, spacing, locale }) => {
  const isMediaRight = module.mediaSide === 'right';
  const multimediaElements = (module.elements || []).filter(resolveMediaHasContent);
  const singleElement = resolveMediaHasContent(module.element)
    ? module.element
    : multimediaElements[0];

  const hasMultimediaDeck = Boolean(module.multimedia && multimediaElements.length > 1);

  return (
    <section
      className={`back-and-forth ${SECTION_TOP_PADDING[spacing]} ${SECTION_PADDING_BOTTOM} ${SECTION_PADDING_X}`}
    >
      <div className="grid grid-cols-1 min-[940px]:grid-cols-2 items-center gap-10 min-[940px]:gap-[clamp(6rem,-5.28rem+19.2vw,12rem)]">
        {/* Khối Media */}
        <div
          className={`${isMediaRight ? 'min-[940px]:order-2' : 'min-[940px]:order-1'} aspect-square w-full ${MEDIA_RADIUS_CLASS} bg-[#E9E4D4] relative`}
        >
          {hasMultimediaDeck ? (
            <BackAndForthMultimediaDeck elements={multimediaElements} />
          ) : singleElement ? (
            <SingleMediaElement media={singleElement} />
          ) : null}
        </div>

        {/* Khối Text */}
        <div
          className={`${
            isMediaRight ? 'min-[940px]:order-1 min-[940px]:ml-[8.33%]' : 'min-[940px]:order-2'
          } max-w-[33.75rem]`}
        >
          {renderBlockText(module.blockText, { locale })}
        </div>
      </div>
    </section>
  );
};

// ----------------------------------------------------------------------------
// 6. accordion (w-media & w-multi-media chuẩn 100% CSS HUTS)
// ----------------------------------------------------------------------------

const AccordionSection: React.FC<{
  module: AccordionModule;
  spacing: AdjacentSpacingMode;
  locale: Locale;
}> = ({ module, spacing, locale }) => {
  const rows = module.rows || [];
  const hasMedia = module.wMedia !== false;
  const [activeIndex, setActiveIndex] = useState<number>(() => (hasMedia ? 0 : -1));
  const [lastMediaIndex, setLastMediaIndex] = useState<number>(0);

  if (rows.length === 0) return null;

  const isMultiMedia = Boolean(module.multiMedia);

  const handleToggle = (idx: number) => {
    setLastMediaIndex(idx);
    setActiveIndex((prev) => (prev === idx ? -1 : idx));
  };

  const renderDesktopMedia = () => {
    if (!hasMedia) return null;
    if (isMultiMedia) {
      const rowMedias = rows.map((row) =>
        resolveMediaHasContent(row.rowMedia) ? row.rowMedia : module.mainMedia
      );
      const validIndex = rowMedias.findIndex(resolveMediaHasContent);
      if (validIndex === -1) return null;

      return (
        <div
          className={`hidden min-[940px]:block aspect-[1670/1096] ${MEDIA_RADIUS_CLASS} relative bg-[#E9E4D4]`}
        >
          {rowMedias.map((media, idx) => {
            if (!media || !resolveMediaHasContent(media)) return null;
            const visibleIdx =
              activeIndex >= 0
                ? activeIndex
                : lastMediaIndex >= 0
                  ? lastMediaIndex
                  : validIndex;
            const isVisibleMedia = visibleIdx === idx;
            const isPlayingVideo = activeIndex === idx;

            return (
              <div
                key={idx}
                className={`absolute inset-0 w-full h-full transition-opacity duration-350 ${
                  isVisibleMedia ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                }`}
              >
                {media.mediaType === 'video' && media.video?.asset?.url ? (
                  <AutoPauseVideo
                    src={media.video.asset.url}
                    poster={getMediaPosterUrl(media, 1200)}
                    ariaLabel={media.caption || rows[idx]?.headline || ''}
                    active={isPlayingVideo}
                    className="w-full h-full object-cover block"
                  />
                ) : media.image?.asset?.url ? (
                  <img
                    src={buildSanityImageUrl(media.image.asset.url, 1200, 85)}
                    alt={media.caption || rows[idx]?.headline || ''}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover block"
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      );
    }

    // Chế độ single mainMedia
    const mainMedia = module.mainMedia || rows.find((r) => resolveMediaHasContent(r.rowMedia))?.rowMedia;
    if (!mainMedia || !resolveMediaHasContent(mainMedia)) return null;

    const isVideoMain = mainMedia.mediaType === 'video' && Boolean(mainMedia.video?.asset?.url);

    return (
      <div
        className={`${MEDIA_RADIUS_CLASS} relative bg-[#E9E4D4] ${
          isVideoMain ? 'aspect-video' : ''
        }`}
      >
        {isVideoMain && mainMedia.video?.asset?.url ? (
          <AutoPauseVideo
            src={mainMedia.video.asset.url}
            poster={getMediaPosterUrl(mainMedia, 1200)}
            ariaLabel={mainMedia.caption || 'Project feature video'}
            className="w-full h-full object-cover block"
          />
        ) : mainMedia.image?.asset?.url ? (
          <img
            src={buildSanityImageUrl(mainMedia.image.asset.url, 1200, 85)}
            alt={mainMedia.caption || ''}
            loading="lazy"
            decoding="async"
            className="w-full h-auto block object-cover"
          />
        ) : null}
      </div>
    );
  };

  const accordionRowsList = (
    <div className="accordion-wrapper">
      {rows.map((row, idx) => {
        const isActive = activeIndex === idx;
        const mobileMedia =
          hasMedia && isMultiMedia
            ? resolveMediaHasContent(row.rowMedia)
              ? row.rowMedia
              : module.mainMedia
            : undefined;

        return (
          <div
            key={idx}
            className={`row border-t border-[#D0D4C8] last:border-b transition-colors ${
              isActive ? 'border-b border-b-[#57772E]' : ''
            }`}
          >
            <button
              type="button"
              onClick={() => handleToggle(idx)}
              aria-expanded={isActive}
              className="accordion-tab w-full flex items-center justify-between gap-4 py-[clamp(1rem,0.823944rem+0.751174vw,1.5rem)] text-left cursor-pointer"
            >
              <h6
                className={`huts-p transition-colors duration-200 ${
                  isActive ? '!text-[#57772E]' : '!text-[#0C310A]'
                }`}
              >
                {row.headline}
              </h6>
              <svg
                width="13"
                height="14"
                viewBox="0 0 13 14"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className={`shrink-0 transition-transform duration-200 ${
                  isActive ? 'rotate-45 text-[#57772E]' : 'rotate-0 text-[#1E1414]'
                }`}
              >
                <path
                  d="M7.62657 6.0558L12.9996 6.0558V7.9728L7.62657 7.9728L7.62657 13.5348H5.68257L5.68257 7.9728H0.30957L0.30957 6.0558H5.68257V0.466797L7.62657 0.466797V6.0558Z"
                  fill="currentColor"
                />
              </svg>
            </button>

            <AnimatePresence initial={false}>
              {isActive && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: [0.33, 1, 0.68, 1] }}
                  className="overflow-hidden"
                >
                  <div className="pb-[clamp(1rem,0.823944rem+0.751174vw,1.5rem)]">
                    {mobileMedia && resolveMediaHasContent(mobileMedia) && (
                      <div
                        className={`min-[940px]:hidden mb-4 aspect-[16/10] ${MEDIA_RADIUS_CLASS} bg-[#E9E4D4]`}
                      >
                        <SingleMediaElement
                          media={mobileMedia}
                          altFallback={row.headline || ''}
                        />
                      </div>
                    )}
                    {renderBlockText(row.blockText, { locale })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );

  // Biến thể FAQ không có media (wMedia === false)
  if (!hasMedia) {
    return (
      <section
        className={`accordion ${SECTION_TOP_PADDING[spacing]} ${SECTION_PADDING_BOTTOM} ${SECTION_PADDING_X}`}
      >
        <div className="min-[940px]:flex justify-between items-start gap-12">
          <div className="header w-full min-[940px]:w-[34%] shrink-0 mb-8 min-[940px]:mb-0">
            {hasNonEmptyBlockText(module.blockText) &&
              renderBlockText(module.blockText, { locale })}
          </div>
          <div className="w-full min-[940px]:w-[58%]">{accordionRowsList}</div>
        </div>
      </section>
    );
  }

  return (
    <section
      className={`accordion w-media ${isMultiMedia ? 'w-multi-media' : ''} ${SECTION_TOP_PADDING[spacing]} ${SECTION_PADDING_BOTTOM} ${SECTION_PADDING_X}`}
    >
      {hasNonEmptyBlockText(module.blockText) && (
        <div className="mb-12 md:mb-16 max-w-[460px]">
          {renderBlockText(module.blockText, { locale })}
        </div>
      )}

      <div className="grid grid-cols-1 min-[940px]:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] gap-y-10 min-[940px]:gap-x-[clamp(3rem,7.5vw,6rem)] items-start">
        {renderDesktopMedia()}
        {accordionRowsList}
      </div>
    </section>
  );
};

// ----------------------------------------------------------------------------
// 7. stats (inline & offset)
// ----------------------------------------------------------------------------

const StatsSection: React.FC<{
  module: StatsModule;
  spacing: AdjacentSpacingMode;
  locale: Locale;
}> = ({ module, spacing, locale }) => {
  const stats = module.stats || [];
  if (stats.length === 0) return null;

  const isOffset = module.layout === 'offset';
  const translatedLabel = translateStructuralText(module.label, locale);

  return (
    <section className={`stats ${SECTION_TOP_PADDING[spacing]} ${SECTION_PADDING_BOTTOM} ${SECTION_PADDING_X}`}>
      {isOffset ? (
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,3fr)_minmax(0,9fr)] gap-y-6 gap-x-12 items-start">
          <div>
            {translatedLabel && <p className="label huts-p !text-[#57772E]">{translatedLabel}</p>}
          </div>
          <div className="stats-wrapper relative grid grid-cols-1 md:grid-cols-2 gap-x-12 pt-6">
            <span
              aria-hidden="true"
              className="hidden md:block absolute top-6 left-1/2 -translate-x-1/2 w-[1px] h-[calc(100%-1.5rem)] bg-[#D0D4C8]"
            />
            {stats.map((stat, idx) => (
              <div
                key={idx}
                className="stat min-h-[24dvh] md:min-h-[35dvh] py-[clamp(2.75rem,2.22183rem+2.25352vw,4.25rem)] flex flex-col justify-end items-start border-b border-[#D0D4C8] md:border-b-0 last:border-b-0"
              >
                <p className="font-serif font-normal text-[#0C310A] text-[clamp(4.75rem,3.16549rem+6.76056vw,9.25rem)] leading-none whitespace-nowrap mb-4">
                  {stat.headline}
                </p>
                <p className="huts-p">{stat.text}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          {translatedLabel && (
            <p className="label huts-p !text-[#57772E] border-b border-[#D0D4C8] pb-8">
              {translatedLabel}
            </p>
          )}
          <div className="stats-wrapper relative grid grid-cols-1 md:grid-cols-2 gap-x-12 pt-6">
            <span
              aria-hidden="true"
              className="hidden md:block absolute top-6 left-1/2 -translate-x-1/2 w-[1px] h-[calc(100%-1.5rem)] bg-[#D0D4C8]"
            />
            {stats.map((stat, idx) => (
              <div
                key={idx}
                className="stat min-h-[24dvh] md:min-h-[35dvh] py-[clamp(2.75rem,2.22183rem+2.25352vw,4.25rem)] flex flex-col justify-end items-start border-b border-[#D0D4C8] md:border-b-0 last:border-b-0"
              >
                <p className="font-serif font-normal text-[#0C310A] text-[clamp(4.75rem,3.16549rem+6.76056vw,9.25rem)] leading-none whitespace-nowrap mb-4">
                  {stat.headline}
                </p>
                <p className="huts-p">{stat.text}</p>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
};

// ----------------------------------------------------------------------------
// 8. cardsAcross (Related Projects)
// ----------------------------------------------------------------------------

function resolveCardProject(card: CardsAcrossItem): PortfolioProjectItem | undefined {
  const refId = card._ref;
  const resolvedSlug = card.resolved?.slug
    ?.replace(/^\/portfolio\//, '')
    .replace(/^\/+|\/+$/g, '');

  return PORTFOLIO_INDEX.projects.find((proj) => {
    if (refId && proj.id === refId) return true;
    if (resolvedSlug && proj.slug === resolvedSlug) return true;
    return false;
  });
}

const CardsAcrossSection: React.FC<{
  module: CardsAcrossModule;
  spacing: AdjacentSpacingMode;
  locale: Locale;
}> = ({ module, spacing, locale }) => {
  const matchedProjects = useMemo(() => {
    const seenIds = new Set<string>();
    const results: PortfolioProjectItem[] = [];
    for (const card of module.cards || []) {
      const proj = resolveCardProject(card);
      if (proj && !seenIds.has(proj.id)) {
        seenIds.add(proj.id);
        results.push(proj);
      }
    }
    return results;
  }, [module.cards]);

  if (matchedProjects.length === 0) return null;

  const ctaUrl = normalizeInternalPath(
    module.cta?.url || module.cta?.entry?.resolved?.slug || '/portfolio'
  );
  const ctaLabel = translateStructuralText(module.cta?.text || 'All Projects', locale);

  return (
    <section
      className={`cards-across ${SECTION_TOP_PADDING[spacing]} ${SECTION_PADDING_BOTTOM} ${SECTION_PADDING_X}`}
    >
      <div className="flex flex-col gap-y-[clamp(2.5rem,2rem+2vw,3.5rem)]">
        {hasNonEmptyBlockText(module.blockText) && (
          <div>{renderBlockText(module.blockText, { locale })}</div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-[clamp(1rem,0.751174vw+0.823944rem,1.5rem)]">
          {matchedProjects.map((project) => (
            <PortfolioProjectCard key={project.id} project={project} />
          ))}
        </div>

        <div className="flex justify-center">
          <HutsButton
            variant="primary"
            withArrow
            href={ctaUrl}
            className="mx-auto"
            onClick={(e) => {
              if (ctaUrl.startsWith('/')) {
                e.preventDefault();
                navigateSpa(ctaUrl);
              }
            }}
          >
            {ctaLabel}
          </HutsButton>
        </div>
      </div>
    </section>
  );
};

// ============================================================================
// MAIN MODULE ORCHESTRATOR
// ============================================================================

export interface PortfolioDetailModulesProps {
  modules?: PortfolioPageModule[];
  moduleIds?: Record<number, string>;
}

export const PortfolioDetailModules: React.FC<PortfolioDetailModulesProps> = ({
  modules = [],
  moduleIds,
}) => {
  const { locale } = useLocale();

  return (
    <>
      {modules.map((mod, idx) => {
        const prev = idx > 0 ? modules[idx - 1] : undefined;
        let spacing: AdjacentSpacingMode = 'default';
        if (prev && prev._type === 'textBlock') {
          spacing = prev.isHeadline ? 'afterHeadlineTextBlock' : 'afterTextBlock';
        }

        const key = `${mod._type}-${idx}`;

        switch (mod._type) {
          case 'textBlock':
            return (
              <TextBlockSection
                key={key}
                module={mod}
                spacing={spacing}
                sectionId={moduleIds?.[idx]}
                locale={locale}
              />
            );
          case 'fullWidthMedia':
            return <FullWidthMediaSection key={key} module={mod} spacing={spacing} />;
          case 'imageGrid':
            return <ImageGridSection key={key} module={mod} spacing={spacing} />;
          case 'imageSlider':
            return <ImageSliderSection key={key} module={mod} spacing={spacing} locale={locale} />;
          case 'backAndForth':
            return <BackAndForthSection key={key} module={mod} spacing={spacing} locale={locale} />;
          case 'accordion':
            return <AccordionSection key={key} module={mod} spacing={spacing} locale={locale} />;
          case 'stats':
            return <StatsSection key={key} module={mod} spacing={spacing} locale={locale} />;
          case 'cardsAcross':
            return <CardsAcrossSection key={key} module={mod} spacing={spacing} locale={locale} />;
          default:
            return null;
        }
      })}
    </>
  );
};

export default PortfolioDetailModules;
