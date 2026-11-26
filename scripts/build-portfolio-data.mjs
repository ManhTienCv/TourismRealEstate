import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const ROOT_INPUT_PATH = path.resolve(ROOT_DIR, 'huts-portfolio-full.json');
const SCRIPTS_INPUT_PATH = path.resolve(ROOT_DIR, 'scripts/huts-portfolio-full.json');
const INPUT_PATH = fs.existsSync(ROOT_INPUT_PATH) ? ROOT_INPUT_PATH : SCRIPTS_INPUT_PATH;

const INDEX_OUTPUT_PATH = path.resolve(ROOT_DIR, 'apps/web/src/data/portfolioIndex.json');
const DETAIL_OUTPUT_DIR = path.resolve(ROOT_DIR, 'apps/web/public/data/portfolio');

const PROTECTED_KEYS = new Set(['_id', '_ref', '_rev', '_type', 'slug', 'airtableId']);

const AREA_FALLBACK_SQFT = {
  '41c68a93-5849-45ed-be0c-ccbffcf67997': 400, // <500 Sqft
  'cb6e6a9d-78ab-4432-b90b-780c838f7087': 750, // 500 - 1,000 Sqft
  'd268b8f2-e5f4-4c6f-83ec-8af1b22f0f04': 1250, // 1,000-1,500 Sqft
  '2b2a4cb2-d286-4064-a278-b8b4db9c919f': 1750, // 1,500-2,000 Sqft
  'bc4c1e10-aee4-42cb-a4cd-1aac04982768': 2500, // 2,000-3,000 Sqft
  '5da61c56-3f1c-434d-89a1-8356bd8f90ba': 3500, // 3,000+ Sqft
};

const BEDROOMS_MAP = {
  'a11335c4-7389-404a-9503-aa11209d4a8e': 0, // Studio
  '4b2697b1-f12f-451e-807a-b72882b634c9': 1, // 1 Bed
  'd2575890-203d-4d49-8b7a-b25ff076c212': 2, // 2 Bed
  '4de89742-b9ca-4bba-ace3-a8583edb8125': 3, // 3 Bed
  '3381386d-05ed-4ea0-98a6-c25c49da4af2': 4, // 4 Bed
  '1833241e-2f57-4778-be6c-16548ed1bb34': 5, // 5 Bed
  'a0455486-b1d9-4748-8a98-854025f0436c': 6, // 6+ Bed
};

const FILTER_GROUP_DEFINITIONS = [
  {
    key: 'housingSolution',
    title: 'Housing Solution',
    options: [
      { id: 'bdbe0b53-e452-4350-9c8b-fb4c901321fe', label: 'ADU' },
      { id: '7e80fb78-0d01-44a3-a6ef-dd1d476c3174', label: 'Starter Home' },
      { id: '07a4e30f-7e47-4c1c-8c19-f1e0b08c53d3', label: 'Forever Home' },
      { id: '91e6a2be-56da-4d78-b1a3-8dfc42db4ec3', label: 'Second Home' },
      { id: 'ee11aca6-a411-4456-9d23-4f04c9893408', label: 'Hybrid Home' },
      { id: 'da65750e-5902-4353-af41-1b4660511a76', label: 'Investment Property' },
      { id: '24fae7fa-6717-4943-83b1-f76259b7fd14', label: 'Micro Hospitality' },
      { id: 'b5cd187e-149d-4cc4-aa42-5d3bc195e7d5', label: 'Multi-Generational Compound' },
    ],
  },
  {
    key: 'bedrooms',
    title: 'Bedrooms',
    options: [
      { id: 'a11335c4-7389-404a-9503-aa11209d4a8e', label: 'Studio' },
      { id: '4b2697b1-f12f-451e-807a-b72882b634c9', label: '1 Bed' },
      { id: 'd2575890-203d-4d49-8b7a-b25ff076c212', label: '2 Bed' },
      { id: '4de89742-b9ca-4bba-ace3-a8583edb8125', label: '3 Bed' },
      { id: '3381386d-05ed-4ea0-98a6-c25c49da4af2', label: '4 Bed' },
      { id: '1833241e-2f57-4778-be6c-16548ed1bb34', label: '5 Bed' },
      { id: 'a0455486-b1d9-4748-8a98-854025f0436c', label: '6+ Bed' },
    ],
  },
  {
    key: 'bathrooms',
    title: 'Bathrooms',
    options: [
      { id: '9ad9de0f-6963-4fb8-929e-5a4aabec97d0', label: '1 Bath' },
      { id: 'aaf5ba09-27aa-4205-8df9-4228441d176b', label: '2 Bath' },
      { id: '64762308-71d6-4c3e-8888-bbb6ff59c469', label: '2.5 Bath' },
      { id: '4116dfb0-6ada-44fb-904c-10761dba7c43', label: '3 Bath' },
      { id: '4fd17562-b8f1-45b7-bda9-41b44a4efa02', label: '3.5 Bath' },
      { id: '6560ded0-8a5b-432d-a16c-09ab93a6efed', label: '4 Bath' },
      { id: '848a889d-89ce-47eb-9a03-aac336235db3', label: '4+ Bath' },
    ],
  },
  {
    key: 'standards',
    title: 'Standards',
    options: [
      { id: 'f18acdd5-c8de-4aef-93fa-1c8fe0058281', label: 'Custom' },
      { id: '3ed52592-1a8e-4837-8860-4ce30cf794e9', label: 'ADU' },
      { id: 'abd6fe98-e64e-4d4c-a89c-8da4db454842', label: 'Dogtrot' },
      { id: '91f68832-4281-4cd0-ae29-87f524ede2f9', label: 'Small Bar' },
      { id: '902012a3-1db6-4a55-b153-366229e92025', label: 'Medium Bar' },
      { id: 'c2388cd4-93e6-4cc4-bd0e-202020ad162d', label: 'Big Bar' },
      { id: '2b2cce19-5cd4-4df1-9043-e0009ceb838b', label: 'Village' },
      { id: '003594a7-2d2b-49cb-a4ce-9ad0a37b405b', label: 'Small L' },
      { id: 'f91ae3c3-a007-42f9-8841-ba28af9d85f5', label: 'Big L' },
    ],
  },
  {
    key: 'area',
    title: 'Area',
    options: [
      { id: '41c68a93-5849-45ed-be0c-ccbffcf67997', label: '<500 Sqft' },
      { id: 'cb6e6a9d-78ab-4432-b90b-780c838f7087', label: '500 - 1,000 Sqft' },
      { id: 'd268b8f2-e5f4-4c6f-83ec-8af1b22f0f04', label: '1,000-1,500 Sqft' },
      { id: '2b2a4cb2-d286-4064-a278-b8b4db9c919f', label: '1,500-2,000 Sqft' },
      { id: 'bc4c1e10-aee4-42cb-a4cd-1aac04982768', label: '2,000-3,000 Sqft' },
      { id: '5da61c56-3f1c-434d-89a1-8356bd8f90ba', label: '3,000+ Sqft' },
    ],
  },
  {
    key: 'status',
    title: 'Status',
    options: [
      { id: 'Design & Permitting', label: 'Design & Permitting' },
      { id: 'In Construction', label: 'In Construction' },
      { id: 'Completed', label: 'Completed' },
    ],
  },
];

function normalizeText(value) {
  if (typeof value !== 'string') return value;
  if (value.includes('cdn.sanity.io')) return value;
  return value
    .replace(/https?:\/\/(?:www\.)?huts\.com\/portfolio/g, '/portfolio')
    .replace(/\bHUTS\b/g, 'TIE');
}

function sanitizeDeep(node, key = '') {
  if (PROTECTED_KEYS.has(key)) return node;
  if (typeof node === 'string') return normalizeText(node);
  if (Array.isArray(node)) return node.map((item) => sanitizeDeep(item, key));
  if (node && typeof node === 'object') {
    const result = {};
    for (const [childKey, childVal] of Object.entries(node)) {
      if (childKey === 'asset') {
        result[childKey] = childVal;
      } else {
        result[childKey] = sanitizeDeep(childVal, childKey);
      }
    }
    return result;
  }
  return node;
}

function extractTableInfo(pageModules) {
  let sqftFromTable = 0;
  let statusFromTable = '';

  if (!Array.isArray(pageModules)) {
    return { sqftFromTable, statusFromTable };
  }

  for (const mod of pageModules) {
    if (!mod || mod._type !== 'textBlock' || !Array.isArray(mod.blockText)) continue;
    for (const block of mod.blockText) {
      if (!block || block._type !== 'dataTable' || !Array.isArray(block.rows)) continue;
      for (const row of block.rows) {
        if (!row) continue;
        const label = String(row.label || '').trim().toLowerCase();
        const text = String(row.text || '').trim();

        if ((label === 'size' || label === 'sqft') && sqftFromTable === 0) {
          const digitsMatch = text.replace(/,/g, '').match(/\d+/);
          if (digitsMatch) {
            const parsed = Number.parseInt(digitsMatch[0], 10);
            if (Number.isFinite(parsed) && parsed > 0) {
              sqftFromTable = parsed;
            }
          }
        }

        if (label === 'status' && !statusFromTable) {
          statusFromTable = text;
        }
      }
    }
  }

  return { sqftFromTable, statusFromTable };
}

function resolveStatus(statusFromTable) {
  if (!statusFromTable) return 'Design & Permitting';
  if (/completed/i.test(statusFromTable)) return 'Completed';
  if (/in[\s-]*progress/i.test(statusFromTable)) return 'In Construction';
  return 'Design & Permitting';
}

function resolveLocation(location) {
  if (
    location &&
    typeof location.lat === 'number' &&
    typeof location.lng === 'number' &&
    Number.isFinite(location.lat) &&
    Number.isFinite(location.lng)
  ) {
    return { lat: location.lat, lng: location.lng };
  }
  return null;
}

function resolveSlug(rawSlug) {
  const slugCurrent =
    typeof rawSlug === 'string'
      ? rawSlug
      : rawSlug && typeof rawSlug.current === 'string'
        ? rawSlug.current
        : '';
  return slugCurrent.replace(/^\/portfolio\//, '').replace(/^\/+|\/+$/g, '');
}

function main() {
  if (!fs.existsSync(INPUT_PATH)) {
    throw new Error(`Input file not found at ${ROOT_INPUT_PATH} or ${SCRIPTS_INPUT_PATH}`);
  }

  const rawData = JSON.parse(fs.readFileSync(INPUT_PATH, 'utf8'));
  const rawProjects = Array.isArray(rawData.projects) ? rawData.projects : [];

  fs.mkdirSync(path.dirname(INDEX_OUTPUT_PATH), { recursive: true });
  fs.mkdirSync(DETAIL_OUTPUT_DIR, { recursive: true });

  // Clear previously generated detail files to keep directory clean
  for (const entry of fs.readdirSync(DETAIL_OUTPUT_DIR)) {
    if (entry.endsWith('.json')) {
      fs.unlinkSync(path.join(DETAIL_OUTPUT_DIR, entry));
    }
  }

  const indexProjects = [];
  let detailFilesCount = 0;

  for (const project of rawProjects) {
    const slug = resolveSlug(project.slug);
    const title = normalizeText(String(project.title || '')).trim();
    const readableLocation = project.readableLocation
      ? normalizeText(String(project.readableLocation)).trim()
      : '';
    const hidePage = Boolean(project.hidePage);
    const location = resolveLocation(project.location);
    const image = project.image?.asset?.url || '';
    const mobileImage = project.mobileImage?.asset?.url || '';

    const categories = Array.isArray(project.categories)
      ? project.categories
          .filter((c) => c && c._ref && c.resolved && c.resolved.title)
          .map((c) => ({
            id: c._ref,
            title: normalizeText(String(c.resolved.title)).trim(),
          }))
      : [];

    const { sqftFromTable, statusFromTable } = extractTableInfo(project.pageModules);

    let sqft = sqftFromTable;
    if (!sqft) {
      for (const cat of categories) {
        if (AREA_FALLBACK_SQFT[cat.id]) {
          sqft = AREA_FALLBACK_SQFT[cat.id];
          break;
        }
      }
    }

    let bedroomsNum = -1;
    for (const cat of categories) {
      if (Object.prototype.hasOwnProperty.call(BEDROOMS_MAP, cat.id)) {
        bedroomsNum = BEDROOMS_MAP[cat.id];
        break;
      }
    }

    const status = resolveStatus(statusFromTable);

    indexProjects.push({
      id: project._id,
      title,
      slug,
      readableLocation,
      hidePage,
      orderRank: project.orderRank || '',
      location,
      image,
      mobileImage,
      categories,
      sqft,
      bedroomsNum,
      status,
    });

    if (!hidePage) {
      const detailPayload = {
        id: project._id,
        title,
        slug,
        readableLocation,
        image,
        mobileImage,
        categories,
        location,
        ...(project.seo ? { seo: sanitizeDeep(project.seo) } : {}),
        pageModules: sanitizeDeep(project.pageModules || []),
      };

      const detailPath = path.join(DETAIL_OUTPUT_DIR, `${slug}.json`);
      fs.writeFileSync(detailPath, JSON.stringify(detailPayload, null, 2), 'utf8');
      detailFilesCount += 1;
    }
  }

  // Only keep filter options matched by >= 1 project so there are zero dead options
  const filterGroups = FILTER_GROUP_DEFINITIONS.map((group) => {
    const validOptions = group.options.filter((opt) => {
      if (group.key === 'status') {
        return indexProjects.some((p) => p.status === opt.id);
      }
      return indexProjects.some((p) => p.categories.some((c) => c.id === opt.id));
    });

    return {
      key: group.key,
      title: group.title,
      options: validOptions,
    };
  });

  const indexPayload = {
    introText: 'Selected projects that met our clients lot conditions, lifestyle and budget.',
    filterGroups,
    projects: indexProjects,
  };

  fs.writeFileSync(INDEX_OUTPUT_PATH, JSON.stringify(indexPayload, null, 2), 'utf8');

  const visibleCount = indexProjects.filter((p) => !p.hidePage).length;
  console.log(`Source: ${path.relative(ROOT_DIR, INPUT_PATH)}`);
  console.log(`Generated ${path.relative(ROOT_DIR, INDEX_OUTPUT_PATH)}`);
  console.log(`Total projects in index: ${indexProjects.length} (${visibleCount} visible, ${indexProjects.length - visibleCount} map-only)`);
  console.log(`Generated ${detailFilesCount} detail files in ${path.relative(ROOT_DIR, DETAIL_OUTPUT_DIR)}`);
  for (const g of filterGroups) {
    console.log(`  Filter group "${g.title}" (${g.key}): ${g.options.length} active options`);
  }
}

main();
