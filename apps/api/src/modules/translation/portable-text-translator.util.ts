import * as crypto from 'crypto';

export interface PortableTextSpanLike {
  _type?: string;
  _key?: string;
  marks?: string[];
  text?: string;
}

export interface PortableTextMarkDefLike {
  _key?: string;
  _type?: string;
  href?: string;
  url?: string;
  entry?: {
    resolved?: {
      slug?: string;
    };
  };
}

export interface PortableTextBlockLike {
  _type: string;
  _key?: string;
  style?: string;
  listItem?: string;
  children?: PortableTextSpanLike[];
  markDefs?: PortableTextMarkDefLike[];
  rows?: Array<{
    _type?: string;
    _key?: string;
    label?: string;
    text?: string;
  }>;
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

export interface MediaLike {
  _type?: string;
  mediaType?: string;
  caption?: string;
  image?: unknown;
  video?: unknown;
}

export interface PortfolioModuleLike {
  _type: string;
  isHeadline?: boolean;
  blockText?: PortableTextBlockLike[];
  media?: MediaLike;
  mainMedia?: MediaLike;
  element?: MediaLike;
  elements?: MediaLike[];
  items?: Array<{
    _type?: string;
    caption?: string;
    image?: unknown;
  }>;
  rows?: Array<{
    _type?: string;
    headline?: string;
    blockText?: PortableTextBlockLike[];
    rowMedia?: MediaLike;
  }>;
  label?: string;
  layout?: string;
  stats?: Array<{
    _type?: string;
    headline?: string;
    text?: string;
    flourish?: string;
  }>;
  cards?: unknown[];
  cta?: {
    _type?: string;
    text?: string;
    url?: string;
    entry?: unknown;
  };
  [key: string]: unknown;
}

const PURE_NUMERIC_OR_UNIT_RE =
  /^[\d\s.,+\-–—/%$₫€£°()'":;x×~]+(?:sqft|sq\s*ft|m²|m2|ha|acres?|bed|beds|bath|baths|ft|km|m|%|usd|vnd)?$/i;

export function isTranslatableText(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (trimmed.length === 0) return false;
  // Must contain at least one letter (Latin or Unicode)
  if (!/\p{L}/u.test(trimmed)) return false;
  if (PURE_NUMERIC_OR_UNIT_RE.test(trimmed)) return false;
  return true;
}

function getBlockPlainText(block: PortableTextBlockLike): string {
  return (block.children || []).map((span) => span.text || '').join('');
}

/**
 * Deterministically extracts all unique translatable strings from pageModules
 * in stable array traversal order (immune to PostgreSQL jsonb object key ordering).
 */
export function extractTranslatableStrings(modules: unknown): string[] {
  if (!Array.isArray(modules)) return [];

  const seen = new Set<string>();
  const ordered: string[] = [];

  const push = (raw: unknown) => {
    if (!isTranslatableText(raw)) return;
    const normalized = raw.trim();
    if (!seen.has(normalized)) {
      seen.add(normalized);
      ordered.push(normalized);
    }
  };

  const walkBlocks = (blocks?: PortableTextBlockLike[]) => {
    if (!Array.isArray(blocks)) return;
    for (const item of blocks) {
      if (!item || typeof item !== 'object') continue;
      if (item._type === 'block') {
        push(getBlockPlainText(item));
      } else if (item._type === 'dataTable' && Array.isArray(item.rows)) {
        for (const row of item.rows) {
          push(row?.label);
          push(row?.text);
        }
      } else if (item._type === 'button') {
        push(item.text);
      }
    }
  };

  for (const mod of modules as PortfolioModuleLike[]) {
    if (!mod || typeof mod !== 'object') continue;
    walkBlocks(mod.blockText);
    if (mod.media) push(mod.media.caption);
    if (mod.mainMedia) push(mod.mainMedia.caption);
    if (mod.element) push(mod.element.caption);
    if (Array.isArray(mod.elements)) {
      for (const el of mod.elements) push(el?.caption);
    }
    if (Array.isArray(mod.items)) {
      for (const item of mod.items) push(item?.caption);
    }
    if (Array.isArray(mod.rows)) {
      for (const row of mod.rows) {
        push(row?.headline);
        if (row?.rowMedia) push(row.rowMedia.caption);
        walkBlocks(row?.blockText);
      }
    }
    push(mod.label);
    if (Array.isArray(mod.stats)) {
      for (const stat of mod.stats) {
        push(stat?.text);
      }
    }
    if (mod.cta) push(mod.cta.text);
  }

  return ordered;
}

/**
 * Computes a deterministic SHA-256 sourceHash strictly from ordered extracted text strings
 * (plus title & readableLocation), avoiding false cache misses caused by PostgreSQL jsonb
 * key reordering.
 */
export function computeContentSourceHash(input: {
  title?: string | null;
  readableLocation?: string | null;
  pageModules?: unknown;
}): string {
  const extractedStrings = extractTranslatableStrings(input.pageModules);
  const canonicalPayload = JSON.stringify({
    title: (input.title || '').trim(),
    readableLocation: (input.readableLocation || '').trim(),
    strings: extractedStrings,
  });
  return crypto.createHash('sha256').update(canonicalPayload, 'utf8').digest('hex');
}

function replaceBlockTextPreservingLinks(
  block: PortableTextBlockLike,
  translatedText: string
): PortableTextBlockLike {
  const originalChildren = Array.isArray(block.children) ? block.children : [];
  const markDefs = Array.isArray(block.markDefs) ? block.markDefs : [];

  if (markDefs.length === 0) {
    const firstMarks =
      originalChildren.length === 1 && Array.isArray(originalChildren[0]?.marks)
        ? [...originalChildren[0].marks]
        : [];
    return {
      ...block,
      children: [
        {
          _type: 'span',
          _key: originalChildren[0]?._key || 'tr-0',
          marks: firstMarks,
          text: translatedText,
        },
      ],
    };
  }

  // Re-attach custom link marks onto matching glossary/anchor phrases when present
  const linkedAnchors: Array<{ text: string; marks: string[] }> = [];
  const standardMarks = new Set(['strong', 'b', 'em', 'i', 'underline', 'strike-through', 'code']);
  for (const span of originalChildren) {
    const customMarks = (span.marks || []).filter((m) => !standardMarks.has(m));
    if (customMarks.length > 0 && span.text && span.text.trim()) {
      linkedAnchors.push({ text: span.text.trim(), marks: [...(span.marks || [])] });
    }
  }

  if (linkedAnchors.length === 1) {
    const anchor = linkedAnchors[0];
    const idx = translatedText.toLowerCase().indexOf(anchor.text.toLowerCase());
    if (idx !== -1) {
      const before = translatedText.slice(0, idx);
      const matched = translatedText.slice(idx, idx + anchor.text.length);
      const after = translatedText.slice(idx + anchor.text.length);
      const spans: PortableTextSpanLike[] = [];
      if (before) spans.push({ _type: 'span', _key: 'tr-pre', marks: [], text: before });
      spans.push({ _type: 'span', _key: 'tr-link', marks: anchor.marks, text: matched });
      if (after) spans.push({ _type: 'span', _key: 'tr-post', marks: [], text: after });
      return { ...block, children: spans };
    }
  }

  // Fallback: keep translated paragraph readable + preserve link anchors cleanly at the end
  const spans: PortableTextSpanLike[] = [
    { _type: 'span', _key: 'tr-main', marks: [], text: translatedText },
  ];
  linkedAnchors.forEach((anchor, i) => {
    spans.push({ _type: 'span', _key: `tr-sep-${i}`, marks: [], text: ' · ' });
    spans.push({
      _type: 'span',
      _key: `tr-lnk-${i}`,
      marks: anchor.marks,
      text: `${anchor.text} ↗`,
    });
  });

  return { ...block, children: spans };
}

/**
 * Computes a deterministic SHA-256 hash directly from an ordered array of extracted strings.
 * Immune to PostgreSQL jsonb object key reordering.
 */
export function computeStringsSourceHash(strings: string[]): string {
  return crypto.createHash('sha256').update(JSON.stringify(strings), 'utf8').digest('hex');
}

export interface GuideImageBlockLike {
  _type: 'image';
  _key?: string;
  asset?: unknown;
  caption?: string;
  [key: string]: unknown;
}

export type GuideContentBlockLike = PortableTextBlockLike | GuideImageBlockLike;

export function extractGuideTranslatableStrings(input: {
  title?: string | null;
  excerpt?: string | null;
  contentBlocks?: unknown;
}): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];

  const push = (raw: unknown) => {
    if (!isTranslatableText(raw)) return;
    const normalized = raw.trim();
    if (!seen.has(normalized)) {
      seen.add(normalized);
      ordered.push(normalized);
    }
  };

  push(input.title);
  push(input.excerpt);

  if (Array.isArray(input.contentBlocks)) {
    for (const block of input.contentBlocks as GuideContentBlockLike[]) {
      if (!block || typeof block !== 'object') continue;
      if (block._type === 'block') {
        push(getBlockPlainText(block as PortableTextBlockLike));
      } else if (block._type === 'image') {
        push((block as GuideImageBlockLike).caption);
      }
    }
  }

  return ordered;
}

export function applyStringTranslationsToGuideBlocks(
  blocks: unknown,
  stringMap: Record<string, string>
): GuideContentBlockLike[] {
  if (!Array.isArray(blocks)) return [];
  if (!stringMap || Object.keys(stringMap).length === 0) {
    return blocks as GuideContentBlockLike[];
  }

  return (blocks as GuideContentBlockLike[]).map((block) => {
    if (!block || typeof block !== 'object') return block;
    if (block._type === 'block') {
      const textBlock = block as PortableTextBlockLike;
      const plain = getBlockPlainText(textBlock).trim();
      const mapped = plain ? stringMap[plain] : undefined;
      if (mapped && mapped.trim().length > 0) {
        return replaceBlockTextPreservingLinks(textBlock, mapped);
      }
      return block;
    }
    if (block._type === 'image') {
      const imgBlock = block as GuideImageBlockLike;
      const cap = typeof imgBlock.caption === 'string' ? imgBlock.caption.trim() : '';
      const mapped = cap ? stringMap[cap] : undefined;
      if (mapped && mapped.trim().length > 0) {
        return { ...imgBlock, caption: mapped };
      }
    }
    return block;
  });
}

export interface TabbedNavLike {
  active?: boolean;
  tabs?: Array<{
    title?: string;
    scrollTarget?: string;
    [key: string]: unknown;
  }>;
  [key: string]: unknown;
}

/**
 * Extracts translatable strings from a Development Opportunity while strictly
 * skipping raw custom HTML/CSS blocks (`claudeDesignBlock`) to preserve styles & DOM integrity.
 */
export function extractDevelopmentTranslatableStrings(input: {
  title?: string | null;
  readableLocation?: string | null;
  summary?: string | null;
  tabbedNav?: unknown;
  pageModules?: unknown;
}): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];

  const push = (raw: unknown) => {
    if (!isTranslatableText(raw)) return;
    const normalized = raw.trim();
    if (!seen.has(normalized)) {
      seen.add(normalized);
      ordered.push(normalized);
    }
  };

  push(input.title);
  push(input.readableLocation);
  push(input.summary);

  const nav = input.tabbedNav as TabbedNavLike | null | undefined;
  if (nav && Array.isArray(nav.tabs)) {
    for (const tab of nav.tabs) {
      push(tab?.title);
    }
  }

  const safeModules = Array.isArray(input.pageModules)
    ? (input.pageModules as PortfolioModuleLike[]).filter(
        (m) => m && typeof m === 'object' && m._type !== 'claudeDesignBlock'
      )
    : [];

  for (const str of extractTranslatableStrings(safeModules)) {
    push(str);
  }

  return ordered;
}

export function applyStringTranslationsToDevelopmentModules(
  modules: unknown,
  stringMap: Record<string, string>
): PortfolioModuleLike[] {
  if (!Array.isArray(modules)) return [];
  if (!stringMap || Object.keys(stringMap).length === 0) {
    return modules as PortfolioModuleLike[];
  }

  return (modules as PortfolioModuleLike[]).map((mod) => {
    if (!mod || typeof mod !== 'object') return mod;
    if (mod._type === 'claudeDesignBlock') {
      return mod;
    }
    const [translated] = applyStringTranslationsToModules([mod], stringMap);
    return translated ?? mod;
  });
}

export function applyStringTranslationsToTabbedNav(
  tabbedNav: unknown,
  stringMap: Record<string, string>
): unknown {
  if (!tabbedNav || typeof tabbedNav !== 'object') return tabbedNav;
  const nav = tabbedNav as TabbedNavLike;
  if (!Array.isArray(nav.tabs) || !stringMap || Object.keys(stringMap).length === 0) {
    return tabbedNav;
  }

  return {
    ...nav,
    tabs: nav.tabs.map((tab) => {
      if (!tab || typeof tab !== 'object') return tab;
      const key = typeof tab.title === 'string' ? tab.title.trim() : '';
      const mapped = key ? stringMap[key] : undefined;
      return mapped && mapped.trim().length > 0 ? { ...tab, title: mapped } : tab;
    }),
  };
}

export interface LandReportSectionLike {
  heading?: string;
  paragraphs?: string[];
  [key: string]: unknown;
}

export function extractLandReportTranslatableStrings(input: {
  title?: string | null;
  subtitle?: string | null;
  categoryLabel?: string | null;
  keyTakeaways?: unknown;
  sections?: unknown;
}): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];

  const push = (raw: unknown) => {
    if (!isTranslatableText(raw)) return;
    const normalized = raw.trim();
    if (!seen.has(normalized)) {
      seen.add(normalized);
      ordered.push(normalized);
    }
  };

  push(input.title);
  push(input.subtitle);
  push(input.categoryLabel);

  if (Array.isArray(input.keyTakeaways)) {
    for (const item of input.keyTakeaways) {
      push(item);
    }
  }

  if (Array.isArray(input.sections)) {
    for (const section of input.sections as LandReportSectionLike[]) {
      if (!section || typeof section !== 'object') continue;
      push(section.heading);
      if (Array.isArray(section.paragraphs)) {
        for (const para of section.paragraphs) {
          push(para);
        }
      }
    }
  }

  return ordered;
}

export function applyStringTranslationsToLandReportSections(
  sections: unknown,
  stringMap: Record<string, string>
): LandReportSectionLike[] {
  if (!Array.isArray(sections)) return [];
  if (!stringMap || Object.keys(stringMap).length === 0) {
    return sections as LandReportSectionLike[];
  }

  const translate = (raw: unknown): string | undefined => {
    if (typeof raw !== 'string') return undefined;
    const key = raw.trim();
    const mapped = key ? stringMap[key] : undefined;
    return mapped && mapped.trim().length > 0 ? mapped : raw;
  };

  return (sections as LandReportSectionLike[]).map((section) => {
    if (!section || typeof section !== 'object') return section;
    return {
      ...section,
      heading: translate(section.heading) ?? section.heading,
      paragraphs: Array.isArray(section.paragraphs)
        ? section.paragraphs.map((p) => translate(p) ?? p)
        : section.paragraphs,
    };
  });
}

export function translateStringList(
  items: unknown,
  stringMap: Record<string, string>
): string[] {
  if (!Array.isArray(items)) return [];
  return items.map((item) => {
    if (typeof item !== 'string') return String(item ?? '');
    const key = item.trim();
    const mapped = key ? stringMap[key] : undefined;
    return mapped && mapped.trim().length > 0 ? mapped : item;
  });
}

/**
 * Pure function that applies a string translation map onto cloned pageModules
 * while preserving all media assets, coordinates, layouts, and clickable links.
 */
export function applyStringTranslationsToModules(
  modules: unknown,
  stringMap: Record<string, string>
): PortfolioModuleLike[] {
  if (!Array.isArray(modules)) return [];
  if (!stringMap || Object.keys(stringMap).length === 0) {
    return modules as PortfolioModuleLike[];
  }

  const translate = (raw: unknown): string | undefined => {
    if (typeof raw !== 'string') return undefined;
    const key = raw.trim();
    if (!key) return raw;
    const mapped = stringMap[key];
    return typeof mapped === 'string' && mapped.trim().length > 0 ? mapped : raw;
  };

  const mapBlocks = (blocks?: PortableTextBlockLike[]): PortableTextBlockLike[] | undefined => {
    if (!Array.isArray(blocks)) return blocks;
    return blocks.map((item) => {
      if (!item || typeof item !== 'object') return item;
      if (item._type === 'block') {
        const plain = getBlockPlainText(item).trim();
        const mapped = plain ? stringMap[plain] : undefined;
        if (mapped && mapped.trim().length > 0) {
          return replaceBlockTextPreservingLinks(item, mapped);
        }
        return item;
      }
      if (item._type === 'dataTable' && Array.isArray(item.rows)) {
        return {
          ...item,
          rows: item.rows.map((row) => ({
            ...row,
            label: translate(row?.label) ?? row?.label,
            text: translate(row?.text) ?? row?.text,
          })),
        };
      }
      if (item._type === 'button') {
        return {
          ...item,
          text: translate(item.text) ?? item.text,
        };
      }
      return item;
    });
  };

  const mapMedia = (media?: MediaLike): MediaLike | undefined => {
    if (!media || typeof media !== 'object') return media;
    if (!media.caption) return media;
    return {
      ...media,
      caption: translate(media.caption) ?? media.caption,
    };
  };

  return (modules as PortfolioModuleLike[]).map((mod) => {
    if (!mod || typeof mod !== 'object') return mod;
    const next: PortfolioModuleLike = { ...mod };

    if (Array.isArray(mod.blockText)) {
      next.blockText = mapBlocks(mod.blockText);
    }
    if (mod.media) {
      next.media = mapMedia(mod.media);
    }
    if (mod.mainMedia) {
      next.mainMedia = mapMedia(mod.mainMedia);
    }
    if (mod.element) {
      next.element = mapMedia(mod.element);
    }
    if (Array.isArray(mod.elements)) {
      next.elements = mod.elements.map((el) => mapMedia(el) || el);
    }
    if (Array.isArray(mod.items)) {
      next.items = mod.items.map((item) =>
        item?.caption ? { ...item, caption: translate(item.caption) ?? item.caption } : item
      );
    }
    if (Array.isArray(mod.rows)) {
      next.rows = mod.rows.map((row) => ({
        ...row,
        headline: translate(row?.headline) ?? row?.headline,
        rowMedia: mapMedia(row?.rowMedia),
        blockText: mapBlocks(row?.blockText),
      }));
    }
    if (mod.label) {
      next.label = translate(mod.label) ?? mod.label;
    }
    if (Array.isArray(mod.stats)) {
      next.stats = mod.stats.map((stat) => ({
        ...stat,
        text: translate(stat?.text) ?? stat?.text,
      }));
    }
    if (mod.cta) {
      next.cta = {
        ...mod.cta,
        text: translate(mod.cta.text) ?? mod.cta.text,
      };
    }

    return next;
  });
}
