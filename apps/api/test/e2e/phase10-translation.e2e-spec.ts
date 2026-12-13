import * as path from 'path';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { computeContentSourceHash } from '../../src/modules/translation/portable-text-translator.util';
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

describe('Phase 10A E2E — PostgreSQL ContentTranslation Cache & Offline Locale API', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const previousProvider = process.env.TRANSLATION_PROVIDER;
  const tempCachedSlug = 'shot-point';
  let createdTempCacheRow = false;

  beforeAll(async () => {
    // Force offline deterministic mode for CI/E2E verification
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
  });

  afterAll(async () => {
    if (createdTempCacheRow && prisma?.isConnected) {
      await prisma.contentTranslation.deleteMany({
        where: {
          entityType: 'portfolio',
          entitySlug: tempCachedSlug,
          locale: 'vi',
          provider: 'e2e-test-seed',
        },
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

  it('serves all 26 verified bilingual VN records from PostgreSQL even when TRANSLATION_PROVIDER=none', async () => {
    const count = await prisma.contentTranslation.count({
      where: { entityType: 'portfolio', isVerified: true, provider: 'manual' },
    });
    expect(count).toBeGreaterThanOrEqual(26);

    const resVi = await request(app.getHttpServer())
      .get('/api/v1/portfolio/vn-mang-diang-hotel-mang-den?locale=vi')
      .expect(200);

    expect(resVi.body.title).toBe('Măng Diang Hotel');
    expect(resVi.body.readableLocation).toBe('Măng Đen, Kon Tum');
    expect(Array.isArray(resVi.body.pageModules)).toBe(true);
    expect(resVi.body.pageModules.length).toBe(8);
    expect(resVi.body.translationMeta).toMatchObject({
      locale: 'vi',
      sourceLocale: 'vi',
      cached: true,
      provider: 'manual',
      isVerified: true,
      fallback: false,
    });

    const resEn = await request(app.getHttpServer())
      .get('/api/v1/portfolio/vn-mang-diang-hotel-mang-den?locale=en')
      .expect(200);

    expect(resEn.body.title).toBe('Mang Diang Hotel');
    expect(resEn.body.readableLocation).toBe('Mang Den, Kon Tum');
    expect(resEn.body.pageModules.length).toBe(8);
    expect(resEn.body.translationMeta).toMatchObject({
      locale: 'en',
      sourceLocale: 'vi',
      cached: true,
      provider: 'manual',
      isVerified: true,
      fallback: false,
    });
  });

  it('returns cached US translation from PostgreSQL in offline mode (TRANSLATION_PROVIDER=none)', async () => {
    const proj = await prisma.portfolioProject.findUnique({
      where: { slug: tempCachedSlug },
    });
    expect(proj).toBeTruthy();

    const existing = await prisma.contentTranslation.findUnique({
      where: {
        entityType_entitySlug_locale: {
          entityType: 'portfolio',
          entitySlug: tempCachedSlug,
          locale: 'vi',
        },
      },
    });

    if (!existing) {
      const sourceHash = computeContentSourceHash({
        title: proj!.title,
        readableLocation: proj!.location,
        pageModules: proj!.pageModulesJson,
      });

      await prisma.contentTranslation.create({
        data: {
          entityType: 'portfolio',
          entitySlug: tempCachedSlug,
          locale: 'vi',
          sourceLocale: 'en',
          sourceHash,
          provider: 'e2e-test-seed',
          modelName: null,
          isVerified: false,
          payloadJson: {
            strings: {
              Overview: 'Tổng quan dự án (Cache DB)',
            },
          },
        },
      });
      createdTempCacheRow = true;
    }

    const res = await request(app.getHttpServer())
      .get(`/api/v1/portfolio/${tempCachedSlug}?locale=vi`)
      .expect(200);

    expect(res.body.translationMeta.cached).toBe(true);
    expect(res.body.translationMeta.fallback).toBe(false);
    expect(res.body.translationMeta.queryMs).toBeLessThan(100);
  });

  it('validates locale enum strictly (400), guards 404 without calling translation, and keeps legacy endpoint backward-compatible', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/portfolio/dalewood-road?locale=fr')
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/v1/portfolio/non-existent-slug-phase10?locale=vi')
      .expect(404);

    const legacy = await request(app.getHttpServer())
      .get('/api/v1/portfolio/dalewood-road')
      .expect(200);
    expect(legacy.body.slug).toBe('dalewood-road');
    expect(legacy.body.translationMeta).toBeUndefined();

    const nativeEn = await request(app.getHttpServer())
      .get('/api/v1/portfolio/dalewood-road?locale=en')
      .expect(200);
    expect(nativeEn.body.translationMeta).toMatchObject({
      locale: 'en',
      sourceLocale: 'en',
      provider: 'native',
      fallback: false,
    });
  });
});
