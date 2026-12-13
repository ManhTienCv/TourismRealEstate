import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import * as vm from 'vm';
import * as ts from 'typescript';
import {
  GisLayerType,
  LandReportKind,
  LandStatus,
  Prisma,
  PrismaClient,
  UserRole,
} from '@prisma/client';
import {
  SEED_FIELD_REPORT,
  SEED_HOUSING_SOLUTIONS as SHARED_SOLUTIONS,
  SEED_STANDARD_PLANS as SHARED_PLANS,
} from '@tie/shared';
import { computeContentSourceHash } from '../src/modules/translation/portable-text-translator.util';
import { buildAllVnPortfolioTranslationRecords } from './data/vn-portfolio-i18n';

const prisma = new PrismaClient();

const SOLUTION_ICONS: Record<string, string> = {
  'starter-home': 'https://cdn.jsdelivr.net/gh/lucide-icons/lucide/icons/home.svg',
  'forever-home': 'https://cdn.jsdelivr.net/gh/lucide-icons/lucide/icons/shield.svg',
  'second-home': 'https://cdn.jsdelivr.net/gh/lucide-icons/lucide/icons/compass.svg',
  'hybrid-home': 'https://cdn.jsdelivr.net/gh/lucide-icons/lucide/icons/briefcase.svg',
  adu: 'https://cdn.jsdelivr.net/gh/lucide-icons/lucide/icons/layers.svg',
  'investment-property': 'https://cdn.jsdelivr.net/gh/lucide-icons/lucide/icons/trending-up.svg',
  'micro-hospitality': 'https://cdn.jsdelivr.net/gh/lucide-icons/lucide/icons/tent.svg',
  'multi-gen-compound': 'https://cdn.jsdelivr.net/gh/lucide-icons/lucide/icons/users.svg',
};

const PLAN_SOLUTION_PIVOTS: Record<string, string[]> = {
  adu: ['adu', 'starter-home', 'micro-hospitality'],
  'small-bar': ['starter-home', 'second-home', 'micro-hospitality'],
  'medium-bar': ['starter-home', 'second-home', 'investment-property'],
  'big-bar': ['forever-home', 'second-home', 'investment-property'],
  dogtrot: ['hybrid-home', 'forever-home', 'second-home', 'multi-gen-compound'],
  'small-l': ['starter-home', 'hybrid-home', 'second-home'],
  'big-l': ['forever-home', 'multi-gen-compound', 'investment-property'],
  village: ['multi-gen-compound', 'micro-hospitality', 'forever-home'],
};

const SOLUTION_CATEGORY_ID_TO_SLUG: Record<string, string> = {
  'bdbe0b53-e452-4350-9c8b-fb4c901321fe': 'adu',
  '7e80fb78-0d01-44a3-a6ef-dd1d476c3174': 'starter-home',
  '07a4e30f-7e47-4c1c-8c19-f1e0b08c53d3': 'forever-home',
  '91e6a2be-56da-4d78-b1a3-8dfc42db4ec3': 'second-home',
  'ee11aca6-a411-4456-9d23-4f04c9893408': 'hybrid-home',
  'da65750e-5902-4353-af41-1b4660511a76': 'investment-property',
  '24fae7fa-6717-4943-83b1-f76259b7fd14': 'micro-hospitality',
  'b5cd187e-149d-4cc4-aa42-5d3bc195e7d5': 'multi-gen-compound',
};

const SOLUTION_LABEL_TO_SLUG: Record<string, string> = {
  'starter home': 'starter-home',
  'forever home': 'forever-home',
  'second home': 'second-home',
  'hybrid home': 'hybrid-home',
  'investment property': 'investment-property',
  'micro hospitality': 'micro-hospitality',
  'micro-hospitality': 'micro-hospitality',
  'multi-generational compound': 'multi-gen-compound',
  'multi-gen compound': 'multi-gen-compound',
};

const STANDARD_CATEGORY_ID_TO_SLUG: Record<string, string> = {
  '3ed52592-1a8e-4837-8860-4ce30cf794e9': 'adu',
  'abd6fe98-e64e-4d4c-a89c-8da4db454842': 'dogtrot',
  '91f68832-4281-4cd0-ae29-87f524ede2f9': 'small-bar',
  '902012a3-1db6-4a55-b153-366229e92025': 'medium-bar',
  'c2388cd4-93e6-4cc4-bd0e-202020ad162d': 'big-bar',
  '2b2cce19-5cd4-4df1-9043-e0009ceb838b': 'village',
  '003594a7-2d2b-49cb-a4ce-9ad0a37b405b': 'small-l',
  'f91ae3c3-a007-42f9-8841-ba28af9d85f5': 'big-l',
};

const STANDARD_LABEL_TO_SLUG: Record<string, string> = {
  dogtrot: 'dogtrot',
  'small bar': 'small-bar',
  'medium bar': 'medium-bar',
  'big bar': 'big-bar',
  village: 'village',
  'small l': 'small-l',
  'big l': 'big-l',
};

const FALLBACK_DEV_COORDS: Record<string, { lat: number; lng: number }> = {
  'apple-tree-close': { lat: 42.2998, lng: -74.554 },
  'inn-at-long-trail': { lat: 43.6631, lng: -72.8423 },
  'lake-breeze-resort': { lat: 46.8794, lng: -91.9301 },
  'pullman-michigan': { lat: 42.4956, lng: -86.0861 },
  'roxbury-new-york': { lat: 42.3084, lng: -74.5612 },
  'weaver-hollow': { lat: 42.1904, lng: -74.7865 },
};

function resolveWebPath(...segments: string[]): string {
  return path.resolve(__dirname, '../../../apps/web', ...segments);
}

function readJsonSafe<T>(filePath: string): T | null {
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

function parseBedroomsFromCategories(
  bedroomsNum: number | undefined,
  categories: Array<{ id?: string; title?: string }>
): number | null {
  if (typeof bedroomsNum === 'number' && !Number.isNaN(bedroomsNum)) {
    return bedroomsNum;
  }
  for (const cat of categories) {
    const label = (cat.title || '').trim().toLowerCase();
    if (label === 'studio') return 0;
    const match = label.match(/^(\d+(?:\.\d+)?)\+?\s*bed/);
    if (match) return Number(match[1]);
  }
  return null;
}

function parseBathroomsFromCategories(
  categories: Array<{ id?: string; title?: string }>
): number | null {
  for (const cat of categories) {
    const label = (cat.title || '').trim().toLowerCase();
    const match = label.match(/^(\d+(?:\.\d+)?)\+?\s*bath/);
    if (match) return Number(match[1]);
  }
  return null;
}

function extractGalleryFromModules(pageModules: unknown): Array<{ url: string; caption?: string }> {
  if (!Array.isArray(pageModules)) return [];
  const urls: Array<{ url: string; caption?: string }> = [];
  const visit = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    const obj = node as Record<string, unknown>;
    if (typeof obj.image === 'string' && obj.image.startsWith('http')) {
      urls.push({
        url: obj.image,
        caption: typeof obj.caption === 'string' ? obj.caption : undefined,
      });
    }
    if (typeof obj.url === 'string' && obj.url.includes('cdn.sanity.io/images')) {
      urls.push({
        url: obj.url,
        caption: typeof obj.alt === 'string' ? obj.alt : undefined,
      });
    }
    for (const val of Object.values(obj)) {
      if (val && typeof val === 'object') visit(val);
    }
  };
  visit(pageModules);
  const dedup = new Map<string, { url: string; caption?: string }>();
  for (const item of urls) {
    if (!dedup.has(item.url)) dedup.set(item.url, item);
  }
  return Array.from(dedup.values()).slice(0, 24);
}

interface RawLandReportArticle {
  id: string;
  kind: 'Land Report' | 'Town Guides';
  categoryLabel: string;
  townGuideNumber?: string;
  areaName?: string;
  region?: string;
  dateLabel: string;
  monthGroup: string;
  sortOrderLatest: number;
  topScore: number;
  readTime: string;
  title: string;
  subtitle: string;
  coverImage: string;
  keyTakeaways: string[];
  sections: Array<{ heading: string; paragraphs: string[] }>;
}

interface RawLandReportNote {
  id: string;
  author: string;
  date: string;
  body: string;
  attachedArticleId: string;
}

function loadLandReportDataset(): {
  articles: RawLandReportArticle[];
  notes: RawLandReportNote[];
} {
  const tsPath = resolveWebPath('src/data/landReportData.ts');
  const sourceText = fs.readFileSync(tsPath, 'utf8');
  const transpiled = ts.transpileModule(sourceText, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const sandbox: { exports: Record<string, unknown> } = { exports: {} };
  vm.runInNewContext(transpiled.outputText, sandbox);

  const articles = (sandbox.exports.LAND_REPORT_ARTICLES || []) as RawLandReportArticle[];
  const baseNotes = [
    ...((sandbox.exports.LAND_REPORT_NOTES || []) as RawLandReportNote[]),
  ];

  if (!baseNotes.some((n) => n.id === 'note-2026-09-solar')) {
    baseNotes.push({
      id: 'note-2026-09-solar',
      author: 'TIE Land Research',
      date: 'SEP 29, 2026',
      body: 'Orienting linear bar modules within 15 degrees of true south along open upland clearings cuts winter heating demand by up to 24% while preserving summer canopy shade on west elevations.',
      attachedArticleId: 'lr-2026-06-solar-siting',
    });
  }

  return { articles, notes: baseNotes };
}

function hashPasswordScrypt(plainPassword: string, fixedSaltHex: string): string {
  const derived = crypto.scryptSync(plainPassword, fixedSaltHex, 64).toString('hex');
  return `scrypt$${fixedSaltHex}$${derived}`;
}

export async function runSeed() {
  console.log('🌱 Bắt đầu nạp dữ liệu Idempotent (Upsert 4 Pha + PostGIS)...');

  // =========================================================================
  // PHA A: Danh mục gốc từ @tie/shared (8 Solutions, 8 Standards, 25 Pivots, 1 FieldReport)
  // =========================================================================
  const solutionIdBySlug = new Map<string, string>();
  for (const sol of SHARED_SOLUTIONS) {
    const record = await prisma.housingSolution.upsert({
      where: { slug: sol.slug },
      update: {
        name: sol.title,
        tagline: sol.subtitle,
        description: sol.description,
        svgIconUrl: SOLUTION_ICONS[sol.slug] || SOLUTION_ICONS['starter-home'],
        buyerPersona: sol.buyerPersona,
        heroImageUrl: sol.heroImageUrl,
        accentColor: sol.accentColor || '#2C4A3E',
        metadataJson: {
          recommendedBudget: sol.recommendedBudget,
          keyBenefits: sol.keyBenefits,
          idealPlans: sol.idealPlans,
        },
      },
      create: {
        name: sol.title,
        slug: sol.slug,
        tagline: sol.subtitle,
        description: sol.description,
        svgIconUrl: SOLUTION_ICONS[sol.slug] || SOLUTION_ICONS['starter-home'],
        buyerPersona: sol.buyerPersona,
        heroImageUrl: sol.heroImageUrl,
        accentColor: sol.accentColor || '#2C4A3E',
        metadataJson: {
          recommendedBudget: sol.recommendedBudget,
          keyBenefits: sol.keyBenefits,
          idealPlans: sol.idealPlans,
        },
      },
    });
    solutionIdBySlug.set(sol.slug, record.id);
  }

  const planIdBySlug = new Map<string, string>();
  for (const plan of SHARED_PLANS) {
    const baseCostPerSqft = Number((plan.baseHardCost / plan.sqft).toFixed(2));
    const specsPayload = {
      footprint: plan.footprint,
      ceilingHeightFt: plan.ceilingHeightFt,
      moduleCount: plan.moduleCount,
      interiorImages: plan.interiorImages,
      features: plan.features,
      idealSolutions: plan.idealSolutions,
      architecturalNotes: plan.architecturalNotes,
    };

    const record = await prisma.standardPlan.upsert({
      where: { slug: plan.slug },
      update: {
        name: plan.name,
        code: plan.code,
        tagline: plan.tagline,
        description: plan.description,
        bedrooms: plan.bedrooms,
        bathrooms: plan.bathrooms,
        sqftArea: plan.sqft,
        moduleCount: plan.moduleCount,
        baseCostPerSqft,
        baseHardCost: plan.baseHardCost,
        baseTimelineWeeks: plan.baseTimelineWeeks,
        exteriorImageUrl: plan.exteriorImageUrl,
        axon3dImageUrl: plan.axon3dImageUrl,
        floorplan2dUrl: plan.floorPlanUrl,
        specsJson: specsPayload,
      },
      create: {
        name: plan.name,
        slug: plan.slug,
        code: plan.code,
        tagline: plan.tagline,
        description: plan.description,
        bedrooms: plan.bedrooms,
        bathrooms: plan.bathrooms,
        sqftArea: plan.sqft,
        moduleCount: plan.moduleCount,
        baseCostPerSqft,
        baseHardCost: plan.baseHardCost,
        baseTimelineWeeks: plan.baseTimelineWeeks,
        exteriorImageUrl: plan.exteriorImageUrl,
        axon3dImageUrl: plan.axon3dImageUrl,
        floorplan2dUrl: plan.floorPlanUrl,
        specsJson: specsPayload,
      },
    });
    planIdBySlug.set(plan.slug, record.id);
  }

  let pivotCount = 0;
  for (const [planSlug, solSlugs] of Object.entries(PLAN_SOLUTION_PIVOTS)) {
    const standardPlanId = planIdBySlug.get(planSlug);
    if (!standardPlanId) continue;
    for (const solSlug of solSlugs) {
      const housingSolutionId = solutionIdBySlug.get(solSlug);
      if (!housingSolutionId) continue;
      await prisma.solutionStandardPlan.upsert({
        where: {
          housingSolutionId_standardPlanId: {
            housingSolutionId,
            standardPlanId,
          },
        },
        update: {},
        create: {
          housingSolutionId,
          standardPlanId,
        },
      });
      pivotCount++;
    }
  }

  await prisma.fieldReport.upsert({
    where: { projectCode: SEED_FIELD_REPORT.reportCode },
    update: {
      clientEmail: 'harrison.thorne@example.com',
      currentStage: SEED_FIELD_REPORT.currentStageIndex + 1,
      stageHistory: SEED_FIELD_REPORT.stages as unknown as object,
      reportPayload: SEED_FIELD_REPORT as unknown as object,
      estimatedBudget: 620000.0,
      actualSpent: 418500.0,
      variancePercentage: -1.8,
    },
    create: {
      projectCode: SEED_FIELD_REPORT.reportCode,
      clientEmail: 'harrison.thorne@example.com',
      currentStage: SEED_FIELD_REPORT.currentStageIndex + 1,
      stageHistory: SEED_FIELD_REPORT.stages as unknown as object,
      reportPayload: SEED_FIELD_REPORT as unknown as object,
      estimatedBudget: 620000.0,
      actualSpent: 418500.0,
      variancePercentage: -1.8,
    },
  });

  const dogtrotId = planIdBySlug.get('dogtrot')!;
  const secondHomeId = solutionIdBySlug.get('second-home')!;
  await prisma.projectEstimate.upsert({
    where: { referenceCode: 'TIE-EST-2026-0001' },
    update: {
      clientName: 'Elena Vance',
      clientEmail: 'elena.vance@example.com',
      housingSolutionId: secondHomeId,
      standardPlanId: dogtrotId,
      landStatus: LandStatus.owned,
      customConfig: {
        terrain: 'sloped',
        finish_tier: 'signature',
        cladding: 'pine',
        addons: ['deck_400sqft', 'detached_cedar_sauna'],
      },
      costBreakdown: {
        hard_cost: 679925,
        site_cost: 34000,
        soft_cost: 84691,
        contingency: 39931,
        total_cost: 838547,
        price_per_sqft: 453,
        estimated_timeline_weeks: 24,
      },
    },
    create: {
      referenceCode: 'TIE-EST-2026-0001',
      clientName: 'Elena Vance',
      clientEmail: 'elena.vance@example.com',
      housingSolutionId: secondHomeId,
      standardPlanId: dogtrotId,
      landStatus: LandStatus.owned,
      customConfig: {
        terrain: 'sloped',
        finish_tier: 'signature',
        cladding: 'pine',
        addons: ['deck_400sqft', 'detached_cedar_sauna'],
      },
      costBreakdown: {
        hard_cost: 679925,
        site_cost: 34000,
        soft_cost: 84691,
        contingency: 39931,
        total_cost: 838547,
        price_per_sqft: 453,
        estimated_timeline_weeks: 24,
      },
    },
  });

  console.log(
    `✓ Pha A hoàn tất: ${solutionIdBySlug.size} Solutions, ${planIdBySlug.size} Standards, ${pivotCount} Pivots, 1 FieldReport`
  );

  // =========================================================================
  // PHA B: Nạp dữ liệu thật từ kho JSON của @tie/web
  // =========================================================================
  interface RawPortfolioIndexItem {
    id: string;
    title: string;
    slug: string;
    country?: string;
    regionCode?: string;
    isFeatured?: boolean;
    sortOrder?: number;
    readableLocation?: string;
    hidePage?: boolean;
    orderRank?: string;
    location?: { lat?: number; lng?: number } | null;
    image?: string;
    mobileImage?: string;
    categories?: Array<{ id?: string; title?: string }>;
    sqft?: number;
    bedroomsNum?: number;
    status?: string;
  }

  const portfolioIndex = readJsonSafe<{ projects: RawPortfolioIndexItem[] }>(
    resolveWebPath('src/data/portfolioIndex.json')
  );
  if (!portfolioIndex?.projects?.length) {
    throw new Error('Không đọc được apps/web/src/data/portfolioIndex.json');
  }

  const usPortfolioItems = portfolioIndex.projects.filter(
    (item) => !item.slug.startsWith('vn-') && (item.country || 'US').toUpperCase() !== 'VN'
  );

  for (let usIdx = 0; usIdx < usPortfolioItems.length; usIdx += 1) {
    const item = usPortfolioItems[usIdx];
    const detail = readJsonSafe<Record<string, unknown>>(
      resolveWebPath('public/data/portfolio', `${item.slug}.json`)
    );
    const categories = item.categories || (detail?.categories as Array<{ id?: string; title?: string }>) || [];

    let standardPlanId: string | null = null;
    let housingSolutionId: string | null = null;
    for (const cat of categories) {
      const cid = cat.id || '';
      const labelLower = (cat.title || '').trim().toLowerCase();
      if (!standardPlanId && STANDARD_CATEGORY_ID_TO_SLUG[cid]) {
        standardPlanId = planIdBySlug.get(STANDARD_CATEGORY_ID_TO_SLUG[cid]) || null;
      } else if (!standardPlanId && STANDARD_LABEL_TO_SLUG[labelLower]) {
        standardPlanId = planIdBySlug.get(STANDARD_LABEL_TO_SLUG[labelLower]) || null;
      }
      if (!housingSolutionId && SOLUTION_CATEGORY_ID_TO_SLUG[cid]) {
        housingSolutionId = solutionIdBySlug.get(SOLUTION_CATEGORY_ID_TO_SLUG[cid]) || null;
      } else if (!housingSolutionId && SOLUTION_LABEL_TO_SLUG[labelLower]) {
        housingSolutionId = solutionIdBySlug.get(SOLUTION_LABEL_TO_SLUG[labelLower]) || null;
      }
    }

    const lat =
      typeof item.location?.lat === 'number'
        ? item.location.lat
        : typeof (detail?.location as { lat?: number } | undefined)?.lat === 'number'
        ? (detail!.location as { lat: number }).lat
        : null;
    const lng =
      typeof item.location?.lng === 'number'
        ? item.location.lng
        : typeof (detail?.location as { lng?: number } | undefined)?.lng === 'number'
        ? (detail!.location as { lng: number }).lng
        : null;

    const pageModules = detail?.pageModules ?? null;
    const gallery = extractGalleryFromModules(pageModules);
    const bedrooms = parseBedroomsFromCategories(item.bedroomsNum, categories);
    const bathrooms = parseBathroomsFromCategories(categories);
    const readableLocation =
      item.readableLocation ||
      (typeof detail?.readableLocation === 'string' ? detail.readableLocation : 'Rural US');
    const heroImageUrl =
      item.image ||
      (typeof detail?.image === 'string' ? detail.image : '');
    const mobileImageUrl =
      item.mobileImage ||
      (typeof detail?.mobileImage === 'string' ? detail.mobileImage : null);

    const payload: Prisma.PortfolioProjectUncheckedUpdateInput = {
      title: item.title,
      location: readableLocation,
      country: 'US',
      regionCode: 'US-OTHER',
      isFeatured: false,
      sortOrder: 100 + usIdx,
      status: item.status || null,
      actualSqft: typeof item.sqft === 'number' ? item.sqft : 0,
      bedrooms,
      bathrooms,
      standardPlanId,
      housingSolutionId,
      clientName: 'TIE Client',
      clientQuote: '',
      heroImageUrl,
      mobileImageUrl,
      hidePage: Boolean(item.hidePage),
      orderRank: item.orderRank || null,
      galleryUrls: gallery as unknown as Prisma.InputJsonValue,
      categoriesJson: categories as unknown as Prisma.InputJsonValue,
      pageModulesJson: pageModules
        ? (pageModules as Prisma.InputJsonValue)
        : Prisma.DbNull,
      metadataJson: {
        sourceId: item.id,
        seo: (detail?.seo ?? null) as Prisma.InputJsonValue,
      } as Prisma.InputJsonValue,
      latitude: lat,
      longitude: lng,
    };

    const createPayload: Prisma.PortfolioProjectUncheckedCreateInput = {
      slug: item.slug,
      title: item.title,
      location: readableLocation,
      country: 'US',
      regionCode: 'US-OTHER',
      isFeatured: false,
      sortOrder: 100 + usIdx,
      status: item.status || null,
      actualSqft: typeof item.sqft === 'number' ? item.sqft : 0,
      bedrooms,
      bathrooms,
      standardPlanId,
      housingSolutionId,
      clientName: 'TIE Client',
      clientQuote: '',
      heroImageUrl,
      mobileImageUrl,
      hidePage: Boolean(item.hidePage),
      orderRank: item.orderRank || null,
      galleryUrls: gallery as unknown as Prisma.InputJsonValue,
      categoriesJson: categories as unknown as Prisma.InputJsonValue,
      pageModulesJson: pageModules
        ? (pageModules as Prisma.InputJsonValue)
        : Prisma.DbNull,
      metadataJson: {
        sourceId: item.id,
        seo: (detail?.seo ?? null) as Prisma.InputJsonValue,
      } as Prisma.InputJsonValue,
      latitude: lat,
      longitude: lng,
    };

    await prisma.portfolioProject.upsert({
      where: { slug: item.slug },
      update: payload,
      create: createPayload,
    });
  }

  // 1B. 13 Công trình Nghỉ dưỡng / Nhà ở Thật tại Việt Nam (Trích nguồn ArchDaily minh bạch, ảnh cục bộ /vn-portfolio/)
  interface SeedVnPortfolioProject {
    slug: string;
    title: string;
    location: string;
    regionCode: string;
    isFeatured: boolean;
    sortOrder: number;
    standardSlug: string;
    standardLabel: string;
    standardCatId: string;
    solutionSlug: string;
    solutionLabel: string;
    solutionCatId: string;
    bedrooms: number;
    bedroomsCatId: string;
    bedroomsLabel: string;
    bathrooms: number;
    bathroomsCatId: string;
    bathroomsLabel: string;
    areaM2: number;
    areaDisplay: string;
    areaCatId: string;
    areaCatLabel: string;
    completedYear: number;
    architect: string;
    photographer: string;
    sourceUrl: string;
    latitude: number;
    longitude: number;
    hasGallery2?: boolean;
    overviewParagraphs: [string, string];
    terrainContext: string;
  }

  const VN_REAL_PORTFOLIO_PROJECTS: SeedVnPortfolioProject[] = [
    {
      slug: 'vn-quin-pavilion-ba-vi',
      title: 'Quin Pavilion',
      location: 'Ba Vì, Hà Nội',
      regionCode: 'VN-BAVI',
      isFeatured: true,
      sortOrder: 1,
      standardSlug: 'dogtrot',
      standardLabel: 'Dogtrot',
      standardCatId: 'abd6fe98-e64e-4d4c-a89c-8da4db454842',
      solutionSlug: 'micro-hospitality',
      solutionLabel: 'Micro Hospitality',
      solutionCatId: '24fae7fa-6717-4943-83b1-f76259b7fd14',
      bedrooms: 2,
      bedroomsCatId: 'd2575890-203d-4d49-8b7a-b25ff076c212',
      bedroomsLabel: '2 Bed',
      bathrooms: 2,
      bathroomsCatId: 'aaf5ba09-27aa-4205-8df9-4228441d176b',
      bathroomsLabel: '2 Bath',
      areaM2: 300,
      areaDisplay: '300 m²',
      areaCatId: '5da61c56-3f1c-434d-89a1-8356bd8f90ba',
      areaCatLabel: '3,000+ Sqft',
      completedYear: 2023,
      architect: 'Idee architects',
      photographer: 'Triệu Chiến',
      sourceUrl: 'https://www.archdaily.com/1016762/quin-pavilion-idee-architects',
      latitude: 21.0842,
      longitude: 105.3745,
      hasGallery2: true,
      terrainContext: 'Rừng cây xen sườn đồi hướng dãy núi Ba Vì (VN-BAVI)',
      overviewParagraphs: [
        'Quin Pavilion (Idee architects, 2023) là tổ hợp pavilion nghỉ dưỡng sinh thái rộng 300 m² nằm ẩn mình giữa khoảng rừng nhỏ hướng thẳng ra dãy núi Ba Vì, Hà Nội. Công trình tổ chức mái hiên vươn rộng và khoảng thông gió tự nhiên xuyên tâm tương đồng cấu trúc Dogtrot.',
        'Sử dụng hệ kết cấu thép nhẹ kết hợp gỗ tự nhiên và vách kính lớn, dự án bảo tồn tối đa tán cây bản địa trên địa hình đồi thoai thoải — là hình mẫu tham chiếu tiêu biểu cho bài toán đánh giá thửa đất nghỉ dưỡng cụm Ba Vì trên nền tảng TIE.',
      ],
    },
    {
      slug: 'vn-up-house-soc-son',
      title: 'Up House',
      location: 'Sóc Sơn, Hà Nội',
      regionCode: 'VN-SOCSON',
      isFeatured: true,
      sortOrder: 2,
      standardSlug: 'big-l',
      standardLabel: 'Big L',
      standardCatId: 'f91ae3c3-a007-42f9-8841-ba28af9d85f5',
      solutionSlug: 'hybrid-home',
      solutionLabel: 'Hybrid Home',
      solutionCatId: 'ee11aca6-a411-4456-9d23-4f04c9893408',
      bedrooms: 4,
      bedroomsCatId: '3381386d-05ed-4ea0-98a6-c25c49da4af2',
      bedroomsLabel: '4 Bed',
      bathrooms: 3,
      bathroomsCatId: '4116dfb0-6ada-44fb-904c-10761dba7c43',
      bathroomsLabel: '3 Bath',
      areaM2: 343,
      areaDisplay: '343 m²',
      areaCatId: '5da61c56-3f1c-434d-89a1-8356bd8f90ba',
      areaCatLabel: '3,000+ Sqft',
      completedYear: 2022,
      architect: 'MAS Architects',
      photographer: 'Hoàng Lê Photography',
      sourceUrl: 'https://www.archdaily.com/1020630/up-house-mas-architecture',
      latitude: 21.2886,
      longitude: 105.8142,
      hasGallery2: true,
      terrainContext: 'Vùng đồi nông nghiệp và rừng thông ven đô Sóc Sơn (VN-SOCSON)',
      overviewParagraphs: [
        'Up House (MAS Architects, 2022) tọa lạc tại huyện Sóc Sơn, ngoại thành Hà Nội, với diện tích sàn 343 m² trên quỹ đất vùng ven đang chuyển dịch mạnh sang mô hình nghỉ dưỡng cuối tuần và ở kết hợp làm việc từ xa (Hybrid Home).',
        'Hình khối chữ L mở rộng đón gió Đông Nam và che nắng Tây Bắc, tích hợp sân hiên đa tầng giúp giảm tải nhiệt mùa hè đồng bằng Bắc Bộ. Đây là tham chiếu trực tiếp cho cụm dữ liệu GIS Sóc Sơn và cấu hình Big L của TIE.',
      ],
    },
    {
      slug: 'vn-bao-loc-house-lam-dong',
      title: 'Bao Loc House',
      location: 'Bảo Lộc, Lâm Đồng',
      regionCode: 'VN-BAOLOC',
      isFeatured: true,
      sortOrder: 3,
      standardSlug: 'adu',
      standardLabel: 'ADU',
      standardCatId: '3ed52592-1a8e-4837-8860-4ce30cf794e9',
      solutionSlug: 'starter-home',
      solutionLabel: 'Starter Home',
      solutionCatId: '7e80fb78-0d01-44a3-a6ef-dd1d476c3174',
      bedrooms: 2,
      bedroomsCatId: 'd2575890-203d-4d49-8b7a-b25ff076c212',
      bedroomsLabel: '2 Bed',
      bathrooms: 1,
      bathroomsCatId: '9ad9de0f-6963-4fb8-929e-5a4aabec97d0',
      bathroomsLabel: '1 Bath',
      areaM2: 96,
      areaDisplay: '96 m²',
      areaCatId: 'd268b8f2-e5f4-4c6f-83ec-8af1b22f0f04',
      areaCatLabel: '1,000-1,500 Sqft',
      completedYear: 2024,
      architect: 'Tad.atelier',
      photographer: 'Tad.atelier / ArchDaily',
      sourceUrl: 'https://www.archdaily.com/1037673/bao-loc-house-tatelier',
      latitude: 11.5562,
      longitude: 107.8086,
      hasGallery2: true,
      terrainContext: 'Cao nguyên đất đỏ bazan và đồi chè ngoại ô Bảo Lộc (VN-BAOLOC)',
      overviewParagraphs: [
        'Bao Loc House (Tad.atelier, 2024) là ngôi nhà nghỉ dưỡng quy mô gọn gàng 96 m² nằm giữa cảnh quan nông nghiệp cao nguyên vùng ven thành phố Bảo Lộc, tỉnh Lâm Đồng — nơi có khí hậu mát mẻ quanh năm và mật độ mưa cao.',
        'Thiết kế mái dốc thoát nước nhanh, mặt bằng tối giản hạn chế đào đắp trên nền đất đỏ bazan và kết nối mượt mà với vườn cây bản địa, minh họa rõ nhóm nhà khởi đầu / cabin nhỏ gọn ứng dụng trên các lô đất cụm Bảo Lộc.',
      ],
    },
    {
      slug: 'vn-mian-farm-cottage-ba-vi',
      title: 'Mian Farm Cottage',
      location: 'Sơn Tây – Ba Vì, Hà Nội',
      regionCode: 'VN-BAVI',
      isFeatured: true,
      sortOrder: 4,
      standardSlug: 'medium-bar',
      standardLabel: 'Medium Bar',
      standardCatId: '902012a3-1db6-4a55-b153-366229e92025',
      solutionSlug: 'second-home',
      solutionLabel: 'Second Home',
      solutionCatId: '91e6a2be-56da-4d78-b1a3-8dfc42db4ec3',
      bedrooms: 2,
      bedroomsCatId: 'd2575890-203d-4d49-8b7a-b25ff076c212',
      bedroomsLabel: '2 Bed',
      bathrooms: 2,
      bathroomsCatId: 'aaf5ba09-27aa-4205-8df9-4228441d176b',
      bathroomsLabel: '2 Bath',
      areaM2: 140,
      areaDisplay: '140 m²',
      areaCatId: '2b2a4cb2-d286-4064-a278-b8b4db9c919f',
      areaCatLabel: '1,500-2,000 Sqft',
      completedYear: 2016,
      architect: 'Idee architects',
      photographer: 'Triệu Chiến',
      sourceUrl: 'https://www.archdaily.com/804680/mian-farm-cottage-idee-architects',
      latitude: 21.1325,
      longitude: 105.4892,
      terrainContext: 'Vườn bưởi nông trại hướng dãy núi Ba Vì (VN-BAVI)',
      overviewParagraphs: [
        'Mian Farm Cottage (Idee architects, 2016) rộng 140 m² nằm giữa vườn bưởi lâu năm tại thị xã Sơn Tây, mở trọn tầm nhìn hướng về dãy núi Ba Vì. Công trình được xây dựng làm nhà nghỉ cuối tuần cho gia đình theo mô hình farmstay sinh thái.',
        'Bố cục khối thanh ngang (Medium Bar) cùng hiên dài che mưa nắng và vật liệu gạch mộc – gỗ bản địa mang lại hiệu suất cách nhiệt tự nhiên cao và chi phí bảo trì tối ưu trong điều kiện nhiệt đới ẩm.',
      ],
    },
    {
      slug: 'vn-folded-roof-house-ba-vi',
      title: 'Folded Roof House',
      location: 'Yên Bài, Ba Vì, Hà Nội',
      regionCode: 'VN-BAVI',
      isFeatured: false,
      sortOrder: 5,
      standardSlug: 'small-bar',
      standardLabel: 'Small Bar',
      standardCatId: '91f68832-4281-4cd0-ae29-87f524ede2f9',
      solutionSlug: 'second-home',
      solutionLabel: 'Second Home',
      solutionCatId: '91e6a2be-56da-4d78-b1a3-8dfc42db4ec3',
      bedrooms: 2,
      bedroomsCatId: 'd2575890-203d-4d49-8b7a-b25ff076c212',
      bedroomsLabel: '2 Bed',
      bathrooms: 2,
      bathroomsCatId: 'aaf5ba09-27aa-4205-8df9-4228441d176b',
      bathroomsLabel: '2 Bath',
      areaM2: 120,
      areaDisplay: '120 m²',
      areaCatId: 'd268b8f2-e5f4-4c6f-83ec-8af1b22f0f04',
      areaCatLabel: '1,000-1,500 Sqft',
      completedYear: 2015,
      architect: 'TOOB STUDIO',
      photographer: 'Lê Anh Đức',
      sourceUrl: 'https://www.archdaily.com/782558/foldel-roof-house-toob-studio',
      latitude: 21.0558,
      longitude: 105.448,
      terrainContext: 'Vùng đồi bán sơn địa xã Yên Bài, Ba Vì (VN-BAVI)',
      overviewParagraphs: [
        'Folded Roof House (TOOB STUDIO, 2015) có diện tích xây dựng 120 m² tại xã Yên Bài, huyện Ba Vì — cửa ngõ du lịch nghỉ dưỡng phía Tây Hà Nội. Thiết kế mái gấp đa hướng giải quyết trực tiếp biên độ nhiệt mùa hè khắc nghiệt trên 38°C của miền Bắc.',
        'Cấu trúc tuyến tính gọn gàng tương đồng mẫu Small Bar giúp công trình bám sát đường đồng mức sườn đồi, giữ trọn khoảng xanh tự nhiên và giảm thiểu khối lượng san nền.',
      ],
    },
    {
      slug: 'vn-hillside-house-hoa-binh',
      title: 'Hillside House',
      location: 'Kỳ Sơn – Lương Sơn, Hòa Bình',
      regionCode: 'VN-LUONGSON',
      isFeatured: true,
      sortOrder: 6,
      standardSlug: 'small-l',
      standardLabel: 'Small L',
      standardCatId: '003594a7-2d2b-49cb-a4ce-9ad0a37b405b',
      solutionSlug: 'second-home',
      solutionLabel: 'Second Home',
      solutionCatId: '91e6a2be-56da-4d78-b1a3-8dfc42db4ec3',
      bedrooms: 2,
      bedroomsCatId: 'd2575890-203d-4d49-8b7a-b25ff076c212',
      bedroomsLabel: '2 Bed',
      bathrooms: 2,
      bathroomsCatId: 'aaf5ba09-27aa-4205-8df9-4228441d176b',
      bathroomsLabel: '2 Bath',
      areaM2: 120,
      areaDisplay: '120 m² (khuôn viên 1.000 m²)',
      areaCatId: 'd268b8f2-e5f4-4c6f-83ec-8af1b22f0f04',
      areaCatLabel: '1,000-1,500 Sqft',
      completedYear: 2014,
      architect: 'TOOB STUDIO',
      photographer: 'Lê Anh Đức – Vũ Ngọc Hà',
      sourceUrl: 'https://www.archdaily.com/599848/hillside-house-toob-studio',
      latitude: 20.8965,
      longitude: 105.4328,
      terrainContext: 'Sườn đồi ven suối Bùi, trục Quốc lộ 6 Hòa Bình (VN-LUONGSON)',
      overviewParagraphs: [
        'Hillside House (TOOB STUDIO, 2014) là ngôi nhà nghỉ dưỡng 120 m² nằm trên khu đất sườn đồi rộng 1.000 m² cạnh suối Bùi, khu vực Kỳ Sơn – Lương Sơn, Hòa Bình (cách trung tâm Hà Nội khoảng 55 km theo trục Quốc lộ 6).',
        'Mặt bằng chữ L bám theo độ dốc tự nhiên, tận dụng nền móng nâng cục bộ và tường đá chẻ địa phương — ví dụ điển hình cho bài toán đề xuất móng Pier & Beam / Crawl Space trên địa hình trung du Hòa Bình.',
      ],
    },
    {
      slug: 'vn-komorebi-homestay-da-lat',
      title: 'Komorebi Homestay',
      location: 'Đà Lạt, Lâm Đồng',
      regionCode: 'VN-DALAT',
      isFeatured: true,
      sortOrder: 7,
      standardSlug: 'medium-bar',
      standardLabel: 'Medium Bar',
      standardCatId: '902012a3-1db6-4a55-b153-366229e92025',
      solutionSlug: 'micro-hospitality',
      solutionLabel: 'Micro Hospitality',
      solutionCatId: '24fae7fa-6717-4943-83b1-f76259b7fd14',
      bedrooms: 4,
      bedroomsCatId: '3381386d-05ed-4ea0-98a6-c25c49da4af2',
      bedroomsLabel: '4 Bed',
      bathrooms: 4,
      bathroomsCatId: '6560ded0-8a5b-432d-a16c-09ab93a6efed',
      bathroomsLabel: '4 Bath',
      areaM2: 150,
      areaDisplay: '150 m²',
      areaCatId: '2b2a4cb2-d286-4064-a278-b8b4db9c919f',
      areaCatLabel: '1,500-2,000 Sqft',
      completedYear: 2019,
      architect: 'AD9 Architects',
      photographer: 'Quang Trần',
      sourceUrl: 'https://www.archdaily.com/936588/komorebi-homestay-ad9-architects',
      latitude: 11.9384,
      longitude: 108.4548,
      terrainContext: 'Sườn đồi thông và khí hậu ôn đới cao nguyên Đà Lạt (VN-DALAT)',
      overviewParagraphs: [
        'Komorebi Homestay (AD9 Architects, 2019) rộng 150 m² tại Đà Lạt lấy cảm hứng từ ánh nắng xuyên qua tán lá rừng thông. Dự án khai thác hiệu quả mô hình lưu trú quy mô nhỏ (Micro-Hospitality) với kết cấu khung thép – gỗ ấm áp.',
        'Tỷ lệ khối nhà thanh mảnh giúp công trình thích nghi tốt với lô đất hẹp có độ dốc đặc trưng của Đà Lạt, đồng thời tối ưu tỷ suất khai thác phòng lưu trú quanh năm.',
      ],
    },
    {
      slug: 'vn-the-note-dalat-homestay',
      title: 'The Note Dalat Homestay',
      location: 'Đà Lạt, Lâm Đồng',
      regionCode: 'VN-DALAT',
      isFeatured: false,
      sortOrder: 8,
      standardSlug: 'small-bar',
      standardLabel: 'Small Bar',
      standardCatId: '91f68832-4281-4cd0-ae29-87f524ede2f9',
      solutionSlug: 'micro-hospitality',
      solutionLabel: 'Micro Hospitality',
      solutionCatId: '24fae7fa-6717-4943-83b1-f76259b7fd14',
      bedrooms: 3,
      bedroomsCatId: '4de89742-b9ca-4bba-ace3-a8583edb8125',
      bedroomsLabel: '3 Bed',
      bathrooms: 3,
      bathroomsCatId: '4116dfb0-6ada-44fb-904c-10761dba7c43',
      bathroomsLabel: '3 Bath',
      areaM2: 106,
      areaDisplay: '106 m²',
      areaCatId: 'd268b8f2-e5f4-4c6f-83ec-8af1b22f0f04',
      areaCatLabel: '1,000-1,500 Sqft',
      completedYear: 2020,
      architect: 'H.a',
      photographer: 'Quang Đàm',
      sourceUrl: 'https://www.archdaily.com/977224/the-note-dalat-homestay-ha',
      latitude: 11.9512,
      longitude: 108.4316,
      terrainContext: 'Khu dân cư ven đồi rừng thông nội đô Đà Lạt (VN-DALAT)',
      overviewParagraphs: [
        'The Note Dalat Homestay (H.a, 2020) có diện tích 106 m² tại thành phố Đà Lạt, tỉnh Lâm Đồng. Công trình kết hợp tinh tế giữa vật liệu gỗ, kính lớn và giếng trời để đưa ánh sáng tự nhiên cùng cảnh quan sương mù vào mọi phòng nghỉ.',
        'Quy mô sàn nhỏ gọn trên nền đất đồi dốc khiến dự án trở thành minh chứng thực tiễn cho khả năng thi công nhà nghỉ dưỡng tiền chế/bán tiền chế hiệu quả tại cao nguyên Lang Biang.',
      ],
    },
    {
      slug: 'vn-nap-am-homestay-da-lat',
      title: 'Nap Am Homestay',
      location: 'Đà Lạt, Lâm Đồng',
      regionCode: 'VN-DALAT',
      isFeatured: false,
      sortOrder: 9,
      standardSlug: 'village',
      standardLabel: 'Village',
      standardCatId: '2b2cce19-5cd4-4df1-9043-e0009ceb838b',
      solutionSlug: 'micro-hospitality',
      solutionLabel: 'Micro Hospitality',
      solutionCatId: '24fae7fa-6717-4943-83b1-f76259b7fd14',
      bedrooms: 6,
      bedroomsCatId: 'a0455486-b1d9-4748-8a98-854025f0436c',
      bedroomsLabel: '6+ Bed',
      bathrooms: 4,
      bathroomsCatId: '848a889d-89ce-47eb-9a03-aac336235db3',
      bathroomsLabel: '4+ Bath',
      areaM2: 790,
      areaDisplay: '790 m²',
      areaCatId: '5da61c56-3f1c-434d-89a1-8356bd8f90ba',
      areaCatLabel: '3,000+ Sqft',
      completedYear: 2020,
      architect: 'Le House',
      photographer: 'Triệu Chiến',
      sourceUrl: 'https://www.archdaily.com/951463/nap-am-homestay-le-house',
      latitude: 11.9265,
      longitude: 108.4262,
      terrainContext: 'Thung lũng và sườn đồi lưu trú du lịch Đà Lạt (VN-DALAT)',
      overviewParagraphs: [
        'Nap Am Homestay (Le House, 2020) có tổng diện tích 790 m² tại thành phố Đà Lạt, được phát triển như một tổ hợp lưu trú boutique ấm cúng kết hợp không gian sinh hoạt chung, sân vườn và nhiều cụm phòng nghỉ riêng tư.',
        'Cách phân tách khối chức năng thành nhiều mô-đun liên hoàn tương đồng dòng Village của TIE giúp cân bằng giữa mật độ khai thác phòng và trải nghiệm cảnh quan thư thái.',
      ],
    },
    {
      slug: 'vn-tam-dao-retreat-house',
      title: 'Tam Dao Retreat House',
      location: 'Tam Đảo, Vĩnh Phúc',
      regionCode: 'VN-OTHER',
      isFeatured: true,
      sortOrder: 10,
      standardSlug: 'big-bar',
      standardLabel: 'Big Bar',
      standardCatId: 'c2388cd4-93e6-4cc4-bd0e-202020ad162d',
      solutionSlug: 'second-home',
      solutionLabel: 'Second Home',
      solutionCatId: '91e6a2be-56da-4d78-b1a3-8dfc42db4ec3',
      bedrooms: 3,
      bedroomsCatId: '4de89742-b9ca-4bba-ace3-a8583edb8125',
      bedroomsLabel: '3 Bed',
      bathrooms: 3,
      bathroomsCatId: '4116dfb0-6ada-44fb-904c-10761dba7c43',
      bathroomsLabel: '3 Bath',
      areaM2: 280,
      areaDisplay: 'Khuôn viên 2.000 m²',
      areaCatId: 'bc4c1e10-aee4-42cb-a4cd-1aac04982768',
      areaCatLabel: '2,000-3,000 Sqft',
      completedYear: 2023,
      architect: 'Idee architects',
      photographer: 'Triệu Chiến',
      sourceUrl: 'https://www.archdaily.com/1036322/tam-dao-retreat-house-idee-architects',
      latitude: 21.4548,
      longitude: 105.6435,
      terrainContext: 'Sườn núi rừng thông trưởng thành vi khí hậu mát Tam Đảo',
      overviewParagraphs: [
        'Tam Dao Retreat House (Idee architects, 2023) được xây dựng trên khu đất sườn đồi rộng 2.000 m² giữa rừng thông trưởng thành tại Tam Đảo, Vĩnh Phúc — khu nghỉ dưỡng núi cách Hà Nội khoảng 80 km.',
        'Bố cục trải dài theo đường đồng mức với hàng hiên kính mở trọn tầm nhìn xuống thung lũng sương mù, minh họa điển hình cho dòng nhà Big Bar trên địa hình núi cao miền Bắc.',
      ],
    },
    {
      slug: 'vn-tam-dao-villa-vinh-phuc',
      title: 'Tam Đảo Villa',
      location: 'Tam Đảo, Vĩnh Phúc',
      regionCode: 'VN-OTHER',
      isFeatured: false,
      sortOrder: 11,
      standardSlug: 'big-l',
      standardLabel: 'Big L',
      standardCatId: 'f91ae3c3-a007-42f9-8841-ba28af9d85f5',
      solutionSlug: 'forever-home',
      solutionLabel: 'Forever Home',
      solutionCatId: '07a4e30f-7e47-4c1c-8c19-f1e0b08c53d3',
      bedrooms: 4,
      bedroomsCatId: '3381386d-05ed-4ea0-98a6-c25c49da4af2',
      bedroomsLabel: '4 Bed',
      bathrooms: 4,
      bathroomsCatId: '6560ded0-8a5b-432d-a16c-09ab93a6efed',
      bathroomsLabel: '4 Bath',
      areaM2: 484,
      areaDisplay: '484 m²',
      areaCatId: '5da61c56-3f1c-434d-89a1-8356bd8f90ba',
      areaCatLabel: '3,000+ Sqft',
      completedYear: 2020,
      architect: 'Tropical Space',
      photographer: 'Triệu Chiến',
      sourceUrl: 'https://www.archdaily.com/956098/tam-dao-villa-tropical-space',
      latitude: 21.4412,
      longitude: 105.6524,
      terrainContext: 'Thung lũng chân dãy núi Tam Đảo, tỉnh Vĩnh Phúc',
      overviewParagraphs: [
        'Tam Đảo Villa (Tropical Space, 2020) có diện tích 484 m² nằm trong thung lũng yên tĩnh dưới chân núi Tam Đảo. Công trình nổi bật với hệ tường gạch nung truyền thống tạo bóng đổ sinh khí hậu và điều hòa độ ẩm tự nhiên.',
        'Mặt bằng sân trong đa thế hệ ôm trọn cảnh quan thung lũng là tham chiếu giàu giá trị bản địa cho phân khúc biệt thự nghỉ dưỡng cao cấp tại vùng trung du Bắc Bộ.',
      ],
    },
    {
      slug: 'vn-mang-diang-hotel-mang-den',
      title: 'Măng Diang Hotel',
      location: 'Măng Đen, Kon Tum',
      regionCode: 'VN-OTHER',
      isFeatured: false,
      sortOrder: 12,
      standardSlug: 'village',
      standardLabel: 'Village',
      standardCatId: '2b2cce19-5cd4-4df1-9043-e0009ceb838b',
      solutionSlug: 'investment-property',
      solutionLabel: 'Investment Property',
      solutionCatId: 'da65750e-5902-4353-af41-1b4660511a76',
      bedrooms: 6,
      bedroomsCatId: 'a0455486-b1d9-4748-8a98-854025f0436c',
      bedroomsLabel: '6+ Bed',
      bathrooms: 4,
      bathroomsCatId: '848a889d-89ce-47eb-9a03-aac336235db3',
      bathroomsLabel: '4+ Bath',
      areaM2: 450,
      areaDisplay: 'Khách sạn boutique (ArchDaily không công bố m² sàn)',
      areaCatId: '5da61c56-3f1c-434d-89a1-8356bd8f90ba',
      areaCatLabel: '3,000+ Sqft',
      completedYear: 2023,
      architect: 'Tad.atelier',
      photographer: 'Tad.atelier / ArchDaily',
      sourceUrl: 'https://www.archdaily.com/1013979/mang-diang-hotel-tatelier',
      latitude: 14.5968,
      longitude: 108.2935,
      terrainContext: 'Cao nguyên Măng Đen, dãy Trường Sơn, huyện Kon Plông, Kon Tum',
      overviewParagraphs: [
        'Măng Diang Hotel (Tad.atelier, 2023) nằm giữa thị trấn Măng Đen trên dãy Trường Sơn (Kon Plông, Kon Tum) — điểm đến nghỉ dưỡng sinh thái mới nổi có rừng thông nguyên sinh và khí hậu ôn hòa quanh năm.',
        'Công trình áp dụng ngôn ngữ kiến trúc gỗ – mái dốc hài hòa với văn hóa Tây Nguyên, thể hiện hướng tiếp cận đầu tư bất động sản lưu trú bền vững trên vùng đất cao nguyên miền Trung.',
      ],
    },
    {
      slug: 'vn-wyndham-garden-phu-quoc',
      title: 'Wyndham Garden Phú Quốc Villa',
      location: 'Phú Quốc, Kiên Giang',
      regionCode: 'VN-OTHER',
      isFeatured: false,
      sortOrder: 13,
      standardSlug: 'village',
      standardLabel: 'Village',
      standardCatId: '2b2cce19-5cd4-4df1-9043-e0009ceb838b',
      solutionSlug: 'multi-gen-compound',
      solutionLabel: 'Multi-Generational Compound',
      solutionCatId: 'b5cd187e-149d-4cc4-aa42-5d3bc195e7d5',
      bedrooms: 3,
      bedroomsCatId: '4de89742-b9ca-4bba-ace3-a8583edb8125',
      bedroomsLabel: '3 Bed',
      bathrooms: 3,
      bathroomsCatId: '4116dfb0-6ada-44fb-904c-10761dba7c43',
      bathroomsLabel: '3 Bath',
      areaM2: 220,
      areaDisplay: 'Tổng khu 70.000 m² (villa đơn vị ~180–252 m²)',
      areaCatId: 'bc4c1e10-aee4-42cb-a4cd-1aac04982768',
      areaCatLabel: '2,000-3,000 Sqft',
      completedYear: 2018,
      architect: 'MIA Design Studio',
      photographer: 'Triệu Chiến, Hiroyuki OKI',
      sourceUrl: 'https://www.archdaily.com/1001554/wyndham-garden-phu-quoc-villa-mia-design-studio',
      latitude: 10.1255,
      longitude: 103.9885,
      terrainContext: 'Khu nghỉ dưỡng vườn nhiệt đới Bãi Trường, đảo Phú Quốc',
      overviewParagraphs: [
        'Wyndham Garden Phú Quốc Villa (MIA Design Studio, 2018) là quần thể biệt thự vườn nghỉ dưỡng trên tổng diện tích 70.000 m² tại Bãi Trường, Phú Quốc. Vì quỹ đất không giáp biển trực tiếp, kiến trúc sư biến nhược điểm thành hệ sân vườn riêng tư nhiều lớp xanh mát.',
        'Giải pháp tổ chức cụm biệt thự xanh khép kín, thông gió tự nhiên và che nắng nhiệt đới là hình mẫu tiêu biểu cho mô hình tổ hợp nghỉ dưỡng đa thế hệ (Compound / Village) khu vực phía Nam.',
      ],
    },
  ];

  for (const vn of VN_REAL_PORTFOLIO_PROJECTS) {
    const baseImg = `/vn-portfolio/${vn.slug}`;
    const heroUrl = `${baseImg}/hero.jpg`;
    const interiorUrl = `${baseImg}/interior.jpg`;
    const gallery1Url = `${baseImg}/gallery-1.jpg`;
    const gallery2Url = vn.hasGallery2 ? `${baseImg}/gallery-2.jpg` : null;
    const galleryList = gallery2Url
      ? [heroUrl, interiorUrl, gallery1Url, gallery2Url]
      : [heroUrl, interiorUrl, gallery1Url];
    const actualSqft = Math.round(vn.areaM2 * 10.7639);

    const categories = [
      { id: vn.standardCatId, title: vn.standardLabel },
      { id: vn.bedroomsCatId, title: vn.bedroomsLabel },
      { id: vn.bathroomsCatId, title: vn.bathroomsLabel },
      { id: vn.solutionCatId, title: vn.solutionLabel },
      { id: vn.areaCatId, title: vn.areaCatLabel },
    ];

    const gridItems = gallery2Url
      ? [
          {
            _type: 'imageGridItem',
            caption: `${vn.title} — Không gian ngoại thất & cảnh quan`,
            image: { _type: 'image', asset: { url: gallery1Url, _type: 'reference' } },
          },
          {
            _type: 'imageGridItem',
            caption: `${vn.title} — Chi tiết kiến trúc & vật liệu`,
            image: { _type: 'image', asset: { url: gallery2Url, _type: 'reference' } },
          },
        ]
      : [
          {
            _type: 'imageGridItem',
            caption: `${vn.title} — Phối cảnh tổng thể`,
            image: { _type: 'image', asset: { url: heroUrl, _type: 'reference' } },
          },
          {
            _type: 'imageGridItem',
            caption: `${vn.title} — Góc nhìn cảnh quan & vật liệu`,
            image: { _type: 'image', asset: { url: gallery1Url, _type: 'reference' } },
          },
        ];

    const pageModules = [
      {
        _type: 'textBlock',
        isHeadline: false,
        blockText: [
          {
            _type: 'block',
            style: 'label',
            markDefs: [],
            children: [{ _type: 'span', marks: [], text: 'Tổng quan công trình thực tế (Việt Nam)' }],
          },
          {
            _type: 'block',
            style: 'h5',
            markDefs: [],
            children: [{ _type: 'span', marks: [], text: vn.overviewParagraphs[0] }],
          },
          {
            _type: 'block',
            style: 'h5',
            markDefs: [],
            children: [{ _type: 'span', marks: [], text: vn.overviewParagraphs[1] }],
          },
          {
            _type: 'dataTable',
            rows: [
              { _type: 'row', label: 'Đơn vị thiết kế', text: vn.architect },
              { _type: 'row', label: 'Địa điểm', text: vn.location },
              { _type: 'row', label: 'Năm hoàn thành', text: String(vn.completedYear) },
              { _type: 'row', label: 'Quy mô diện tích', text: vn.areaDisplay },
              { _type: 'row', label: 'Bối cảnh địa hình', text: vn.terrainContext },
              { _type: 'row', label: 'Ánh xạ mẫu TIE', text: `${vn.standardLabel} · ${vn.solutionLabel}` },
              { _type: 'row', label: 'Nguồn học thuật', text: `ArchDaily (${vn.photographer})` },
            ],
          },
        ],
      },
      {
        _type: 'fullWidthMedia',
        parallax: false,
        media: {
          _type: 'media',
          mediaType: 'image',
          caption: `${vn.title} (${vn.architect}, ${vn.completedYear}) — Không gian kiến trúc & kết nối tự nhiên`,
          image: {
            _type: 'image',
            asset: {
              url: interiorUrl,
              _type: 'reference',
            },
          },
        },
      },
      {
        _type: 'imageGrid',
        items: gridItems,
      },
      {
        _type: 'textBlock',
        isHeadline: false,
        blockText: [
          {
            _type: 'block',
            style: 'label',
            markDefs: [],
            children: [{ _type: 'span', marks: [], text: 'Trích nguồn & Đánh giá thửa đất tương tự' }],
          },
          {
            _type: 'block',
            style: 'normal',
            markDefs: [],
            children: [
              {
                _type: 'span',
                marks: [],
                text: `Công trình thực tế được trích dẫn phục vụ nghiên cứu kiến trúc nghỉ dưỡng bản địa tại Việt Nam từ ArchDaily (${vn.sourceUrl}). Nhiếp ảnh: ${vn.photographer}. Bản quyền thiết kế thuộc về ${vn.architect}.`,
              },
            ],
          },
          {
            _type: 'button',
            text: 'Đánh giá thửa đất cùng khu vực bằng WebGIS & AI',
            url: '/tools/land-evaluator',
            textLink: false,
          },
        ],
      },
    ];

    const standardPlanId = planIdBySlug.get(vn.standardSlug) || null;
    const housingSolutionId = solutionIdBySlug.get(vn.solutionSlug) || null;

    const vnMetadata = {
      architect: vn.architect,
      photographer: vn.photographer,
      completedYear: vn.completedYear,
      areaM2: vn.areaM2,
      areaDisplay: vn.areaDisplay,
      terrainContext: vn.terrainContext,
      sourceName: 'ArchDaily',
      sourceUrl: vn.sourceUrl,
      seo: {
        _type: 'seo',
        noindex: false,
        title: `${vn.title} — ${vn.location}`,
      },
    };

    const vnUpdatePayload: Prisma.PortfolioProjectUncheckedUpdateInput = {
      title: vn.title,
      location: vn.location,
      country: 'VN',
      regionCode: vn.regionCode,
      isFeatured: vn.isFeatured,
      sortOrder: vn.sortOrder,
      status: 'Completed',
      actualSqft,
      bedrooms: vn.bedrooms,
      bathrooms: vn.bathrooms,
      standardPlanId,
      housingSolutionId,
      clientName: vn.architect,
      clientQuote: vn.overviewParagraphs[0],
      heroImageUrl: heroUrl,
      mobileImageUrl: heroUrl,
      hidePage: false,
      orderRank: `0|0000${String(vn.sortOrder).padStart(2, '0')}:`,
      galleryUrls: galleryList as unknown as Prisma.InputJsonValue,
      categoriesJson: categories as unknown as Prisma.InputJsonValue,
      pageModulesJson: pageModules as unknown as Prisma.InputJsonValue,
      metadataJson: vnMetadata as unknown as Prisma.InputJsonValue,
      latitude: vn.latitude,
      longitude: vn.longitude,
    };

    const vnCreatePayload: Prisma.PortfolioProjectUncheckedCreateInput = {
      slug: vn.slug,
      title: vn.title,
      location: vn.location,
      country: 'VN',
      regionCode: vn.regionCode,
      isFeatured: vn.isFeatured,
      sortOrder: vn.sortOrder,
      status: 'Completed',
      actualSqft,
      bedrooms: vn.bedrooms,
      bathrooms: vn.bathrooms,
      standardPlanId,
      housingSolutionId,
      clientName: vn.architect,
      clientQuote: vn.overviewParagraphs[0],
      heroImageUrl: heroUrl,
      mobileImageUrl: heroUrl,
      hidePage: false,
      orderRank: `0|0000${String(vn.sortOrder).padStart(2, '0')}:`,
      galleryUrls: galleryList as unknown as Prisma.InputJsonValue,
      categoriesJson: categories as unknown as Prisma.InputJsonValue,
      pageModulesJson: pageModules as unknown as Prisma.InputJsonValue,
      metadataJson: vnMetadata as unknown as Prisma.InputJsonValue,
      latitude: vn.latitude,
      longitude: vn.longitude,
    };

    await prisma.portfolioProject.upsert({
      where: { slug: vn.slug },
      update: vnUpdatePayload,
      create: vnCreatePayload,
    });
  }

  // 2. Developments (14 records)
  interface RawDevIndexItem {
    id: string;
    title: string;
    slug: string;
    readableLocation: string;
    image: string;
    location?: { lat?: number; lng?: number } | null;
    categories?: Array<{ id?: string; title?: string; slug?: string }>;
    summary?: string;
    isCustomHtml?: boolean;
  }

  const devIndex = readJsonSafe<{ developments: RawDevIndexItem[] }>(
    resolveWebPath('src/data/developmentsIndex.json')
  );
  if (!devIndex?.developments?.length) {
    throw new Error('Không đọc được apps/web/src/data/developmentsIndex.json');
  }

  for (const dev of devIndex.developments) {
    const detail = readJsonSafe<Record<string, unknown>>(
      resolveWebPath('public/data/developments', `${dev.slug}.json`)
    );
    const categories = dev.categories || [];
    let standardPlanId: string | null = null;
    let housingSolutionId: string | null = null;

    for (const cat of categories) {
      const cid = cat.id || '';
      const labelLower = (cat.title || '').trim().toLowerCase();
      if (!standardPlanId && STANDARD_CATEGORY_ID_TO_SLUG[cid]) {
        standardPlanId = planIdBySlug.get(STANDARD_CATEGORY_ID_TO_SLUG[cid]) || null;
      } else if (!standardPlanId && STANDARD_LABEL_TO_SLUG[labelLower]) {
        standardPlanId = planIdBySlug.get(STANDARD_LABEL_TO_SLUG[labelLower]) || null;
      }
      if (!housingSolutionId && SOLUTION_CATEGORY_ID_TO_SLUG[cid]) {
        housingSolutionId = solutionIdBySlug.get(SOLUTION_CATEGORY_ID_TO_SLUG[cid]) || null;
      } else if (!housingSolutionId && SOLUTION_LABEL_TO_SLUG[labelLower]) {
        housingSolutionId = solutionIdBySlug.get(SOLUTION_LABEL_TO_SLUG[labelLower]) || null;
      }
    }

    const fallbackCoord = FALLBACK_DEV_COORDS[dev.slug];
    const lat =
      typeof dev.location?.lat === 'number'
        ? dev.location.lat
        : fallbackCoord?.lat ?? null;
    const lng =
      typeof dev.location?.lng === 'number'
        ? dev.location.lng
        : fallbackCoord?.lng ?? null;

    const devUpdatePayload: Prisma.DevelopmentOpportunityUncheckedUpdateInput = {
      title: dev.title,
      readableLocation: dev.readableLocation || '',
      summary: dev.summary || '',
      imageUrl: dev.image || '',
      isCustomHtml: Boolean(detail?.isCustomHtml ?? dev.isCustomHtml),
      customHtml: typeof detail?.customHtml === 'string' ? detail.customHtml : null,
      categoriesJson: categories as unknown as Prisma.InputJsonValue,
      tabbedNavJson: detail?.tabbedNav
        ? (detail.tabbedNav as Prisma.InputJsonValue)
        : Prisma.DbNull,
      pageModulesJson: detail?.pageModules
        ? (detail.pageModules as Prisma.InputJsonValue)
        : Prisma.DbNull,
      seoJson: detail?.seo ? (detail.seo as Prisma.InputJsonValue) : Prisma.DbNull,
      standardPlanId,
      housingSolutionId,
      latitude: lat,
      longitude: lng,
    };

    const devCreatePayload: Prisma.DevelopmentOpportunityUncheckedCreateInput = {
      slug: dev.slug,
      title: dev.title,
      readableLocation: dev.readableLocation || '',
      summary: dev.summary || '',
      imageUrl: dev.image || '',
      isCustomHtml: Boolean(detail?.isCustomHtml ?? dev.isCustomHtml),
      customHtml: typeof detail?.customHtml === 'string' ? detail.customHtml : null,
      categoriesJson: categories as unknown as Prisma.InputJsonValue,
      tabbedNavJson: detail?.tabbedNav
        ? (detail.tabbedNav as Prisma.InputJsonValue)
        : Prisma.DbNull,
      pageModulesJson: detail?.pageModules
        ? (detail.pageModules as Prisma.InputJsonValue)
        : Prisma.DbNull,
      seoJson: detail?.seo ? (detail.seo as Prisma.InputJsonValue) : Prisma.DbNull,
      standardPlanId,
      housingSolutionId,
      latitude: lat,
      longitude: lng,
    };

    await prisma.developmentOpportunity.upsert({
      where: { slug: dev.slug },
      update: devUpdatePayload,
      create: devCreatePayload,
    });
  }

  // 3. Guides (5 categories + 100 articles + pivots)
  interface RawGuidesIndex {
    categories: Array<{ id: string; title: string; slug: string }>;
    guides: Array<{
      id: string;
      title: string;
      slug: string;
      date?: string;
      author?: string;
      heroImage?: string;
      categories?: Array<{ id?: string; title?: string; slug?: string }>;
      excerpt?: string;
    }>;
  }

  const guidesIndex = readJsonSafe<RawGuidesIndex>(
    resolveWebPath('src/data/guidesIndex.json')
  );
  if (!guidesIndex?.guides?.length) {
    throw new Error('Không đọc được apps/web/src/data/guidesIndex.json');
  }

  const guideCategoryIdBySlug = new Map<string, string>();
  for (let i = 0; i < guidesIndex.categories.length; i++) {
    const cat = guidesIndex.categories[i];
    const saved = await prisma.guideCategory.upsert({
      where: { slug: cat.slug },
      update: {
        title: cat.title,
        sortOrder: i + 1,
      },
      create: {
        slug: cat.slug,
        title: cat.title,
        sortOrder: i + 1,
      },
    });
    guideCategoryIdBySlug.set(cat.slug, saved.id);
  }

  for (const guide of guidesIndex.guides) {
    const detail = readJsonSafe<{ content?: unknown[] }>(
      resolveWebPath('public/data/guides', `${guide.slug}.json`)
    );
    const parsedDate =
      guide.date && !Number.isNaN(Date.parse(`${guide.date}T00:00:00.000Z`))
        ? new Date(`${guide.date}T00:00:00.000Z`)
        : null;

    const savedArticle = await prisma.guideArticle.upsert({
      where: { slug: guide.slug },
      update: {
        title: guide.title,
        publishedDate: guide.date || '',
        publishedAt: parsedDate,
        author: guide.author || 'TIE',
        heroImageUrl: guide.heroImage || '',
        excerpt: guide.excerpt || '',
        contentBlocks: (detail?.content || []) as object,
      },
      create: {
        slug: guide.slug,
        title: guide.title,
        publishedDate: guide.date || '',
        publishedAt: parsedDate,
        author: guide.author || 'TIE',
        heroImageUrl: guide.heroImage || '',
        excerpt: guide.excerpt || '',
        contentBlocks: (detail?.content || []) as object,
      },
    });

    for (const cat of guide.categories || []) {
      const catSlug = cat.slug || '';
      const guideCategoryId = guideCategoryIdBySlug.get(catSlug);
      if (!guideCategoryId) continue;
      await prisma.guideArticleCategory.upsert({
        where: {
          guideArticleId_guideCategoryId: {
            guideArticleId: savedArticle.id,
            guideCategoryId,
          },
        },
        update: {},
        create: {
          guideArticleId: savedArticle.id,
          guideCategoryId,
        },
      });
    }
  }

  // 4. Land Report Articles (12) + Land Report Notes (5)
  const { articles: lrArticles, notes: lrNotes } = loadLandReportDataset();
  const lrArticleIdBySlug = new Map<string, string>();
  for (const art of lrArticles) {
    const kind =
      art.kind === 'Town Guides' ? LandReportKind.TOWN_GUIDE : LandReportKind.LAND_REPORT;
    const saved = await prisma.landReportArticle.upsert({
      where: { slug: art.id },
      update: {
        kind,
        categoryLabel: art.categoryLabel,
        townGuideNumber: art.townGuideNumber || null,
        areaName: art.areaName || null,
        region: art.region || null,
        dateLabel: art.dateLabel,
        monthGroup: art.monthGroup,
        sortOrderLatest: art.sortOrderLatest,
        topScore: art.topScore,
        readTime: art.readTime,
        title: art.title,
        subtitle: art.subtitle,
        coverImageUrl: art.coverImage,
        keyTakeaways: art.keyTakeaways as unknown as object,
        sections: art.sections as unknown as object,
      },
      create: {
        slug: art.id,
        kind,
        categoryLabel: art.categoryLabel,
        townGuideNumber: art.townGuideNumber || null,
        areaName: art.areaName || null,
        region: art.region || null,
        dateLabel: art.dateLabel,
        monthGroup: art.monthGroup,
        sortOrderLatest: art.sortOrderLatest,
        topScore: art.topScore,
        readTime: art.readTime,
        title: art.title,
        subtitle: art.subtitle,
        coverImageUrl: art.coverImage,
        keyTakeaways: art.keyTakeaways as unknown as object,
        sections: art.sections as unknown as object,
      },
    });
    lrArticleIdBySlug.set(art.id, saved.id);
  }

  for (const note of lrNotes) {
    const articleId = lrArticleIdBySlug.get(note.attachedArticleId);
    if (!articleId) continue;
    await prisma.landReportNote.upsert({
      where: { code: note.id },
      update: {
        articleId,
        author: note.author,
        dateLabel: note.date,
        body: note.body,
      },
      create: {
        code: note.id,
        articleId,
        author: note.author,
        dateLabel: note.date,
        body: note.body,
      },
    });
  }

  console.log(
    `✓ Pha B hoàn tất: ${usPortfolioItems.length} US + ${VN_REAL_PORTFOLIO_PROJECTS.length} VN Portfolio (${usPortfolioItems.length + VN_REAL_PORTFOLIO_PROJECTS.length} tổng), ${devIndex.developments.length} Developments, ${guidesIndex.categories.length} GuideCategories, ${guidesIndex.guides.length} Guides, ${lrArticles.length} LandReportArticles, ${lrNotes.length} LandReportNotes`
  );

  // =========================================================================
  // PHA C: Đồng bộ hình học không gian PostGIS (geom = Point SRID 4326)
  // =========================================================================
  const updatedPortfolioGeom = await prisma.$executeRaw`
    UPDATE portfolio_projects
    SET geom = ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)
    WHERE longitude IS NOT NULL
      AND latitude IS NOT NULL
  `;

  const updatedDevGeom = await prisma.$executeRaw`
    UPDATE development_opportunities
    SET geom = ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)
    WHERE longitude IS NOT NULL
      AND latitude IS NOT NULL
  `;

  console.log(
    `✓ Pha C (PostGIS) hoàn tất: geom cập nhật cho ${updatedPortfolioGeom} portfolio_projects & ${updatedDevGeom} development_opportunities`
  );

  // =========================================================================
  // PHA D: Tài khoản mẫu (Mật khẩu băm scrypt an toàn, không lưu plain-text)
  // =========================================================================
  const demoPasswordHash = hashPasswordScrypt('TieDemo@2026!', 'a1f09e5d7c4b8321e6d2049f18b7a5c3');
  const adminPasswordHash = hashPasswordScrypt('TieAdmin@2026!', 'c8e24b71a93d056f42b8179c6e30d4a2');

  await prisma.user.upsert({
    where: { email: 'demo@tie.vn' },
    update: {
      fullName: 'TIE Demo Client',
      role: UserRole.CLIENT,
      passwordHash: demoPasswordHash,
    },
    create: {
      email: 'demo@tie.vn',
      fullName: 'TIE Demo Client',
      phone: '+84901234567',
      role: UserRole.CLIENT,
      passwordHash: demoPasswordHash,
    },
  });

  await prisma.user.upsert({
    where: { email: 'admin@tie.vn' },
    update: {
      fullName: 'TIE Platform Admin',
      role: UserRole.ADMIN,
      passwordHash: adminPasswordHash,
    },
    create: {
      email: 'admin@tie.vn',
      fullName: 'TIE Platform Admin',
      phone: '+84909888999',
      role: UserRole.ADMIN,
      passwordHash: adminPasswordHash,
    },
  });

  console.log('✓ Pha D hoàn tất: 2 tài khoản mẫu (demo@tie.vn, admin@tie.vn)');

  // =========================================================================
  // PHA E: 24 Thửa đất GIS mẫu (land_parcels) kèm PostGIS Point + Polygon(4326)
  // =========================================================================
  const SEED_LAND_PARCELS = [
    // VN-BAVI (4)
    { parcelCode: 'TIE-LP-BAVI-01', title: 'Đồi thông Yên Bài — Lô A1', regionCode: 'VN-BAVI', addressText: 'Yên Bài, Ba Vì, Hà Nội', areaM2: 1850, elevationM: 215.4, slopeDeg: 8.6, aspectDeg: 162, ndvi: 0.71, mndwi: -0.26, distRoadM: 55, distPowerM: 75, distWaterM: 280, floodRiskIndex: 0.06, latitude: 21.0835, longitude: 105.3672 },
    { parcelCode: 'TIE-LP-BAVI-02', title: 'Sườn mây Vân Hòa — Lô B3', regionCode: 'VN-BAVI', addressText: 'Vân Hòa, Ba Vì, Hà Nội', areaM2: 2400, elevationM: 268.0, slopeDeg: 11.4, aspectDeg: 148, ndvi: 0.74, mndwi: -0.31, distRoadM: 95, distPowerM: 120, distWaterM: 410, floodRiskIndex: 0.04, latitude: 21.0692, longitude: 105.3845 },
    { parcelCode: 'TIE-LP-BAVI-03', title: 'Thung lũng Suối Hai — Lô C2', regionCode: 'VN-BAVI', addressText: 'Tản Lĩnh, Ba Vì, Hà Nội', areaM2: 1420, elevationM: 128.5, slopeDeg: 5.2, aspectDeg: 175, ndvi: 0.63, mndwi: 0.08, distRoadM: 40, distPowerM: 60, distWaterM: 95, floodRiskIndex: 0.16, latitude: 21.1048, longitude: 105.4012 },
    { parcelCode: 'TIE-LP-BAVI-04', title: 'Vườn chè Ba Trại — Lô D4', regionCode: 'VN-BAVI', addressText: 'Ba Trại, Ba Vì, Hà Nội', areaM2: 3200, elevationM: 192.0, slopeDeg: 14.2, aspectDeg: 135, ndvi: 0.69, mndwi: -0.22, distRoadM: 180, distPowerM: 210, distWaterM: 350, floodRiskIndex: 0.07, latitude: 21.0915, longitude: 105.3490 },
    // VN-SOCSON (4)
    { parcelCode: 'TIE-LP-SOCSON-01', title: 'Rừng thông Minh Phú — Lô S1', regionCode: 'VN-SOCSON', addressText: 'Minh Phú, Sóc Sơn, Hà Nội', areaM2: 1650, elevationM: 142.0, slopeDeg: 7.8, aspectDeg: 168, ndvi: 0.73, mndwi: -0.28, distRoadM: 65, distPowerM: 85, distWaterM: 320, floodRiskIndex: 0.05, latitude: 21.2814, longitude: 105.7925 },
    { parcelCode: 'TIE-LP-SOCSON-02', title: 'Ven hồ Đồng Đò — Lô S2', regionCode: 'VN-SOCSON', addressText: 'Minh Trí, Sóc Sơn, Hà Nội', areaM2: 2100, elevationM: 118.0, slopeDeg: 6.4, aspectDeg: 190, ndvi: 0.66, mndwi: 0.12, distRoadM: 70, distPowerM: 90, distWaterM: 85, floodRiskIndex: 0.18, latitude: 21.2962, longitude: 105.7810 },
    { parcelCode: 'TIE-LP-SOCSON-03', title: 'Đồi Hàm Lợn — Lô S3', regionCode: 'VN-SOCSON', addressText: 'Nam Sơn, Sóc Sơn, Hà Nội', areaM2: 2950, elevationM: 185.0, slopeDeg: 13.5, aspectDeg: 152, ndvi: 0.76, mndwi: -0.24, distRoadM: 150, distPowerM: 195, distWaterM: 260, floodRiskIndex: 0.06, latitude: 21.3055, longitude: 105.8118 },
    { parcelCode: 'TIE-LP-SOCSON-04', title: 'Bãi bằng Hiền Ninh — Lô S4', regionCode: 'VN-SOCSON', addressText: 'Hiền Ninh, Sóc Sơn, Hà Nội', areaM2: 620, elevationM: 76.0, slopeDeg: 3.1, aspectDeg: 180, ndvi: 0.54, mndwi: -0.18, distRoadM: 25, distPowerM: 35, distWaterM: 480, floodRiskIndex: 0.09, latitude: 21.2640, longitude: 105.8240 },
    // VN-LUONGSON (3)
    { parcelCode: 'TIE-LP-LUONGSON-01', title: 'Sườn đồi Nhuận Trạch — Lô L1', regionCode: 'VN-LUONGSON', addressText: 'Nhuận Trạch, Lương Sơn, Hòa Bình', areaM2: 1950, elevationM: 164.0, slopeDeg: 9.4, aspectDeg: 158, ndvi: 0.68, mndwi: -0.21, distRoadM: 80, distPowerM: 110, distWaterM: 290, floodRiskIndex: 0.07, latitude: 20.8842, longitude: 105.5316 },
    { parcelCode: 'TIE-LP-LUONGSON-02', title: 'Thung lũng Cư Yên — Lô L2', regionCode: 'VN-LUONGSON', addressText: 'Cư Yên, Lương Sơn, Hòa Bình', areaM2: 3600, elevationM: 198.0, slopeDeg: 10.8, aspectDeg: 145, ndvi: 0.72, mndwi: -0.15, distRoadM: 130, distPowerM: 165, distWaterM: 190, floodRiskIndex: 0.08, latitude: 20.8715, longitude: 105.5480 },
    { parcelCode: 'TIE-LP-LUONGSON-03', title: 'Mỏm đá Hòa Sơn — Lô L3', regionCode: 'VN-LUONGSON', addressText: 'Hòa Sơn, Lương Sơn, Hòa Bình', areaM2: 1280, elevationM: 245.0, slopeDeg: 19.6, aspectDeg: 120, ndvi: 0.61, mndwi: -0.34, distRoadM: 310, distPowerM: 420, distWaterM: 610, floodRiskIndex: 0.03, latitude: 20.8960, longitude: 105.5195 },
    // VN-DALAT (4)
    { parcelCode: 'TIE-LP-DALAT-01', title: 'Đồi cầu đất Xuân Trường — Lô DL1', regionCode: 'VN-DALAT', addressText: 'Xuân Trường, Đà Lạt, Lâm Đồng', areaM2: 2250, elevationM: 1540.0, slopeDeg: 10.2, aspectDeg: 155, ndvi: 0.77, mndwi: -0.29, distRoadM: 75, distPowerM: 95, distWaterM: 340, floodRiskIndex: 0.04, latitude: 11.8945, longitude: 108.5082 },
    { parcelCode: 'TIE-LP-DALAT-02', title: 'Rừng thông Tà Nung — Lô DL2', regionCode: 'VN-DALAT', addressText: 'Tà Nung, Đà Lạt, Lâm Đồng', areaM2: 1780, elevationM: 1395.0, slopeDeg: 12.6, aspectDeg: 170, ndvi: 0.79, mndwi: -0.25, distRoadM: 110, distPowerM: 140, distWaterM: 220, floodRiskIndex: 0.05, latitude: 11.9120, longitude: 108.3915 },
    { parcelCode: 'TIE-LP-DALAT-03', title: 'Triền nắng Xuân Thọ — Lô DL3', regionCode: 'VN-DALAT', addressText: 'Xuân Thọ, Đà Lạt, Lâm Đồng', areaM2: 1150, elevationM: 1490.0, slopeDeg: 6.8, aspectDeg: 165, ndvi: 0.68, mndwi: -0.23, distRoadM: 45, distPowerM: 55, distWaterM: 380, floodRiskIndex: 0.05, latitude: 11.9380, longitude: 108.4920 },
    { parcelCode: 'TIE-LP-DALAT-04', title: 'Đèo sương Trại Mát — Lô DL4', regionCode: 'VN-DALAT', addressText: 'Phường 11, Đà Lạt, Lâm Đồng', areaM2: 2800, elevationM: 1585.0, slopeDeg: 24.5, aspectDeg: 110, ndvi: 0.74, mndwi: -0.32, distRoadM: 480, distPowerM: 560, distWaterM: 720, floodRiskIndex: 0.03, latitude: 11.9265, longitude: 108.4785 },
    // VN-BAOLOC (3)
    { parcelCode: 'TIE-LP-BAOLOC-01', title: 'Đồi chè Đambri — Lô BL1', regionCode: 'VN-BAOLOC', addressText: 'Đambri, Bảo Lộc, Lâm Đồng', areaM2: 2050, elevationM: 865.0, slopeDeg: 8.2, aspectDeg: 160, ndvi: 0.75, mndwi: -0.19, distRoadM: 60, distPowerM: 85, distWaterM: 210, floodRiskIndex: 0.07, latitude: 11.5940, longitude: 107.7580 },
    { parcelCode: 'TIE-LP-BAOLOC-02', title: 'Hồ ngọc Lộc Tân — Lô BL2', regionCode: 'VN-BAOLOC', addressText: 'Lộc Tân, Bảo Lâm, Lâm Đồng', areaM2: 3400, elevationM: 830.0, slopeDeg: 7.4, aspectDeg: 178, ndvi: 0.71, mndwi: 0.09, distRoadM: 90, distPowerM: 130, distWaterM: 110, floodRiskIndex: 0.14, latitude: 11.5785, longitude: 107.7412 },
    { parcelCode: 'TIE-LP-BAOLOC-03', title: 'Sườn đồi Đại Lào — Lô BL3', regionCode: 'VN-BAOLOC', addressText: 'Đại Lào, Bảo Lộc, Lâm Đồng', areaM2: 1520, elevationM: 790.0, slopeDeg: 15.8, aspectDeg: 140, ndvi: 0.67, mndwi: -0.27, distRoadM: 220, distPowerM: 290, distWaterM: 430, floodRiskIndex: 0.06, latitude: 11.5390, longitude: 107.7895 },
    // US-CATSKILLS (3)
    { parcelCode: 'TIE-LP-CATSKILLS-01', title: 'Callicoon Hemlock Bench', regionCode: 'US-CATSKILLS', addressText: 'Callicoon, Sullivan County, NY', areaM2: 4200, elevationM: 445.0, slopeDeg: 8.9, aspectDeg: 166, ndvi: 0.72, mndwi: -0.24, distRoadM: 85, distPowerM: 95, distWaterM: 260, floodRiskIndex: 0.05, latitude: 41.7685, longitude: -75.0540 },
    { parcelCode: 'TIE-LP-CATSKILLS-02', title: 'Livingston Manor Spring Lot', regionCode: 'US-CATSKILLS', addressText: 'Livingston Manor, NY', areaM2: 2650, elevationM: 512.0, slopeDeg: 10.4, aspectDeg: 154, ndvi: 0.76, mndwi: -0.14, distRoadM: 115, distPowerM: 140, distWaterM: 145, floodRiskIndex: 0.09, latitude: 41.8160, longitude: -74.7780 },
    { parcelCode: 'TIE-LP-CATSKILLS-03', title: 'Andes High Watershed Parcel', regionCode: 'US-CATSKILLS', addressText: 'Andes, Delaware County, NY', areaM2: 5100, elevationM: 618.0, slopeDeg: 12.2, aspectDeg: 172, ndvi: 0.74, mndwi: -0.28, distRoadM: 160, distPowerM: 190, distWaterM: 390, floodRiskIndex: 0.04, latitude: 42.1920, longitude: -74.7840 },
    // US-HUDSON (3)
    { parcelCode: 'TIE-LP-HUDSON-01', title: 'Saugerties Quarry Overlook', regionCode: 'US-HUDSON', addressText: 'Saugerties, Ulster County, NY', areaM2: 2150, elevationM: 184.0, slopeDeg: 6.5, aspectDeg: 160, ndvi: 0.69, mndwi: -0.22, distRoadM: 50, distPowerM: 65, distWaterM: 310, floodRiskIndex: 0.06, latitude: 42.0790, longitude: -73.9510 },
    { parcelCode: 'TIE-LP-HUDSON-02', title: 'Rhinebeck Meadow Clearing', regionCode: 'US-HUDSON', addressText: 'Rhinebeck, Dutchess County, NY', areaM2: 1750, elevationM: 112.0, slopeDeg: 4.2, aspectDeg: 175, ndvi: 0.64, mndwi: -0.20, distRoadM: 35, distPowerM: 45, distWaterM: 420, floodRiskIndex: 0.05, latitude: 41.9315, longitude: -73.9085 },
    { parcelCode: 'TIE-LP-HUDSON-03', title: 'Woodstock Maple Shelf', regionCode: 'US-HUDSON', addressText: 'Woodstock, Ulster County, NY', areaM2: 2850, elevationM: 295.0, slopeDeg: 9.7, aspectDeg: 150, ndvi: 0.78, mndwi: -0.27, distRoadM: 95, distPowerM: 115, distWaterM: 245, floodRiskIndex: 0.05, latitude: 42.0425, longitude: -74.1180 },
  ];

  for (const lp of SEED_LAND_PARCELS) {
    const parcelPayload = {
      title: lp.title,
      regionCode: lp.regionCode,
      addressText: lp.addressText,
      areaM2: lp.areaM2,
      elevationM: lp.elevationM,
      slopeDeg: lp.slopeDeg,
      aspectDeg: lp.aspectDeg,
      ndvi: lp.ndvi,
      mndwi: lp.mndwi,
      distRoadM: lp.distRoadM,
      distPowerM: lp.distPowerM,
      distWaterM: lp.distWaterM,
      floodRiskIndex: lp.floodRiskIndex,
      latitude: lp.latitude,
      longitude: lp.longitude,
      sourceMetaJson: {
        demSource: 'Copernicus DEM GLO-30',
        opticalSource: 'Sentinel-2 L2A (NDVI/MNDWI)',
        infraSource: 'OpenStreetMap Roads & Power Lines',
      } as Prisma.InputJsonValue,
    };

    // Build valid closed counter-clockwise WGS84 rectangular polygon matching areaM2
    const halfWidthM = Math.sqrt(lp.areaM2 * 1.35) / 2.0;
    const halfHeightM = lp.areaM2 / (2.0 * halfWidthM) / 2.0;
    const dLat = halfHeightM / 111320.0;
    const dLng =
      halfWidthM / (111320.0 * Math.cos((lp.latitude * Math.PI) / 180.0));

    const minLng = (lp.longitude - dLng).toFixed(7);
    const maxLng = (lp.longitude + dLng).toFixed(7);
    const minLat = (lp.latitude - dLat).toFixed(7);
    const maxLat = (lp.latitude + dLat).toFixed(7);
    const polygonWkt = `POLYGON((${minLng} ${minLat}, ${maxLng} ${minLat}, ${maxLng} ${maxLat}, ${minLng} ${maxLat}, ${minLng} ${minLat}))`;

    await prisma.$transaction(async (tx) => {
      await tx.landParcel.upsert({
        where: { parcelCode: lp.parcelCode },
        update: parcelPayload,
        create: {
          parcelCode: lp.parcelCode,
          ...parcelPayload,
        },
      });

      await tx.$executeRaw(Prisma.sql`
        UPDATE land_parcels
        SET
          geom = ST_SetSRID(ST_MakePoint(${lp.longitude}, ${lp.latitude}), 4326),
          boundary = ST_SetSRID(ST_GeomFromText(${polygonWkt}), 4326)
        WHERE parcel_code = ${lp.parcelCode}
      `);
    });
  }

  console.log(
    `✓ Pha E (PostGIS Land Parcels) hoàn tất: ${SEED_LAND_PARCELS.length} thửa đất đồng bộ geom Point + boundary Polygon(4326)`
  );

  // =========================================================================
  // PHA F: Lớp dữ liệu không gian tham chiếu PostGIS (gis_reference_features)
  // 5 lớp (ROAD, WATER, TOURISM, AMENITY, TERRAIN_ZONE) phủ 7 vùng địa lý
  // =========================================================================
  interface SeedGisRefFeature {
    featureCode: string;
    layerType: GisLayerType;
    regionCode: string;
    name: string;
    category: string;
    wkt: string;
    metadataJson?: Record<string, unknown>;
  }

  const SEED_GIS_REFERENCE_FEATURES: SeedGisRefFeature[] = [
    // ----------------------- VN-BAVI (17 features) -----------------------
    {
      featureCode: 'GIS-VN-BAVI-ROAD-01',
      layerType: GisLayerType.ROAD,
      regionCode: 'VN-BAVI',
      name: 'Tỉnh lộ 414 (Sơn Tây — VQG Ba Vì)',
      category: 'provincial_road',
      wkt: 'LINESTRING(105.3450 21.1120, 105.3678 21.0838, 105.3852 21.0696, 105.3980 21.0550)',
    },
    {
      featureCode: 'GIS-VN-BAVI-ROAD-02',
      layerType: GisLayerType.ROAD,
      regionCode: 'VN-BAVI',
      name: 'Trục Yên Bài — Ba Trại',
      category: 'collector_road',
      wkt: 'LINESTRING(105.3475 21.0920, 105.3670 21.0830, 105.4015 21.1045)',
    },
    {
      featureCode: 'GIS-VN-BAVI-ROAD-03',
      layerType: GisLayerType.ROAD,
      regionCode: 'VN-BAVI',
      name: 'Đường Tản Lĩnh — Hồ Suối Hai',
      category: 'local_access_road',
      wkt: 'LINESTRING(105.3880 21.1140, 105.4010 21.1050, 105.4150 21.0920)',
    },
    {
      featureCode: 'GIS-VN-BAVI-WATER-01',
      layerType: GisLayerType.WATER,
      regionCode: 'VN-BAVI',
      name: 'Hồ Suối Hai',
      category: 'lake',
      wkt: 'POLYGON((105.3960 21.1000, 105.4080 21.1000, 105.4080 21.1100, 105.3960 21.1100, 105.3960 21.1000))',
    },
    {
      featureCode: 'GIS-VN-BAVI-WATER-02',
      layerType: GisLayerType.WATER,
      regionCode: 'VN-BAVI',
      name: 'Suối Yên Bài',
      category: 'stream',
      wkt: 'LINESTRING(105.3640 21.0865, 105.3700 21.0815, 105.3790 21.0740)',
    },
    {
      featureCode: 'GIS-VN-BAVI-TOUR-01',
      layerType: GisLayerType.TOURISM,
      regionCode: 'VN-BAVI',
      name: 'Vườn Quốc gia Ba Vì',
      category: 'national_park',
      wkt: 'POINT(105.3635 21.0660)',
    },
    {
      featureCode: 'GIS-VN-BAVI-TOUR-02',
      layerType: GisLayerType.TOURISM,
      regionCode: 'VN-BAVI',
      name: 'Khu du lịch Khoang Xanh — Suối Tiên',
      category: 'eco_tourism',
      wkt: 'POINT(105.3780 21.0790)',
    },
    {
      featureCode: 'GIS-VN-BAVI-TOUR-03',
      layerType: GisLayerType.TOURISM,
      regionCode: 'VN-BAVI',
      name: 'Làng Văn hóa Du lịch Đồng Mô',
      category: 'cultural_resort',
      wkt: 'POINT(105.4060 21.0885)',
    },
    {
      featureCode: 'GIS-VN-BAVI-AMEN-01',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-BAVI',
      name: 'Chợ trung tâm xã Yên Bài',
      category: 'market',
      wkt: 'POINT(105.3695 21.0852)',
    },
    {
      featureCode: 'GIS-VN-BAVI-AMEN-02',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-BAVI',
      name: 'Trạm Y tế xã Yên Bài',
      category: 'clinic',
      wkt: 'POINT(105.3648 21.0820)',
    },
    {
      featureCode: 'GIS-VN-BAVI-AMEN-03',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-BAVI',
      name: 'Tổ hợp Café & Ẩm thực Đồi Thông Yên Bài',
      category: 'cafe_dining',
      wkt: 'POINT(105.3720 21.0810)',
    },
    {
      featureCode: 'GIS-VN-BAVI-AMEN-04',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-BAVI',
      name: 'Chợ nông sản Vân Hòa',
      category: 'market',
      wkt: 'POINT(105.3870 21.0710)',
    },
    {
      featureCode: 'GIS-VN-BAVI-AMEN-05',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-BAVI',
      name: 'Cửa hàng tiện ích Tản Lĩnh',
      category: 'convenience',
      wkt: 'POINT(105.3995 21.1025)',
    },
    {
      featureCode: 'GIS-VN-BAVI-AMEN-06',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-BAVI',
      name: 'Trạm xăng & Dịch vụ Ba Trại',
      category: 'fuel_service',
      wkt: 'POINT(105.3525 21.0935)',
    },
    {
      featureCode: 'GIS-VN-BAVI-TERR-01',
      layerType: GisLayerType.TERRAIN_ZONE,
      regionCode: 'VN-BAVI',
      name: 'Vùng đồi thoải Yên Bài — Vân Hòa',
      category: 'upland_bench',
      wkt: 'POLYGON((105.3550 21.0450, 105.3940 21.0450, 105.3940 21.0950, 105.3550 21.0950, 105.3550 21.0450))',
      metadataJson: {
        elevationM: 222.0,
        slopeDeg: 9.2,
        aspectDeg: 158,
        ndvi: 0.72,
        mndwi: -0.27,
        floodRiskIndex: 0.05,
        distPowerBaselineM: 85,
      },
    },
    {
      featureCode: 'GIS-VN-BAVI-TERR-02',
      layerType: GisLayerType.TERRAIN_ZONE,
      regionCode: 'VN-BAVI',
      name: 'Vùng thung lũng Suối Hai — Tản Lĩnh',
      category: 'lake_basin',
      wkt: 'POLYGON((105.3940 21.0850, 105.4300 21.0850, 105.4300 21.1280, 105.3940 21.1280, 105.3940 21.0850))',
      metadataJson: {
        elevationM: 132.0,
        slopeDeg: 5.5,
        aspectDeg: 175,
        ndvi: 0.64,
        mndwi: 0.06,
        floodRiskIndex: 0.16,
        distPowerBaselineM: 65,
      },
    },
    {
      featureCode: 'GIS-VN-BAVI-TERR-03',
      layerType: GisLayerType.TERRAIN_ZONE,
      regionCode: 'VN-BAVI',
      name: 'Vùng sườn tây đồi chè Ba Trại',
      category: 'foothill_slope',
      wkt: 'POLYGON((105.3200 21.0820, 105.3550 21.0820, 105.3550 21.1250, 105.3200 21.1250, 105.3200 21.0820))',
      metadataJson: {
        elevationM: 195.0,
        slopeDeg: 13.8,
        aspectDeg: 138,
        ndvi: 0.69,
        mndwi: -0.22,
        floodRiskIndex: 0.07,
        distPowerBaselineM: 195,
      },
    },

    // ----------------------- VN-SOCSON (17 features) -----------------------
    {
      featureCode: 'GIS-VN-SOCSON-ROAD-01',
      layerType: GisLayerType.ROAD,
      regionCode: 'VN-SOCSON',
      name: 'Tỉnh lộ 35 (Minh Phú — Nam Sơn)',
      category: 'provincial_road',
      wkt: 'LINESTRING(105.7750 21.2680, 105.7928 21.2818, 105.8122 21.3052)',
    },
    {
      featureCode: 'GIS-VN-SOCSON-ROAD-02',
      layerType: GisLayerType.ROAD,
      regionCode: 'VN-SOCSON',
      name: 'Đường ven hồ Đồng Đò — Minh Trí',
      category: 'collector_road',
      wkt: 'LINESTRING(105.7720 21.2980, 105.7815 21.2960, 105.7940 21.2840)',
    },
    {
      featureCode: 'GIS-VN-SOCSON-ROAD-03',
      layerType: GisLayerType.ROAD,
      regionCode: 'VN-SOCSON',
      name: 'Trục Hiền Ninh — Quốc lộ 2',
      category: 'national_connector',
      wkt: 'LINESTRING(105.8120 21.2580, 105.8242 21.2642, 105.8380 21.2720)',
    },
    {
      featureCode: 'GIS-VN-SOCSON-WATER-01',
      layerType: GisLayerType.WATER,
      regionCode: 'VN-SOCSON',
      name: 'Hồ Đồng Đò',
      category: 'lake',
      wkt: 'POLYGON((105.7770 21.2930, 105.7845 21.2930, 105.7845 21.2995, 105.7770 21.2995, 105.7770 21.2930))',
    },
    {
      featureCode: 'GIS-VN-SOCSON-WATER-02',
      layerType: GisLayerType.WATER,
      regionCode: 'VN-SOCSON',
      name: 'Hồ Hàm Lợn (Núi Bầu)',
      category: 'lake',
      wkt: 'POLYGON((105.8050 21.3010, 105.8110 21.3010, 105.8110 21.3050, 105.8050 21.3050, 105.8050 21.3010))',
    },
    {
      featureCode: 'GIS-VN-SOCSON-TOUR-01',
      layerType: GisLayerType.TOURISM,
      regionCode: 'VN-SOCSON',
      name: 'Việt Phủ Thành Chương',
      category: 'cultural_landmark',
      wkt: 'POINT(105.8190 21.2695)',
    },
    {
      featureCode: 'GIS-VN-SOCSON-TOUR-02',
      layerType: GisLayerType.TOURISM,
      regionCode: 'VN-SOCSON',
      name: 'Đỉnh Hàm Lợn — Khu cắm trại rừng thông',
      category: 'eco_tourism',
      wkt: 'POINT(105.8090 21.3080)',
    },
    {
      featureCode: 'GIS-VN-SOCSON-TOUR-03',
      layerType: GisLayerType.TOURISM,
      regionCode: 'VN-SOCSON',
      name: 'Quần thể Đền Gióng — Chùa Non Nước',
      category: 'heritage_site',
      wkt: 'POINT(105.8290 21.2890)',
    },
    {
      featureCode: 'GIS-VN-SOCSON-AMEN-01',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-SOCSON',
      name: 'Chợ Minh Phú',
      category: 'market',
      wkt: 'POINT(105.7945 21.2802)',
    },
    {
      featureCode: 'GIS-VN-SOCSON-AMEN-02',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-SOCSON',
      name: 'Trạm Y tế Minh Phú',
      category: 'clinic',
      wkt: 'POINT(105.7895 21.2835)',
    },
    {
      featureCode: 'GIS-VN-SOCSON-AMEN-03',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-SOCSON',
      name: 'Café Rừng Thông Minh Phú',
      category: 'cafe_dining',
      wkt: 'POINT(105.7960 21.2855)',
    },
    {
      featureCode: 'GIS-VN-SOCSON-AMEN-04',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-SOCSON',
      name: 'Bến thuyền & Dịch vụ Đồng Đò',
      category: 'recreation',
      wkt: 'POINT(105.7830 21.2950)',
    },
    {
      featureCode: 'GIS-VN-SOCSON-AMEN-05',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-SOCSON',
      name: 'Siêu thị mini Hiền Ninh',
      category: 'convenience',
      wkt: 'POINT(105.8225 21.2655)',
    },
    {
      featureCode: 'GIS-VN-SOCSON-AMEN-06',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-SOCSON',
      name: 'Trạm xăng Nam Sơn',
      category: 'fuel_service',
      wkt: 'POINT(105.8140 21.3020)',
    },
    {
      featureCode: 'GIS-VN-SOCSON-TERR-01',
      layerType: GisLayerType.TERRAIN_ZONE,
      regionCode: 'VN-SOCSON',
      name: 'Vùng rừng thông Minh Phú — Đồng Đò',
      category: 'pine_hill',
      wkt: 'POLYGON((105.7650 21.2720, 105.8030 21.2720, 105.8030 21.3100, 105.7650 21.3100, 105.7650 21.2720))',
      metadataJson: {
        elevationM: 135.0,
        slopeDeg: 7.4,
        aspectDeg: 172,
        ndvi: 0.71,
        mndwi: -0.12,
        floodRiskIndex: 0.09,
        distPowerBaselineM: 88,
      },
    },
    {
      featureCode: 'GIS-VN-SOCSON-TERR-02',
      layerType: GisLayerType.TERRAIN_ZONE,
      regionCode: 'VN-SOCSON',
      name: 'Vùng sườn núi Hàm Lợn — Nam Sơn',
      category: 'mountain_ridge',
      wkt: 'POLYGON((105.8030 21.2880, 105.8380 21.2880, 105.8380 21.3250, 105.8030 21.3250, 105.8030 21.2880))',
      metadataJson: {
        elevationM: 188.0,
        slopeDeg: 13.5,
        aspectDeg: 152,
        ndvi: 0.76,
        mndwi: -0.24,
        floodRiskIndex: 0.06,
        distPowerBaselineM: 185,
      },
    },
    {
      featureCode: 'GIS-VN-SOCSON-TERR-03',
      layerType: GisLayerType.TERRAIN_ZONE,
      regionCode: 'VN-SOCSON',
      name: 'Vùng bãi bằng Hiền Ninh',
      category: 'flat_terrace',
      wkt: 'POLYGON((105.8030 21.2480, 105.8420 21.2480, 105.8420 21.2880, 105.8030 21.2880, 105.8030 21.2480))',
      metadataJson: {
        elevationM: 78.0,
        slopeDeg: 3.4,
        aspectDeg: 180,
        ndvi: 0.56,
        mndwi: -0.18,
        floodRiskIndex: 0.09,
        distPowerBaselineM: 40,
      },
    },

    // ----------------------- VN-LUONGSON (15 features) -----------------------
    {
      featureCode: 'GIS-VN-LUONGSON-ROAD-01',
      layerType: GisLayerType.ROAD,
      regionCode: 'VN-LUONGSON',
      name: 'Quốc lộ 6 (Xuân Mai — Lương Sơn)',
      category: 'national_highway',
      wkt: 'LINESTRING(105.5120 20.8990, 105.5320 20.8848, 105.5520 20.8705)',
    },
    {
      featureCode: 'GIS-VN-LUONGSON-ROAD-02',
      layerType: GisLayerType.ROAD,
      regionCode: 'VN-LUONGSON',
      name: 'Trục Nhuận Trạch — Cư Yên',
      category: 'collector_road',
      wkt: 'LINESTRING(105.5250 20.8890, 105.5318 20.8840, 105.5485 20.8720)',
    },
    {
      featureCode: 'GIS-VN-LUONGSON-ROAD-03',
      layerType: GisLayerType.ROAD,
      regionCode: 'VN-LUONGSON',
      name: 'Đường liên xã Hòa Sơn',
      category: 'local_access_road',
      wkt: 'LINESTRING(105.5150 20.8920, 105.5210 20.8975, 105.5310 20.9030)',
    },
    {
      featureCode: 'GIS-VN-LUONGSON-WATER-01',
      layerType: GisLayerType.WATER,
      regionCode: 'VN-LUONGSON',
      name: 'Hồ Cư Yên',
      category: 'lake',
      wkt: 'POLYGON((105.5445 20.8690, 105.5515 20.8690, 105.5515 20.8738, 105.5445 20.8738, 105.5445 20.8690))',
    },
    {
      featureCode: 'GIS-VN-LUONGSON-WATER-02',
      layerType: GisLayerType.WATER,
      regionCode: 'VN-LUONGSON',
      name: 'Suối Ngọc Vua Bà',
      category: 'stream',
      wkt: 'LINESTRING(105.5260 20.8810, 105.5350 20.8780, 105.5430 20.8740)',
    },
    {
      featureCode: 'GIS-VN-LUONGSON-TOUR-01',
      layerType: GisLayerType.TOURISM,
      regionCode: 'VN-LUONGSON',
      name: 'Khu nghỉ dưỡng Legacy Hill Lương Sơn',
      category: 'resort_cluster',
      wkt: 'POINT(105.5370 20.8805)',
    },
    {
      featureCode: 'GIS-VN-LUONGSON-TOUR-02',
      layerType: GisLayerType.TOURISM,
      regionCode: 'VN-LUONGSON',
      name: 'Di tích Hang Chổ — Lương Sơn',
      category: 'heritage_site',
      wkt: 'POINT(105.5240 20.8915)',
    },
    {
      featureCode: 'GIS-VN-LUONGSON-TOUR-03',
      layerType: GisLayerType.TOURISM,
      regionCode: 'VN-LUONGSON',
      name: 'Sunset Villas & Resort Hòa Bình',
      category: 'eco_resort',
      wkt: 'POINT(105.5450 20.8755)',
    },
    {
      featureCode: 'GIS-VN-LUONGSON-AMEN-01',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-LUONGSON',
      name: 'Chợ thị trấn Lương Sơn',
      category: 'market',
      wkt: 'POINT(105.5290 20.8860)',
    },
    {
      featureCode: 'GIS-VN-LUONGSON-AMEN-02',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-LUONGSON',
      name: 'Trung tâm Y tế huyện Lương Sơn',
      category: 'clinic',
      wkt: 'POINT(105.5340 20.8875)',
    },
    {
      featureCode: 'GIS-VN-LUONGSON-AMEN-03',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-LUONGSON',
      name: 'Nhà hàng đặc sản Mường Nhuận Trạch',
      category: 'cafe_dining',
      wkt: 'POINT(105.5335 20.8825)',
    },
    {
      featureCode: 'GIS-VN-LUONGSON-AMEN-04',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-LUONGSON',
      name: 'Siêu thị tiện ích Cư Yên',
      category: 'convenience',
      wkt: 'POINT(105.5465 20.8730)',
    },
    {
      featureCode: 'GIS-VN-LUONGSON-AMEN-05',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-LUONGSON',
      name: 'Trạm xăng QL6 Hòa Sơn',
      category: 'fuel_service',
      wkt: 'POINT(105.5220 20.8940)',
    },
    {
      featureCode: 'GIS-VN-LUONGSON-TERR-01',
      layerType: GisLayerType.TERRAIN_ZONE,
      regionCode: 'VN-LUONGSON',
      name: 'Vùng đồi thung lũng Nhuận Trạch — Cư Yên',
      category: 'valley_bench',
      wkt: 'POLYGON((105.5240 20.8550, 105.5700 20.8550, 105.5700 20.8950, 105.5240 20.8950, 105.5240 20.8550))',
      metadataJson: {
        elevationM: 175.0,
        slopeDeg: 9.8,
        aspectDeg: 154,
        ndvi: 0.70,
        mndwi: -0.19,
        floodRiskIndex: 0.07,
        distPowerBaselineM: 120,
      },
    },
    {
      featureCode: 'GIS-VN-LUONGSON-TERR-02',
      layerType: GisLayerType.TERRAIN_ZONE,
      regionCode: 'VN-LUONGSON',
      name: 'Vùng sườn đá vôi Hòa Sơn',
      category: 'karst_slope',
      wkt: 'POLYGON((105.5000 20.8850, 105.5320 20.8850, 105.5320 20.9200, 105.5000 20.9200, 105.5000 20.8850))',
      metadataJson: {
        elevationM: 242.0,
        slopeDeg: 19.2,
        aspectDeg: 122,
        ndvi: 0.62,
        mndwi: -0.33,
        floodRiskIndex: 0.03,
        distPowerBaselineM: 380,
      },
    },

    // ----------------------- VN-DALAT (17 features) -----------------------
    {
      featureCode: 'GIS-VN-DALAT-ROAD-01',
      layerType: GisLayerType.ROAD,
      regionCode: 'VN-DALAT',
      name: 'Quốc lộ 20 (Trại Mát — Xuân Thọ — Cầu Đất)',
      category: 'national_highway',
      wkt: 'LINESTRING(108.4750 11.9300, 108.4924 11.9378, 108.5085 11.8948)',
    },
    {
      featureCode: 'GIS-VN-DALAT-ROAD-02',
      layerType: GisLayerType.ROAD,
      regionCode: 'VN-DALAT',
      name: 'Tỉnh lộ 725 (Đèo Tà Nung)',
      category: 'provincial_road',
      wkt: 'LINESTRING(108.3820 11.9080, 108.3920 11.9125, 108.4150 11.9220)',
    },
    {
      featureCode: 'GIS-VN-DALAT-ROAD-03',
      layerType: GisLayerType.ROAD,
      regionCode: 'VN-DALAT',
      name: 'Đường Tự Phước — Trại Mát',
      category: 'collector_road',
      wkt: 'LINESTRING(108.4680 11.9340, 108.4810 11.9280, 108.4940 11.9385)',
    },
    {
      featureCode: 'GIS-VN-DALAT-WATER-01',
      layerType: GisLayerType.WATER,
      regionCode: 'VN-DALAT',
      name: 'Hồ Tuyền Lâm',
      category: 'lake',
      wkt: 'POLYGON((108.4250 11.8920, 108.4420 11.8920, 108.4420 11.9050, 108.4250 11.9050, 108.4250 11.8920))',
    },
    {
      featureCode: 'GIS-VN-DALAT-WATER-02',
      layerType: GisLayerType.WATER,
      regionCode: 'VN-DALAT',
      name: 'Suối Cam Ly — Tà Nung',
      category: 'stream',
      wkt: 'LINESTRING(108.3890 11.9100, 108.3945 11.9140, 108.4040 11.9185)',
    },
    {
      featureCode: 'GIS-VN-DALAT-TOUR-01',
      layerType: GisLayerType.TOURISM,
      regionCode: 'VN-DALAT',
      name: 'Đồi chè Cầu Đất Farm & Săn mây',
      category: 'scenic_landmark',
      wkt: 'POINT(108.5110 11.8915)',
    },
    {
      featureCode: 'GIS-VN-DALAT-TOUR-02',
      layerType: GisLayerType.TOURISM,
      regionCode: 'VN-DALAT',
      name: 'Chùa Linh Phước — Ga Trại Mát',
      category: 'heritage_site',
      wkt: 'POINT(108.4830 11.9335)',
    },
    {
      featureCode: 'GIS-VN-DALAT-TOUR-03',
      layerType: GisLayerType.TOURISM,
      regionCode: 'VN-DALAT',
      name: 'Tổ hợp Café Mê Linh — Rừng thông Tà Nung',
      category: 'eco_tourism',
      wkt: 'POINT(108.3950 11.9150)',
    },
    {
      featureCode: 'GIS-VN-DALAT-AMEN-01',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-DALAT',
      name: 'Chợ Xuân Trường (Cầu Đất)',
      category: 'market',
      wkt: 'POINT(108.5065 11.8960)',
    },
    {
      featureCode: 'GIS-VN-DALAT-AMEN-02',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-DALAT',
      name: 'Trạm Y tế Xuân Trường',
      category: 'clinic',
      wkt: 'POINT(108.5100 11.8975)',
    },
    {
      featureCode: 'GIS-VN-DALAT-AMEN-03',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-DALAT',
      name: 'Café Tầm nhìn Đồi Thông Xuân Thọ',
      category: 'cafe_dining',
      wkt: 'POINT(108.4935 11.9365)',
    },
    {
      featureCode: 'GIS-VN-DALAT-AMEN-04',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-DALAT',
      name: 'Chợ Trại Mát Phường 11',
      category: 'market',
      wkt: 'POINT(108.4810 11.9320)',
    },
    {
      featureCode: 'GIS-VN-DALAT-AMEN-05',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-DALAT',
      name: 'Cửa hàng nông sản Tà Nung',
      category: 'convenience',
      wkt: 'POINT(108.3935 11.9110)',
    },
    {
      featureCode: 'GIS-VN-DALAT-AMEN-06',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-DALAT',
      name: 'Trạm xăng QL20 Xuân Thọ',
      category: 'fuel_service',
      wkt: 'POINT(108.4960 11.9340)',
    },
    {
      featureCode: 'GIS-VN-DALAT-TERR-01',
      layerType: GisLayerType.TERRAIN_ZONE,
      regionCode: 'VN-DALAT',
      name: 'Cao nguyên Xuân Trường — Xuân Thọ',
      category: 'highland_plateau',
      wkt: 'POLYGON((108.4850 11.8800, 108.5300 11.8800, 108.5300 11.9500, 108.4850 11.9500, 108.4850 11.8800))',
      metadataJson: {
        elevationM: 1515.0,
        slopeDeg: 9.0,
        aspectDeg: 160,
        ndvi: 0.74,
        mndwi: -0.26,
        floodRiskIndex: 0.04,
        distPowerBaselineM: 80,
      },
    },
    {
      featureCode: 'GIS-VN-DALAT-TERR-02',
      layerType: GisLayerType.TERRAIN_ZONE,
      regionCode: 'VN-DALAT',
      name: 'Rừng thông sườn đồi Tà Nung',
      category: 'pine_valley',
      wkt: 'POLYGON((108.3700 11.8950, 108.4200 11.8950, 108.4200 11.9350, 108.3700 11.9350, 108.3700 11.8950))',
      metadataJson: {
        elevationM: 1395.0,
        slopeDeg: 12.6,
        aspectDeg: 170,
        ndvi: 0.79,
        mndwi: -0.25,
        floodRiskIndex: 0.05,
        distPowerBaselineM: 140,
      },
    },
    {
      featureCode: 'GIS-VN-DALAT-TERR-03',
      layerType: GisLayerType.TERRAIN_ZONE,
      regionCode: 'VN-DALAT',
      name: 'Đèo sương dốc cao Trại Mát',
      category: 'steep_ridge',
      wkt: 'POLYGON((108.4600 11.9150, 108.4850 11.9150, 108.4850 11.9450, 108.4600 11.9450, 108.4600 11.9150))',
      metadataJson: {
        elevationM: 1580.0,
        slopeDeg: 23.5,
        aspectDeg: 112,
        ndvi: 0.74,
        mndwi: -0.32,
        floodRiskIndex: 0.03,
        distPowerBaselineM: 480,
      },
    },

    // ----------------------- VN-BAOLOC (15 features) -----------------------
    {
      featureCode: 'GIS-VN-BAOLOC-ROAD-01',
      layerType: GisLayerType.ROAD,
      regionCode: 'VN-BAOLOC',
      name: 'Đường Lý Thái Tổ (Bảo Lộc — Đambri)',
      category: 'provincial_road',
      wkt: 'LINESTRING(107.7400 11.5760, 107.7585 11.5944, 107.7720 11.6080)',
    },
    {
      featureCode: 'GIS-VN-BAOLOC-ROAD-02',
      layerType: GisLayerType.ROAD,
      regionCode: 'VN-BAOLOC',
      name: 'Quốc lộ 20 (Đoạn Đại Lào — Bảo Lộc)',
      category: 'national_highway',
      wkt: 'LINESTRING(107.7780 11.5310, 107.7905 11.5398, 107.8040 11.5520)',
    },
    {
      featureCode: 'GIS-VN-BAOLOC-ROAD-03',
      layerType: GisLayerType.ROAD,
      regionCode: 'VN-BAOLOC',
      name: 'Trục liên xã Lộc Tân — Đồi chè',
      category: 'collector_road',
      wkt: 'LINESTRING(107.7340 11.5740, 107.7418 11.5788, 107.7560 11.5900)',
    },
    {
      featureCode: 'GIS-VN-BAOLOC-WATER-01',
      layerType: GisLayerType.WATER,
      regionCode: 'VN-BAOLOC',
      name: 'Hồ Ngọc Lộc Tân',
      category: 'lake',
      wkt: 'POLYGON((107.7375 11.5755, 107.7430 11.5755, 107.7430 11.5805, 107.7375 11.5805, 107.7375 11.5755))',
    },
    {
      featureCode: 'GIS-VN-BAOLOC-WATER-02',
      layerType: GisLayerType.WATER,
      regionCode: 'VN-BAOLOC',
      name: 'Suối Thác Đambri',
      category: 'stream',
      wkt: 'LINESTRING(107.7530 11.5910, 107.7595 11.5960, 107.7660 11.6010)',
    },
    {
      featureCode: 'GIS-VN-BAOLOC-TOUR-01',
      layerType: GisLayerType.TOURISM,
      regionCode: 'VN-BAOLOC',
      name: 'Khu du lịch Thác Đambri',
      category: 'waterfall_park',
      wkt: 'POINT(107.7535 11.6020)',
    },
    {
      featureCode: 'GIS-VN-BAOLOC-TOUR-02',
      layerType: GisLayerType.TOURISM,
      regionCode: 'VN-BAOLOC',
      name: 'Tu viện Bát Nhã — Đồi chè Tâm Châu',
      category: 'cultural_landmark',
      wkt: 'POINT(107.7610 11.5920)',
    },
    {
      featureCode: 'GIS-VN-BAOLOC-TOUR-03',
      layerType: GisLayerType.TOURISM,
      regionCode: 'VN-BAOLOC',
      name: 'Điểm săn mây Đồi Đại Lào',
      category: 'scenic_landmark',
      wkt: 'POINT(107.7860 11.5430)',
    },
    {
      featureCode: 'GIS-VN-BAOLOC-AMEN-01',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-BAOLOC',
      name: 'Chợ xã Đambri',
      category: 'market',
      wkt: 'POINT(107.7605 11.5955)',
    },
    {
      featureCode: 'GIS-VN-BAOLOC-AMEN-02',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-BAOLOC',
      name: 'Trạm Y tế Đambri',
      category: 'clinic',
      wkt: 'POINT(107.7560 11.5930)',
    },
    {
      featureCode: 'GIS-VN-BAOLOC-AMEN-03',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-BAOLOC',
      name: 'Café Đồi Chè Lộc Tân',
      category: 'cafe_dining',
      wkt: 'POINT(107.7435 11.5800)',
    },
    {
      featureCode: 'GIS-VN-BAOLOC-AMEN-04',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-BAOLOC',
      name: 'Chợ Đại Lào',
      category: 'market',
      wkt: 'POINT(107.7920 11.5410)',
    },
    {
      featureCode: 'GIS-VN-BAOLOC-AMEN-05',
      layerType: GisLayerType.AMENITY,
      regionCode: 'VN-BAOLOC',
      name: 'Trạm xăng & Dịch vụ Lộc Tân',
      category: 'fuel_service',
      wkt: 'POINT(107.7460 11.5765)',
    },
    {
      featureCode: 'GIS-VN-BAOLOC-TERR-01',
      layerType: GisLayerType.TERRAIN_ZONE,
      regionCode: 'VN-BAOLOC',
      name: 'Cao nguyên đồi chè Đambri — Lộc Tân',
      category: 'tea_plateau',
      wkt: 'POLYGON((107.7250 11.5650, 107.7800 11.5650, 107.7800 11.6150, 107.7250 11.6150, 107.7250 11.5650))',
      metadataJson: {
        elevationM: 850.0,
        slopeDeg: 7.9,
        aspectDeg: 168,
        ndvi: 0.74,
        mndwi: -0.10,
        floodRiskIndex: 0.09,
        distPowerBaselineM: 100,
      },
    },
    {
      featureCode: 'GIS-VN-BAOLOC-TERR-02',
      layerType: GisLayerType.TERRAIN_ZONE,
      regionCode: 'VN-BAOLOC',
      name: 'Vùng sườn đồi Đại Lào',
      category: 'hill_corridor',
      wkt: 'POLYGON((107.7700 11.5200, 107.8150 11.5200, 107.8150 11.5650, 107.7700 11.5650, 107.7700 11.5200))',
      metadataJson: {
        elevationM: 790.0,
        slopeDeg: 15.8,
        aspectDeg: 140,
        ndvi: 0.67,
        mndwi: -0.27,
        floodRiskIndex: 0.06,
        distPowerBaselineM: 280,
      },
    },

    // ----------------------- US-CATSKILLS (12 features) -----------------------
    {
      featureCode: 'GIS-US-CATSKILLS-ROAD-01',
      layerType: GisLayerType.ROAD,
      regionCode: 'US-CATSKILLS',
      name: 'NY State Route 97 Scenic Byway',
      category: 'state_highway',
      wkt: 'LINESTRING(-75.0700 41.7580, -75.0535 41.7688, -75.0250 41.7860)',
    },
    {
      featureCode: 'GIS-US-CATSKILLS-ROAD-02',
      layerType: GisLayerType.ROAD,
      regionCode: 'US-CATSKILLS',
      name: 'Old Route 17 / County Rd 149 (Livingston Manor — Andes)',
      category: 'collector_road',
      wkt: 'LINESTRING(-74.7900 41.8050, -74.7775 41.8165, -74.7835 42.1925)',
    },
    {
      featureCode: 'GIS-US-CATSKILLS-WATER-01',
      layerType: GisLayerType.WATER,
      regionCode: 'US-CATSKILLS',
      name: 'Upper Delaware River',
      category: 'river',
      wkt: 'LINESTRING(-75.0620 41.7620, -75.0565 41.7690, -75.0490 41.7780)',
    },
    {
      featureCode: 'GIS-US-CATSKILLS-WATER-02',
      layerType: GisLayerType.WATER,
      regionCode: 'US-CATSKILLS',
      name: 'Willowemoc Creek',
      category: 'stream',
      wkt: 'LINESTRING(-74.7840 41.8120, -74.7765 41.8170, -74.7690 41.8220)',
    },
    {
      featureCode: 'GIS-US-CATSKILLS-TOUR-01',
      layerType: GisLayerType.TOURISM,
      regionCode: 'US-CATSKILLS',
      name: 'Callicoon Creek Park & Farmers Market',
      category: 'scenic_landmark',
      wkt: 'POINT(-75.0595 41.7660)',
    },
    {
      featureCode: 'GIS-US-CATSKILLS-TOUR-02',
      layerType: GisLayerType.TOURISM,
      regionCode: 'US-CATSKILLS',
      name: 'Catskill Fly Fishing Center & Trailhead',
      category: 'eco_tourism',
      wkt: 'POINT(-74.7810 41.8190)',
    },
    {
      featureCode: 'GIS-US-CATSKILLS-AMEN-01',
      layerType: GisLayerType.AMENITY,
      regionCode: 'US-CATSKILLS',
      name: 'Callicoon Village Market & Bakery',
      category: 'market',
      wkt: 'POINT(-75.0560 41.7675)',
    },
    {
      featureCode: 'GIS-US-CATSKILLS-AMEN-02',
      layerType: GisLayerType.AMENITY,
      regionCode: 'US-CATSKILLS',
      name: 'Callicoon Medical & Pharmacy',
      category: 'clinic',
      wkt: 'POINT(-75.0510 41.7705)',
    },
    {
      featureCode: 'GIS-US-CATSKILLS-AMEN-03',
      layerType: GisLayerType.AMENITY,
      regionCode: 'US-CATSKILLS',
      name: 'Livingston Manor Main Street Shops',
      category: 'convenience',
      wkt: 'POINT(-74.7760 41.8145)',
    },
    {
      featureCode: 'GIS-US-CATSKILLS-AMEN-04',
      layerType: GisLayerType.AMENITY,
      regionCode: 'US-CATSKILLS',
      name: 'Andes General Store & Cafe',
      category: 'cafe_dining',
      wkt: 'POINT(-74.7820 42.1905)',
    },
    {
      featureCode: 'GIS-US-CATSKILLS-TERR-01',
      layerType: GisLayerType.TERRAIN_ZONE,
      regionCode: 'US-CATSKILLS',
      name: 'Sullivan County Hemlock Uplands',
      category: 'forest_bench',
      wkt: 'POLYGON((-75.1200 41.7200, -74.7000 41.7200, -74.7000 41.9000, -75.1200 41.9000, -75.1200 41.7200))',
      metadataJson: {
        elevationM: 475.0,
        slopeDeg: 9.6,
        aspectDeg: 160,
        ndvi: 0.74,
        mndwi: -0.20,
        floodRiskIndex: 0.06,
        distPowerBaselineM: 115,
      },
    },
    {
      featureCode: 'GIS-US-CATSKILLS-TERR-02',
      layerType: GisLayerType.TERRAIN_ZONE,
      regionCode: 'US-CATSKILLS',
      name: 'Delaware High Watershed Plateau',
      category: 'watershed_upland',
      wkt: 'POLYGON((-74.9000 42.1000, -74.6800 42.1000, -74.6800 42.2600, -74.9000 42.2600, -74.9000 42.1000))',
      metadataJson: {
        elevationM: 615.0,
        slopeDeg: 12.2,
        aspectDeg: 172,
        ndvi: 0.74,
        mndwi: -0.28,
        floodRiskIndex: 0.04,
        distPowerBaselineM: 190,
      },
    },

    // ----------------------- US-HUDSON (12 features) -----------------------
    {
      featureCode: 'GIS-US-HUDSON-ROAD-01',
      layerType: GisLayerType.ROAD,
      regionCode: 'US-HUDSON',
      name: 'US Route 9W (Saugerties — Rhinebeck)',
      category: 'national_highway',
      wkt: 'LINESTRING(-73.9600 42.0850, -73.9506 42.0792, -73.9082 41.9318)',
    },
    {
      featureCode: 'GIS-US-HUDSON-ROAD-02',
      layerType: GisLayerType.ROAD,
      regionCode: 'US-HUDSON',
      name: 'NY State Route 212 (Woodstock — Saugerties)',
      category: 'state_highway',
      wkt: 'LINESTRING(-74.1300 42.0390, -74.1175 42.0428, -73.9550 42.0780)',
    },
    {
      featureCode: 'GIS-US-HUDSON-WATER-01',
      layerType: GisLayerType.WATER,
      regionCode: 'US-HUDSON',
      name: 'Hudson River Corridor',
      category: 'river',
      wkt: 'LINESTRING(-73.9380 42.0850, -73.9320 42.0100, -73.9280 41.9250)',
    },
    {
      featureCode: 'GIS-US-HUDSON-WATER-02',
      layerType: GisLayerType.WATER,
      regionCode: 'US-HUDSON',
      name: 'Esopus Creek',
      category: 'stream',
      wkt: 'LINESTRING(-74.1220 42.0405, -74.0500 42.0560, -73.9540 42.0770)',
    },
    {
      featureCode: 'GIS-US-HUDSON-TOUR-01',
      layerType: GisLayerType.TOURISM,
      regionCode: 'US-HUDSON',
      name: 'Opus 40 Environmental Sculpture Park',
      category: 'cultural_landmark',
      wkt: 'POINT(-74.0220 42.0580)',
    },
    {
      featureCode: 'GIS-US-HUDSON-TOUR-02',
      layerType: GisLayerType.TOURISM,
      regionCode: 'US-HUDSON',
      name: 'Overlook Mountain Wild Forest Trailhead',
      category: 'eco_tourism',
      wkt: 'POINT(-74.1110 42.0560)',
    },
    {
      featureCode: 'GIS-US-HUDSON-AMEN-01',
      layerType: GisLayerType.AMENITY,
      regionCode: 'US-HUDSON',
      name: 'Saugerties Village Grocery & Cafe',
      category: 'market',
      wkt: 'POINT(-73.9495 42.0775)',
    },
    {
      featureCode: 'GIS-US-HUDSON-AMEN-02',
      layerType: GisLayerType.AMENITY,
      regionCode: 'US-HUDSON',
      name: 'Rhinebeck Village Dining & Health Clinic',
      category: 'clinic',
      wkt: 'POINT(-73.9105 41.9300)',
    },
    {
      featureCode: 'GIS-US-HUDSON-AMEN-03',
      layerType: GisLayerType.AMENITY,
      regionCode: 'US-HUDSON',
      name: 'Woodstock Tinker Street Market',
      category: 'market',
      wkt: 'POINT(-74.1160 42.0410)',
    },
    {
      featureCode: 'GIS-US-HUDSON-AMEN-04',
      layerType: GisLayerType.AMENITY,
      regionCode: 'US-HUDSON',
      name: 'Hudson Valley Organic Bakery',
      category: 'cafe_dining',
      wkt: 'POINT(-73.9065 41.9330)',
    },
    {
      featureCode: 'GIS-US-HUDSON-TERR-01',
      layerType: GisLayerType.TERRAIN_ZONE,
      regionCode: 'US-HUDSON',
      name: 'Hudson Valley Meadow & Quarry Shelf',
      category: 'valley_shelf',
      wkt: 'POLYGON((-74.0200 41.9000, -73.8600 41.9000, -73.8600 42.1200, -74.0200 42.1200, -74.0200 41.9000))',
      metadataJson: {
        elevationM: 150.0,
        slopeDeg: 5.5,
        aspectDeg: 168,
        ndvi: 0.67,
        mndwi: -0.21,
        floodRiskIndex: 0.05,
        distPowerBaselineM: 58,
      },
    },
    {
      featureCode: 'GIS-US-HUDSON-TERR-02',
      layerType: GisLayerType.TERRAIN_ZONE,
      regionCode: 'US-HUDSON',
      name: 'Woodstock Maple Foothills',
      category: 'forest_slope',
      wkt: 'POLYGON((-74.1800 42.0000, -74.0200 42.0000, -74.0200 42.1000, -74.1800 42.1000, -74.1800 42.0000))',
      metadataJson: {
        elevationM: 295.0,
        slopeDeg: 9.7,
        aspectDeg: 150,
        ndvi: 0.78,
        mndwi: -0.27,
        floodRiskIndex: 0.05,
        distPowerBaselineM: 115,
      },
    },
  ];

  for (const feat of SEED_GIS_REFERENCE_FEATURES) {
    const featPayload = {
      layerType: feat.layerType,
      regionCode: feat.regionCode,
      name: feat.name,
      category: feat.category,
      metadataJson: (feat.metadataJson ?? {}) as Prisma.InputJsonValue,
    };

    await prisma.$transaction(async (tx) => {
      await tx.gisReferenceFeature.upsert({
        where: { featureCode: feat.featureCode },
        update: featPayload,
        create: {
          featureCode: feat.featureCode,
          ...featPayload,
        },
      });

      await tx.$executeRaw(Prisma.sql`
        UPDATE gis_reference_features
        SET geom = ST_SetSRID(ST_GeomFromText(${feat.wkt}), 4326)
        WHERE feature_code = ${feat.featureCode}
      `);
    });
  }

  console.log(
    `✓ Pha F (PostGIS Reference Layers) hoàn tất: ${SEED_GIS_REFERENCE_FEATURES.length} đối tượng không gian 5 lớp (ROAD, WATER, TOURISM, AMENITY, TERRAIN_ZONE) đồng bộ geom SRID 4326`
  );

  // ============================================================================
  // PHA G: CONTENT TRANSLATIONS (26 bản ghi song ngữ VI/EN đã duyệt cho 13 dự án VN)
  // ============================================================================
  const vnTranslationRecords = buildAllVnPortfolioTranslationRecords();
  for (const rec of vnTranslationRecords) {
    const sourceHash = computeContentSourceHash({
      title: rec.title,
      readableLocation: rec.readableLocation,
      pageModules: rec.pageModules,
    });
    const payloadJson = {
      title: rec.title,
      readableLocation: rec.readableLocation,
      pageModules: rec.pageModules,
    } as unknown as Prisma.InputJsonValue;

    await prisma.contentTranslation.upsert({
      where: {
        entityType_entitySlug_locale: {
          entityType: 'portfolio',
          entitySlug: rec.slug,
          locale: rec.locale,
        },
      },
      update: {
        sourceLocale: rec.sourceLocale,
        sourceHash,
        provider: 'manual',
        modelName: null,
        isVerified: true,
        payloadJson,
      },
      create: {
        entityType: 'portfolio',
        entitySlug: rec.slug,
        locale: rec.locale,
        sourceLocale: rec.sourceLocale,
        sourceHash,
        provider: 'manual',
        modelName: null,
        isVerified: true,
        payloadJson,
      },
    });
  }

  console.log(
    `✓ Pha G (Content Translations) hoàn tất: ${vnTranslationRecords.length} bản ghi song ngữ VI/EN đã duyệt (is_verified=true) cho 13 công trình Việt Nam`
  );
  console.log('🎉 Seed Idempotent 7 pha hoàn tất thành công!');
}

if (require.main === module) {
  runSeed()
    .catch((err) => {
      console.error('❌ Lỗi khi chạy seed:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
