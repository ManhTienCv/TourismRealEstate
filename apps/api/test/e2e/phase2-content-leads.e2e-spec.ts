import * as path from 'path';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test, TestingModule } from '@nestjs/testing';
import { LeadSubmissionType } from '@prisma/client';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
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

describe('TIE Backend Phase 2 E2E Suite (Developments PostGIS, Guides, LandReport, Leads & Swagger)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const createdLeadIds: string[] = [];
  const testNewsletterEmail = `e2e.phase2.${Date.now()}@tie.vn`;

  beforeAll(async () => {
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
        transformOptions: {
          enableImplicitConversion: true,
        },
      })
    );

    const swaggerConfig = new DocumentBuilder()
      .setTitle('TIE PropTech API')
      .setVersion('1.0.0')
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);

    await app.init();
    prisma = app.get(PrismaService);
    expect(prisma.isConnected).toBe(true);
  });

  afterAll(async () => {
    if (prisma?.isConnected) {
      if (createdLeadIds.length > 0) {
        await prisma.leadSubmission.deleteMany({
          where: { id: { in: createdLeadIds } },
        });
      }
      await prisma.leadSubmission.deleteMany({
        where: { email: testNewsletterEmail },
      });
    }
    if (app) {
      await app.close();
    }
  });

  it('GET /api/docs-json generates clean OpenAPI spec containing all 4 Phase 2 module paths', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200);

    expect(res.body.openapi).toBeDefined();
    expect(res.body.paths['/api/v1/developments']).toBeDefined();
    expect(res.body.paths['/api/v1/developments/{slug}']).toBeDefined();
    expect(res.body.paths['/api/v1/guides/categories']).toBeDefined();
    expect(res.body.paths['/api/v1/guides']).toBeDefined();
    expect(res.body.paths['/api/v1/guides/{slug}']).toBeDefined();
    expect(res.body.paths['/api/v1/land-reports']).toBeDefined();
    expect(res.body.paths['/api/v1/land-reports/notes']).toBeDefined();
    expect(res.body.paths['/api/v1/land-reports/{slugOrId}']).toBeDefined();
    expect(res.body.paths['/api/v1/leads/quiz']).toBeDefined();
    expect(res.body.paths['/api/v1/leads/contact']).toBeDefined();
    expect(res.body.paths['/api/v1/leads/newsletter']).toBeDefined();
  });

  it('Developments: lists 14 lightweight parcels, runs PostGIS bbox & radiusKm, and resolves :slug detail + neighbors', async () => {
    const listRes = await request(app.getHttpServer())
      .get('/api/v1/developments')
      .expect(200);

    expect(Array.isArray(listRes.body)).toBe(true);
    expect(listRes.body).toHaveLength(14);
    for (const item of listRes.body) {
      expect(item.location).toEqual({
        lat: expect.any(Number),
        lng: expect.any(Number),
      });
      expect(item.pageModules).toBeUndefined();
      expect(item.customHtml).toBeUndefined();
    }

    // PostGIS bbox filter (Catskills / Hudson Valley NY)
    const bboxRes = await request(app.getHttpServer())
      .get('/api/v1/developments?bbox=-75.5,41.6,-73.5,42.5')
      .expect(200);

    expect(bboxRes.body.length).toBeGreaterThan(3);
    for (const dev of bboxRes.body) {
      expect(dev.longitude).toBeGreaterThanOrEqual(-75.5);
      expect(dev.longitude).toBeLessThanOrEqual(-73.5);
      expect(dev.latitude).toBeGreaterThanOrEqual(41.6);
      expect(dev.latitude).toBeLessThanOrEqual(42.5);
    }

    // PostGIS ST_DWithin radius search around Barbara Drive (Callicoon, NY)
    const radiusRes = await request(app.getHttpServer())
      .get('/api/v1/developments?lat=41.7671873&lng=-75.0562193&radiusKm=120')
      .expect(200);

    expect(radiusRes.body.length).toBeGreaterThan(1);
    expect(radiusRes.body[0].slug).toBe('barbara-drive');
    expect(radiusRes.body[0].distanceKm).toBeLessThanOrEqual(0.05);
    for (let i = 1; i < radiusRes.body.length; i++) {
      expect(radiusRes.body[i].distanceKm).toBeGreaterThanOrEqual(
        radiusRes.body[i - 1].distanceKm
      );
    }

    // Invalid bbox -> 400
    await request(app.getHttpServer())
      .get('/api/v1/developments?bbox=invalid-coords')
      .expect(400);

    // Detail view with pageModules + nearbyDevelopments
    const detailRes = await request(app.getHttpServer())
      .get('/api/v1/developments/barbara-drive')
      .expect(200);

    expect(detailRes.body.slug).toBe('barbara-drive');
    expect(detailRes.body.tabbedNav).toBeTruthy();
    expect(Array.isArray(detailRes.body.pageModules)).toBe(true);
    expect(detailRes.body.pageModules.length).toBeGreaterThan(0);
    expect(Array.isArray(detailRes.body.nearbyDevelopments)).toBe(true);
    expect(detailRes.body.nearbyDevelopments.length).toBeGreaterThan(0);
    expect(detailRes.body.nearbyDevelopments.length).toBeLessThanOrEqual(3);

    // Missing slug -> 404
    await request(app.getHttpServer())
      .get('/api/v1/developments/does-not-exist-parcel')
      .expect(404);
  });

  it('Guides: returns 5 categories with counts, paginates without contentBlocks, searches by q, and resolves :slug', async () => {
    const catRes = await request(app.getHttpServer())
      .get('/api/v1/guides/categories')
      .expect(200);

    expect(catRes.body).toHaveLength(5);
    expect(catRes.body.map((c: any) => c.slug)).toEqual([
      'ideas',
      'design',
      'construction',
      'financing',
      'land-guides',
    ]);
    expect(catRes.body.every((c: any) => c.articleCount > 0)).toBe(true);

    const listRes = await request(app.getHttpServer())
      .get('/api/v1/guides?category=design&page=1&limit=10')
      .expect(200);

    expect(listRes.body.items.length).toBeGreaterThan(0);
    expect(listRes.body.items.length).toBeLessThanOrEqual(10);
    expect(listRes.body.meta.page).toBe(1);
    expect(listRes.body.meta.limit).toBe(10);
    expect(listRes.body.meta.total).toBeGreaterThan(0);
    for (const item of listRes.body.items) {
      expect(item.contentBlocks).toBeUndefined();
      expect(item.content).toBeUndefined();
      expect(item.categories.some((c: any) => c.slug === 'design')).toBe(true);
    }

    const searchRes = await request(app.getHttpServer())
      .get('/api/v1/guides?q=Frontier')
      .expect(200);

    expect(
      searchRes.body.items.some((a: any) => a.slug === 'rural-is-the-new-frontier')
    ).toBe(true);

    const detailRes = await request(app.getHttpServer())
      .get('/api/v1/guides/designing-forever-homes-for-forever')
      .expect(200);

    expect(detailRes.body.slug).toBe('designing-forever-homes-for-forever');
    expect(Array.isArray(detailRes.body.contentBlocks)).toBe(true);
    expect(detailRes.body.contentBlocks.length).toBeGreaterThan(0);
    expect(Array.isArray(detailRes.body.relatedArticles)).toBe(true);
    expect(detailRes.body.relatedArticles.length).toBeGreaterThan(0);
    expect(detailRes.body.relatedArticles.length).toBeLessThanOrEqual(3);
    expect(detailRes.body.relatedArticles[0].contentBlocks).toBeUndefined();

    await request(app.getHttpServer())
      .get('/api/v1/guides/unknown-guide-slug')
      .expect(404);
  });

  it('LandReport: lists 12 articles, filters kind & sort=top_score, returns 5 notes, and resolves by slug or id', async () => {
    const allRes = await request(app.getHttpServer())
      .get('/api/v1/land-reports')
      .expect(200);

    expect(allRes.body).toHaveLength(12);
    expect(allRes.body[0].slug).toBe('lr-2026-11-ridge');

    const townGuidesRes = await request(app.getHttpServer())
      .get('/api/v1/land-reports?kind=TOWN_GUIDE')
      .expect(200);

    expect(townGuidesRes.body.length).toBeGreaterThan(0);
    expect(
      townGuidesRes.body.every((a: any) => a.kind === 'TOWN_GUIDE')
    ).toBe(true);

    const topScoreRes = await request(app.getHttpServer())
      .get('/api/v1/land-reports?sort=top_score')
      .expect(200);

    for (let i = 1; i < topScoreRes.body.length; i++) {
      expect(topScoreRes.body[i - 1].topScore).toBeGreaterThanOrEqual(
        topScoreRes.body[i].topScore
      );
    }

    const notesRes = await request(app.getHttpServer())
      .get('/api/v1/land-reports/notes')
      .expect(200);

    expect(notesRes.body).toHaveLength(5);
    expect(notesRes.body[0].article).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        slug: expect.any(String),
        title: expect.any(String),
      })
    );

    const bySlugRes = await request(app.getHttpServer())
      .get('/api/v1/land-reports/lr-2026-11-ridge')
      .expect(200);

    expect(bySlugRes.body.slug).toBe('lr-2026-11-ridge');
    expect(Array.isArray(bySlugRes.body.sections)).toBe(true);
    expect(bySlugRes.body.sections.length).toBeGreaterThan(0);
    expect(Array.isArray(bySlugRes.body.notes)).toBe(true);

    const byIdRes = await request(app.getHttpServer())
      .get(`/api/v1/land-reports/${bySlugRes.body.id}`)
      .expect(200);

    expect(byIdRes.body.slug).toBe('lr-2026-11-ridge');

    await request(app.getHttpServer())
      .get('/api/v1/land-reports/non-existent-report')
      .expect(404);
  });

  it('Leads: records quiz & contact submissions, enforces idempotent newsletter, and rejects invalid payloads', async () => {
    const quizRes = await request(app.getHttpServer())
      .post('/api/v1/leads/quiz')
      .send({
        email: '  E2E.Quiz@TIE.vn  ',
        fullName: 'E2E Quiz Lead',
        phone: '+84909123456',
        locationText: 'Ba Vi, Ha Noi',
        answers: {
          intended_use: 'Second Home',
          bedrooms: '2 Bed',
          budget: '$400K-$600K',
        },
      })
      .expect(201);

    expect(quizRes.body).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        referenceCode: expect.stringMatching(/^TIE-QUIZ-/),
        type: 'QUIZ',
        email: 'e2e.quiz@tie.vn',
      })
    );
    createdLeadIds.push(quizRes.body.id);

    const contactRes = await request(app.getHttpServer())
      .post('/api/v1/leads/contact')
      .send({
        name: 'E2E Contact Partner',
        email: 'E2E.Partner@TIE.vn',
        partnershipType: 'Landowner',
        message: 'We have a scenic lakeside parcel ready for evaluation.',
        fields: { acreage: '8.5 acres' },
      })
      .expect(201);

    expect(contactRes.body).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        referenceCode: expect.stringMatching(/^TIE-CON-/),
        type: 'CONTACT',
        email: 'e2e.partner@tie.vn',
        fullName: 'E2E Contact Partner',
      })
    );
    createdLeadIds.push(contactRes.body.id);

    // Newsletter call #1 -> alreadySubscribed: false
    const nlFirst = await request(app.getHttpServer())
      .post('/api/v1/leads/newsletter')
      .send({
        email: `  ${testNewsletterEmail.toUpperCase()}  `,
        sourcePage: '/land-report',
      })
      .expect(200);

    expect(nlFirst.body).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        email: testNewsletterEmail,
        subscribed: true,
        alreadySubscribed: false,
      })
    );
    createdLeadIds.push(nlFirst.body.id);

    // Newsletter call #2 (same email) -> alreadySubscribed: true, single DB row
    const nlSecond = await request(app.getHttpServer())
      .post('/api/v1/leads/newsletter')
      .send({
        email: testNewsletterEmail,
        sourcePage: '/footer',
      })
      .expect(200);

    expect(nlSecond.body).toEqual(
      expect.objectContaining({
        id: nlFirst.body.id,
        email: testNewsletterEmail,
        subscribed: true,
        alreadySubscribed: true,
      })
    );

    const dbCount = await prisma.leadSubmission.count({
      where: {
        type: LeadSubmissionType.NEWSLETTER,
        email: testNewsletterEmail,
      },
    });
    expect(dbCount).toBe(1);

    // Invalid email & extra non-whitelisted field -> 400
    await request(app.getHttpServer())
      .post('/api/v1/leads/newsletter')
      .send({ email: 'not-an-email' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/leads/quiz')
      .send({
        email: 'valid@tie.vn',
        fullName: 'Valid Name',
        answers: { q1: 'A' },
        unexpectedHackField: true,
      })
      .expect(400);
  });
});
