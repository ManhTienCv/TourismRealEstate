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

describe('Phase 10B E2E — Admin Translations RBAC, Paired Editor, Safe PATCH & DELETE', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminToken: string;
  let clientToken: string;
  const previousProvider = process.env.TRANSLATION_PROVIDER;
  const testSlug = 'shot-point';
  let createdTestId: string | null = null;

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

    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@tie.vn', password: 'TieAdmin@2026!' })
      .expect(200);
    adminToken = adminLogin.body.accessToken;

    const clientLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'demo@tie.vn', password: 'TieDemo@2026!' })
      .expect(200);
    clientToken = clientLogin.body.accessToken;
  });

  afterAll(async () => {
    if (createdTestId && prisma?.isConnected) {
      await prisma.contentTranslation.deleteMany({ where: { id: createdTestId } });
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

  it('enforces strict ADMIN RBAC (401 unauthenticated, 403 CLIENT, 200 ADMIN)', async () => {
    await request(app.getHttpServer()).get('/api/v1/admin/translations').expect(401);

    await request(app.getHttpServer())
      .get('/api/v1/admin/translations')
      .set('Authorization', `Bearer ${clientToken}`)
      .expect(403);

    const res = await request(app.getHttpServer())
      .get('/api/v1/admin/translations?page=1&limit=10')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(Array.isArray(res.body.items)).toBe(true);
    expect(res.body.summary.total).toBeGreaterThanOrEqual(26);
    expect(res.body.summary.verifiedCount).toBeGreaterThanOrEqual(26);
    // Constraint #1: list must be lean (no raw payloadJson dumped)
    if (res.body.items.length > 0) {
      expect(res.body.items[0].payloadJson).toBeUndefined();
      expect(typeof res.body.items[0].stringCount).toBe('number');
    }

    const candidates = await request(app.getHttpServer())
      .get('/api/v1/admin/translations/candidates')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(candidates.body.items.length).toBeGreaterThan(50);
  });

  it('returns 400 when triggering translate while TRANSLATION_PROVIDER=none and 404 for unknown slug', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/admin/translations/translate')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ entitySlug: 'non-existent-slug-10b', targetLocale: 'vi' })
      .expect(404);

    await request(app.getHttpServer())
      .post('/api/v1/admin/translations/translate')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ entitySlug: testSlug, targetLocale: 'vi' })
      .expect(400);
  });

  it('supports GET /:id 1-to-1 pairing, safe PATCH string edit + lock isVerified, and transactional DELETE', async () => {
    const project = await prisma.portfolioProject.findUnique({ where: { slug: testSlug } });
    expect(project).toBeTruthy();

    const sourceHash = computeContentSourceHash({
      title: project!.title,
      readableLocation: project!.location,
      pageModules: project!.pageModulesJson,
    });

    const created = await prisma.contentTranslation.upsert({
      where: {
        entityType_entitySlug_locale: {
          entityType: 'portfolio',
          entitySlug: testSlug,
          locale: 'vi',
        },
      },
      update: {
        sourceLocale: 'en',
        sourceHash,
        provider: 'gemini',
        modelName: 'gemini-flash-lite-latest',
        isVerified: false,
        payloadJson: { strings: { Overview: 'Tổng quan ban đầu' } },
      },
      create: {
        entityType: 'portfolio',
        entitySlug: testSlug,
        locale: 'vi',
        sourceLocale: 'en',
        sourceHash,
        provider: 'gemini',
        modelName: 'gemini-flash-lite-latest',
        isVerified: false,
        payloadJson: { strings: { Overview: 'Tổng quan ban đầu' } },
      },
    });
    createdTestId = created.id;

    // 1. GET /:id returns 1-to-1 paired entries
    const detail = await request(app.getHttpServer())
      .get(`/api/v1/admin/translations/${created.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(detail.body.entitySlug).toBe(testSlug);
    expect(Array.isArray(detail.body.entries)).toBe(true);
    expect(detail.body.entries.length).toBeGreaterThan(0);

    // 2. PATCH edits strings safely & locks isVerified = true
    const patched = await request(app.getHttpServer())
      .patch(`/api/v1/admin/translations/${created.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        strings: { Overview: 'Tổng quan đã duyệt tay' },
        isVerified: true,
      })
      .expect(200);
    expect(patched.body.isVerified).toBe(true);
    expect(
      patched.body.entries.find((e: any) => e.key === 'Overview')?.translatedText
    ).toBe('Tổng quan đã duyệt tay');

    // 3. DELETE removes record cleanly inside transaction
    const del = await request(app.getHttpServer())
      .delete(`/api/v1/admin/translations/${created.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(del.body.deleted).toBe(true);
    createdTestId = null;

    // 4. Subsequent GET returns 404
    await request(app.getHttpServer())
      .get(`/api/v1/admin/translations/${created.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);
  });
});
