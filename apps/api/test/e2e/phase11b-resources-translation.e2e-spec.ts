import * as path from 'path';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import {
  computeStringsSourceHash,
  extractDevelopmentTranslatableStrings,
  extractGuideTranslatableStrings,
  extractLandReportTranslatableStrings,
} from '../../src/modules/translation/portable-text-translator.util';
import { PrismaService } from '../../src/prisma/prisma.service';

if (!process.env.DATABASE_URL) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const fs = require('fs');
    const envPath = path.resolve(__dirname, '../../.env');
    if (fs.existsSync(envPath)) {
      const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
      for (const line of lines) {
        const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
        if (match && !process.env[match[1]]) {
          process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
        }
      }
    }
  } catch {
    // Ignore env fallback errors
  }
}

describe('Phase 11B E2E — Guides, Developments & LandReport 2-Way DB Cache Translation', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const previousProvider = process.env.TRANSLATION_PROVIDER;
  const seedProviderTag = 'e2e-phase11b-seed';

  let sampleGuideSlug = '';
  let sampleDevSlug = '';
  let sampleLandReportId = '';
  let sampleLandReportSlug = '';

  beforeAll(async () => {
    process.env.TRANSLATION_PROVIDER = 'none';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
        transformOptions: { enableImplicitConversion: true },
      })
    );
    await app.init();
    prisma = app.get(PrismaService);

    // Seed 1 deterministic cache row per resource entityType for offline DB-hit testing
    const guide = await prisma.guideArticle.findFirst({ orderBy: { publishedDate: 'desc' } });
    if (guide) {
      sampleGuideSlug = guide.slug;
      const guideStrings = extractGuideTranslatableStrings({
        title: guide.title,
        excerpt: guide.excerpt,
        contentBlocks: guide.contentBlocks,
      });
      const guideMap: Record<string, string> = {};
      guideStrings.forEach((s, idx) => {
        guideMap[s] = idx === 0 ? `[VI-E2E] ${guide.title}` : `[VI] ${s}`;
      });
      await prisma.contentTranslation.upsert({
        where: {
          entityType_entitySlug_locale: {
            entityType: 'guide',
            entitySlug: guide.slug,
            locale: 'vi',
          },
        },
        update: {
          sourceLocale: 'en',
          sourceHash: computeStringsSourceHash(guideStrings),
          provider: seedProviderTag,
          modelName: null,
          isVerified: true,
          payloadJson: {
            title: `[VI-E2E] ${guide.title}`,
            excerpt: guide.excerpt ? `[VI-E2E] ${guide.excerpt}` : undefined,
            strings: guideMap,
          },
        },
        create: {
          entityType: 'guide',
          entitySlug: guide.slug,
          locale: 'vi',
          sourceLocale: 'en',
          sourceHash: computeStringsSourceHash(guideStrings),
          provider: seedProviderTag,
          modelName: null,
          isVerified: true,
          payloadJson: {
            title: `[VI-E2E] ${guide.title}`,
            excerpt: guide.excerpt ? `[VI-E2E] ${guide.excerpt}` : undefined,
            strings: guideMap,
          },
        },
      });
    }

    const dev = await prisma.developmentOpportunity.findFirst({
      where: { isCustomHtml: false },
      orderBy: { slug: 'asc' },
    });
    if (dev) {
      sampleDevSlug = dev.slug;
      const devStrings = extractDevelopmentTranslatableStrings({
        title: dev.title,
        readableLocation: dev.readableLocation,
        summary: dev.summary,
        tabbedNav: dev.tabbedNavJson,
        pageModules: dev.pageModulesJson,
      });
      const devMap: Record<string, string> = {};
      devStrings.forEach((s) => {
        devMap[s] = `[VI] ${s}`;
      });
      await prisma.contentTranslation.upsert({
        where: {
          entityType_entitySlug_locale: {
            entityType: 'development',
            entitySlug: dev.slug,
            locale: 'vi',
          },
        },
        update: {
          sourceLocale: 'en',
          sourceHash: computeStringsSourceHash(devStrings),
          provider: seedProviderTag,
          modelName: null,
          isVerified: true,
          payloadJson: {
            title: `[VI-E2E] ${dev.title}`,
            readableLocation: `[VI] ${dev.readableLocation}`,
            strings: devMap,
          },
        },
        create: {
          entityType: 'development',
          entitySlug: dev.slug,
          locale: 'vi',
          sourceLocale: 'en',
          sourceHash: computeStringsSourceHash(devStrings),
          provider: seedProviderTag,
          modelName: null,
          isVerified: true,
          payloadJson: {
            title: `[VI-E2E] ${dev.title}`,
            readableLocation: `[VI] ${dev.readableLocation}`,
            strings: devMap,
          },
        },
      });
    }

    const landReport = await prisma.landReportArticle.findFirst({
      orderBy: { sortOrderLatest: 'desc' },
    });
    if (landReport) {
      sampleLandReportId = landReport.id;
      sampleLandReportSlug = landReport.slug;
      const lrStrings = extractLandReportTranslatableStrings({
        title: landReport.title,
        subtitle: landReport.subtitle,
        categoryLabel: landReport.categoryLabel,
        keyTakeaways: landReport.keyTakeaways,
        sections: landReport.sections,
      });
      const lrMap: Record<string, string> = {};
      lrStrings.forEach((s) => {
        lrMap[s] = `[VI] ${s}`;
      });
      await prisma.contentTranslation.upsert({
        where: {
          entityType_entitySlug_locale: {
            entityType: 'land_report',
            entitySlug: landReport.slug,
            locale: 'vi',
          },
        },
        update: {
          sourceLocale: 'en',
          sourceHash: computeStringsSourceHash(lrStrings),
          provider: seedProviderTag,
          modelName: null,
          isVerified: true,
          payloadJson: {
            title: `[VI-E2E] ${landReport.title}`,
            subtitle: `[VI-E2E] ${landReport.subtitle}`,
            categoryLabel: `[VI] ${landReport.categoryLabel}`,
            strings: lrMap,
          },
        },
        create: {
          entityType: 'land_report',
          entitySlug: landReport.slug,
          locale: 'vi',
          sourceLocale: 'en',
          sourceHash: computeStringsSourceHash(lrStrings),
          provider: seedProviderTag,
          modelName: null,
          isVerified: true,
          payloadJson: {
            title: `[VI-E2E] ${landReport.title}`,
            subtitle: `[VI-E2E] ${landReport.subtitle}`,
            categoryLabel: `[VI] ${landReport.categoryLabel}`,
            strings: lrMap,
          },
        },
      });
    }
  });

  afterAll(async () => {
    if (prisma?.isConnected) {
      await prisma.contentTranslation.deleteMany({
        where: { provider: seedProviderTag },
      });
    }
    if (previousProvider === undefined) {
      delete process.env.TRANSLATION_PROVIDER;
    } else {
      process.env.TRANSLATION_PROVIDER = previousProvider;
    }
    if (app) {
      await app.close();
    }
  });

  it('serves cached Vietnamese Guide detail & overlays list title even when TRANSLATION_PROVIDER=none', async () => {
    expect(sampleGuideSlug).toBeTruthy();

    const detailVi = await request(app.getHttpServer())
      .get(`/api/v1/guides/${sampleGuideSlug}?locale=vi`)
      .expect(200);
    expect(detailVi.body.title).toContain('[VI-E2E]');
    expect(detailVi.body.translationMeta).toMatchObject({
      locale: 'vi',
      cached: true,
      fallback: false,
    });

    const listVi = await request(app.getHttpServer())
      .get('/api/v1/guides?locale=vi&limit=20')
      .expect(200);
    const matched = listVi.body.items.find((g: any) => g.slug === sampleGuideSlug);
    if (matched) {
      expect(matched.title).toContain('[VI-E2E]');
    }

    // Backward compatible: omitting locale returns native English without translationMeta
    const detailRaw = await request(app.getHttpServer())
      .get(`/api/v1/guides/${sampleGuideSlug}`)
      .expect(200);
    expect(detailRaw.body.title).not.toContain('[VI-E2E]');
    expect(detailRaw.body.translationMeta).toBeUndefined();
  });

  it('serves cached Vietnamese Development detail & overlays list title offline', async () => {
    expect(sampleDevSlug).toBeTruthy();

    const detailVi = await request(app.getHttpServer())
      .get(`/api/v1/developments/${sampleDevSlug}?locale=vi`)
      .expect(200);
    expect(detailVi.body.title).toContain('[VI-E2E]');
    expect(detailVi.body.translationMeta).toMatchObject({
      locale: 'vi',
      cached: true,
      fallback: false,
    });

    const listVi = await request(app.getHttpServer())
      .get('/api/v1/developments?locale=vi')
      .expect(200);
    const matched = listVi.body.find((d: any) => d.slug === sampleDevSlug);
    expect(matched?.title).toContain('[VI-E2E]');
  });

  it('resolves LandReport by both slug AND UUID to the exact same canonical slug cache row', async () => {
    expect(sampleLandReportSlug).toBeTruthy();
    expect(sampleLandReportId).toBeTruthy();

    const bySlug = await request(app.getHttpServer())
      .get(`/api/v1/land-reports/${sampleLandReportSlug}?locale=vi`)
      .expect(200);
    const byId = await request(app.getHttpServer())
      .get(`/api/v1/land-reports/${sampleLandReportId}?locale=vi`)
      .expect(200);

    expect(bySlug.body.title).toContain('[VI-E2E]');
    expect(byId.body.title).toBe(bySlug.body.title);
    expect(bySlug.body.translationMeta.cached).toBe(true);
    expect(byId.body.translationMeta.cached).toBe(true);

    const listVi = await request(app.getHttpServer())
      .get('/api/v1/land-reports?locale=vi')
      .expect(200);
    const matched = listVi.body.find((a: any) => a.slug === sampleLandReportSlug);
    expect(matched?.title).toContain('[VI-E2E]');
  });

  it('rejects invalid locale with 400 and unknown slugs with 404 across all 3 resource APIs', async () => {
    await request(app.getHttpServer()).get('/api/v1/guides?locale=fr').expect(400);
    await request(app.getHttpServer()).get(`/api/v1/guides/${sampleGuideSlug}?locale=jp`).expect(400);
    await request(app.getHttpServer()).get('/api/v1/developments?locale=de').expect(400);
    await request(app.getHttpServer()).get(`/api/v1/developments/${sampleDevSlug}?locale=es`).expect(400);
    await request(app.getHttpServer()).get('/api/v1/land-reports?locale=ko').expect(400);
    await request(app.getHttpServer())
      .get(`/api/v1/land-reports/${sampleLandReportSlug}?locale=zh`)
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/v1/guides/nonexistent-guide-slug-xyz?locale=vi')
      .expect(404);
    await request(app.getHttpServer())
      .get('/api/v1/developments/nonexistent-dev-slug-xyz?locale=vi')
      .expect(404);
    await request(app.getHttpServer())
      .get('/api/v1/land-reports/nonexistent-lr-slug-xyz?locale=vi')
      .expect(404);
  });
});
