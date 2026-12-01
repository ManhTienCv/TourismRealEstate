import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const ROOT_INPUT_PATH = path.resolve(ROOT_DIR, 'huts-resources-full.json');
const SCRIPTS_INPUT_PATH = path.resolve(ROOT_DIR, 'scripts/huts-resources-full.json');
const INPUT_PATH = fs.existsSync(ROOT_INPUT_PATH) ? ROOT_INPUT_PATH : SCRIPTS_INPUT_PATH;

const FIELD_REPORT_OUTPUT_PATH = path.resolve(ROOT_DIR, 'apps/web/src/data/fieldReportData.json');
const GUIDES_INDEX_OUTPUT_PATH = path.resolve(ROOT_DIR, 'apps/web/src/data/guidesIndex.json');
const GUIDES_DETAIL_DIR = path.resolve(ROOT_DIR, 'apps/web/public/data/guides');
const DEVELOPMENTS_INDEX_OUTPUT_PATH = path.resolve(
  ROOT_DIR,
  'apps/web/src/data/developmentsIndex.json'
);
const DEVELOPMENTS_DETAIL_DIR = path.resolve(ROOT_DIR, 'apps/web/public/data/developments');

const PROTECTED_KEYS = new Set(['_id', '_ref', '_rev', '_type', 'slug', 'airtableId']);

const INTERNAL_PATHS = [
  '/portfolio',
  '/housing-solutions',
  '/standards',
  '/what-is-a-standard',
  '/get-started',
  '/guides',
  '/developments',
  '/the-field-report',
];

const FIELD_REPORT_TAB_IDS = {
  regions: 'regions',
  land: 'land',
  'project status': 'project-status',
  sizing: 'sizing',
  pricing: 'pricing',
  use: 'use',
  timeline: 'timeline',
};

function cleanSlug(raw = '', prefix = '') {
  let s = String(raw || '').trim();
  if (prefix) {
    s = s.replace(new RegExp(`^/?${prefix}/?`, 'i'), '');
  }
  return s.replace(/^\/+|\/+$/g, '');
}

function toTabId(title = '') {
  const lower = title.trim().toLowerCase();
  if (FIELD_REPORT_TAB_IDS[lower]) return FIELD_REPORT_TAB_IDS[lower];
  return lower
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizeInternalHutsUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    if (host !== 'huts.com' && host !== 'www.huts.com') return rawUrl;

    const pathname = parsed.pathname || '/';
    const normalizedPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/';
    const isInternalAllowed =
      normalizedPath === '/' ||
      INTERNAL_PATHS.some(
        (prefix) => normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`)
      );

    if (!isInternalAllowed) return rawUrl;

    parsed.searchParams.delete('mc_cid');
    parsed.searchParams.delete('mc_eid');
    const qs = parsed.searchParams.toString();
    return `${normalizedPath}${qs ? `?${qs}` : ''}${parsed.hash || ''}`;
  } catch {
    return rawUrl;
  }
}

function sanitizeText(str, { isClaudeBody = false } = {}) {
  if (typeof str !== 'string' || !str) return str;

  // Rewrite only allowed internal https://(www.)huts.com/... URLs and strip tracking params
  let out = str.replace(/https?:\/\/(?:www\.)?huts\.com(?:\/[^\s"'<>)]*)?/gi, (match) =>
    normalizeInternalHutsUrl(match)
  );

  // Replace support email safely
  out = out.replace(/hello@huts\.com/gi, 'hello@tie.com');

  if (isClaudeBody) {
    // Only replace brand word HUTS inside HTML text nodes (between > and <), never touching tags/classes/CSS vars/CDN URLs
    out = out.replace(/>([^<]*)</g, (_, textNode) => `>${textNode.replace(/\bHUTS\b/g, 'TIE')}<`);
    return out;
  }

  // Skip brand replacement on standalone asset URLs (Sanity, Cloudinary, Substack, Luma)
  if (/^https?:\/\/(?:cdn\.sanity\.io|res\.cloudinary\.com|hutsliving\.substack\.com)/i.test(out.trim())) {
    return out;
  }

  out = out.replace(/\bHUTS\b/g, 'TIE');
  return out;
}

function sanitizeDeep(val, { keyName = '', preserveStyles = false } = {}) {
  if (typeof val === 'string') {
    if (preserveStyles) return val;
    return sanitizeText(val, { isClaudeBody: keyName === 'body' });
  }
  if (Array.isArray(val)) {
    return val.map((item) => sanitizeDeep(item, { preserveStyles }));
  }
  if (val && typeof val === 'object') {
    const isClaudeModule = val._type === 'claudeDesignBlock';
    const next = {};
    for (const [k, v] of Object.entries(val)) {
      if (PROTECTED_KEYS.has(k)) {
        next[k] = v;
        continue;
      }
      if (isClaudeModule && k === 'styles') {
        next[k] = v;
        continue;
      }
      if (k === 'asset' && v && typeof v === 'object') {
        next[k] = v;
        continue;
      }
      next[k] = sanitizeDeep(v, { keyName: k, preserveStyles });
    }
    return next;
  }
  return val;
}

function extractBlocksText(blocks = [], { filterStyle = null, joinWith = '\n\n' } = {}) {
  if (!Array.isArray(blocks)) return '';
  const parts = [];
  for (const b of blocks) {
    if (!b || b._type !== 'block') continue;
    if (filterStyle && b.style !== filterStyle) continue;
    const text = (b.children || [])
      .map((c) => c.text || '')
      .join('')
      .trim();
    if (text) parts.push(text);
  }
  return parts.join(joinWith);
}

function extractExcerpt(blocks = [], maxLen = 160) {
  if (!Array.isArray(blocks)) return '';
  for (const b of blocks) {
    if (!b || b._type !== 'block') continue;
    if (b.style && b.style !== 'normal') continue;
    const text = sanitizeText(
      (b.children || [])
        .map((c) => c.text || '')
        .join('')
        .replace(/\s+/g, ' ')
        .trim()
    );
    if (!text) continue;
    if (text.length <= maxLen) return text;
    const cut = text.slice(0, maxLen - 3);
    const lastSpace = cut.lastIndexOf(' ');
    const safeCut = lastSpace > maxLen * 0.55 ? cut.slice(0, lastSpace) : cut;
    return `${safeCut.replace(/[,:;.\s]+$/, '')}...`;
  }
  return '';
}

function compareAscii(a = '', b = '') {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function ensureCleanJsonDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
  for (const file of fs.readdirSync(dirPath)) {
    if (file.endsWith('.json')) {
      fs.unlinkSync(path.join(dirPath, file));
    }
  }
}

function main() {
  if (!fs.existsSync(INPUT_PATH)) {
    console.error(`Khong tim thay file nguon: ${INPUT_PATH}`);
    process.exit(1);
  }

  console.log(`Reading resources source: ${INPUT_PATH}`);
  const raw = JSON.parse(fs.readFileSync(INPUT_PATH, 'utf8'));
  const docs = Array.isArray(raw.docs) ? raw.docs : [];

  // --------------------------------------------------------------------------
  // 1. FIELD REPORT (/the-field-report -> fieldReportData.json)
  // --------------------------------------------------------------------------
  const frDoc = docs.find((d) => d.slug?.current === '/the-field-report');
  if (!frDoc) {
    throw new Error('Khong tim thay document slug "/the-field-report" trong huts-resources-full.json');
  }

  const rawTabs = frDoc.tabbedNav?.tabs || [];
  const rawSections = (frDoc.fieldReportModules || []).filter(
    (m) => m._type === 'fieldReportSection'
  );

  const tabs = [];
  const sections = rawSections.map((sec, idx) => {
    const headingFromBlocks = sanitizeText(
      extractBlocksText(sec.blockText, { filterStyle: 'h3', joinWith: ' ' })
    );
    const descriptionFromBlocks = sanitizeText(
      extractBlocksText(sec.blockText, { filterStyle: 'normal', joinWith: ' ' })
    );
    const tabTitle = sanitizeText(rawTabs[idx]?.title || headingFromBlocks || `Section ${idx + 1}`);
    const id = toTabId(tabTitle);

    tabs.push({ id, title: tabTitle });

    return {
      id,
      heading: headingFromBlocks || tabTitle,
      description: descriptionFromBlocks,
      layout: sec.layout || 'two',
      cards: sanitizeDeep(sec.cards || []),
    };
  });

  const fieldReportData = {
    title: sanitizeText(frDoc.title || 'The Field Report'),
    seo: sanitizeDeep(frDoc.seo || {}),
    tabs,
    sections,
  };

  fs.mkdirSync(path.dirname(FIELD_REPORT_OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(FIELD_REPORT_OUTPUT_PATH, JSON.stringify(fieldReportData, null, 2), 'utf8');

  // --------------------------------------------------------------------------
  // 2. GUIDES (guidesIndex.json + 100 public/data/guides/<slug>.json)
  // --------------------------------------------------------------------------
  const guideIndexDoc = docs.find((d) => d._type === 'guideIndex');
  const categoryDocs = docs
    .filter((d) => d._type === 'guideCategory')
    .sort((a, b) => compareAscii(a.orderRank || '', b.orderRank || ''));

  const categories = categoryDocs.map((c) => ({
    id: c._id,
    title: sanitizeText(c.title || ''),
    slug: cleanSlug(c.slug?.current || ''),
  }));

  const guideDocs = docs
    .filter((d) => d._type === 'guide')
    .sort((a, b) => {
      const dateCmp = compareAscii(b.date || '', a.date || '');
      if (dateCmp !== 0) return dateCmp;
      return compareAscii(a.orderRank || '', b.orderRank || '');
    });

  ensureCleanJsonDir(GUIDES_DETAIL_DIR);

  const guideSummaries = [];
  for (const g of guideDocs) {
    const slug = cleanSlug(g.slug?.current || '', 'guides');
    const title = sanitizeText(g.title || '');
    const heroImage = g.hero?.asset?.url || '';
    const cats = (g.categories || []).map((c) => ({
      id: c._ref || c.resolved?._id || '',
      title: sanitizeText(c.resolved?.title || ''),
      slug: cleanSlug(c.resolved?.slug || ''),
    }));
    const excerpt = extractExcerpt(g.content || [], 160);

    guideSummaries.push({
      id: g._id,
      title,
      slug,
      date: g.date || '',
      author: sanitizeText(g.author || ''),
      heroImage,
      categories: cats,
      excerpt,
    });

    const guideDetail = {
      id: g._id,
      title,
      slug,
      date: g.date || '',
      author: sanitizeText(g.author || ''),
      heroImage,
      categories: cats,
      content: sanitizeDeep(g.content || []),
      seo: sanitizeDeep(g.seo || {}),
    };

    fs.writeFileSync(
      path.join(GUIDES_DETAIL_DIR, `${slug}.json`),
      JSON.stringify(guideDetail, null, 2),
      'utf8'
    );
  }

  const guidesIndexData = {
    introText: sanitizeText(extractBlocksText(guideIndexDoc?.blockText || [], { joinWith: ' ' })),
    categories,
    guides: guideSummaries,
  };

  fs.writeFileSync(GUIDES_INDEX_OUTPUT_PATH, JSON.stringify(guidesIndexData), 'utf8');

  // --------------------------------------------------------------------------
  // 3. DEVELOPMENTS (developmentsIndex.json + 14 public/data/developments/<slug>.json)
  // --------------------------------------------------------------------------
  const devIndexDoc = docs.find((d) => d._id === 'DevelopmentIndex' || d.slug?.current === '/developments');
  const devDocs = docs
    .filter((d) => d._type === 'development')
    .sort((a, b) => compareAscii(a.orderRank || 'z', b.orderRank || 'z'));

  ensureCleanJsonDir(DEVELOPMENTS_DETAIL_DIR);

  const developmentSummaries = [];
  for (const dev of devDocs) {
    const slug = cleanSlug(dev.slug?.current || '', 'developments');
    const title = sanitizeText(dev.title || '');
    const readableLocation = sanitizeText(dev.readableLocation || '');
    const image = dev.image?.asset?.url || dev.imageUrl || '';
    const categoriesList = (dev.categories || []).map((c) => ({
      id: c._ref || c.resolved?._id || '',
      title: sanitizeText(c.resolved?.title || ''),
      slug: cleanSlug(c.resolved?.slug || ''),
    }));
    const hasClaudeDesignBlock = (dev.pageModules || []).some(
      (m) => m._type === 'claudeDesignBlock'
    );
    const summaryText = sanitizeText(dev.summary || dev.seo?.description || '');

    developmentSummaries.push({
      id: dev._id,
      title,
      slug,
      readableLocation,
      image,
      location: dev.location || null,
      categories: categoriesList,
      summary: summaryText,
      isCustomHtml: Boolean(hasClaudeDesignBlock),
    });

    const devDetail = {
      id: dev._id,
      title,
      slug,
      readableLocation,
      image,
      location: dev.location || null,
      categories: categoriesList,
      tabbedNav: sanitizeDeep(dev.tabbedNav || null),
      pageModules: sanitizeDeep(dev.pageModules || []),
      seo: sanitizeDeep(dev.seo || {}),
    };

    fs.writeFileSync(
      path.join(DEVELOPMENTS_DETAIL_DIR, `${slug}.json`),
      JSON.stringify(devDetail, null, 2),
      'utf8'
    );
  }

  const developmentsIndexData = {
    introHeadline: sanitizeText(
      extractBlocksText(devIndexDoc?.blockText || [], { filterStyle: 'h5', joinWith: ' ' })
    ),
    introBody: sanitizeText(
      extractBlocksText(devIndexDoc?.blockText || [], { filterStyle: 'normal', joinWith: ' ' })
    ),
    developments: developmentSummaries,
  };

  fs.writeFileSync(
    DEVELOPMENTS_INDEX_OUTPUT_PATH,
    JSON.stringify(developmentsIndexData, null, 2),
    'utf8'
  );

  const guideFilesCount = fs.readdirSync(GUIDES_DETAIL_DIR).filter((f) => f.endsWith('.json')).length;
  const devFilesCount = fs
    .readdirSync(DEVELOPMENTS_DETAIL_DIR)
    .filter((f) => f.endsWith('.json')).length;

  console.log('Done! Generated resources datasets:');
  console.log(`- fieldReportData.json: ${sections.length} sections (${tabs.map((t) => t.title).join(', ')})`);
  console.log(`- guidesIndex.json: ${categories.length} categories, ${guideSummaries.length} guides -> ${guideFilesCount} detail files`);
  console.log(`- developmentsIndex.json: ${developmentSummaries.length} developments -> ${devFilesCount} detail files`);
}

main();
