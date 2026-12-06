import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import * as vm from 'vm';
import * as ts from 'typescript';
import {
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

  for (const item of portfolioIndex.projects) {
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
    `✓ Pha B hoàn tất: ${portfolioIndex.projects.length} Portfolio, ${devIndex.developments.length} Developments, ${guidesIndex.categories.length} GuideCategories, ${guidesIndex.guides.length} Guides, ${lrArticles.length} LandReportArticles, ${lrNotes.length} LandReportNotes`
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
  console.log('🎉 Seed Idempotent 4 pha hoàn tất thành công!');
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
