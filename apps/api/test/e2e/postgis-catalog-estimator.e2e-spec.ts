import * as path from 'path';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';

// Ensure DATABASE_URL is loaded when running from apps/api workspace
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
    // Ignore env parse fallback errors
  }
}

describe('TIE Backend E2E Suite (PostgreSQL 18 + PostGIS 3.6)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const createdEstimateIds: string[] = [];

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

    await app.init();
    prisma = app.get(PrismaService);
    expect(prisma.isConnected).toBe(true);
  });

  afterAll(async () => {
    if (createdEstimateIds.length > 0 && prisma?.isConnected) {
      await prisma.projectEstimate.deleteMany({
        where: { id: { in: createdEstimateIds } },
      });
    }
    if (app) {
      await app.close();
    }
  });

  it('GET /api/v1/solutions & GET /api/v1/solutions/starter-home return @tie/shared shape', async () => {
    const listRes = await request(app.getHttpServer())
      .get('/api/v1/solutions')
      .expect(200);

    expect(Array.isArray(listRes.body)).toBe(true);
    expect(listRes.body).toHaveLength(8);
    expect(listRes.body[0]).toEqual(
      expect.objectContaining({
        slug: expect.any(String),
        title: expect.any(String),
        subtitle: expect.any(String),
        buyerPersona: expect.any(String),
        idealPlans: expect.any(Array),
        recommendedBudget: expect.objectContaining({
          min: expect.any(Number),
          max: expect.any(Number),
        }),
        keyBenefits: expect.any(Array),
        heroImageUrl: expect.any(String),
      })
    );

    const detailRes = await request(app.getHttpServer())
      .get('/api/v1/solutions/starter-home')
      .expect(200);

    expect(detailRes.body.slug).toBe('starter-home');
    expect(detailRes.body.title).toBe('Starter Home');
    expect(Array.isArray(detailRes.body.standardPlans)).toBe(true);
    expect(detailRes.body.standardPlans.length).toBeGreaterThan(0);

    await request(app.getHttpServer())
      .get('/api/v1/solutions/does-not-exist')
      .expect(404);
  });

  it('GET /api/v1/standards & GET /api/v1/standards/medium-bar return @tie/shared shape', async () => {
    const listRes = await request(app.getHttpServer())
      .get('/api/v1/standards')
      .expect(200);

    expect(listRes.body).toHaveLength(8);
    expect(listRes.body[0]).toEqual(
      expect.objectContaining({
        slug: expect.any(String),
        name: expect.any(String),
        sqft: expect.any(Number),
        bedrooms: expect.any(Number),
        bathrooms: expect.any(Number),
        floorPlanUrl: expect.any(String),
        exteriorImageUrl: expect.any(String),
        axon3dImageUrl: expect.any(String),
      })
    );

    const detailRes = await request(app.getHttpServer())
      .get('/api/v1/standards/medium-bar')
      .expect(200);

    expect(detailRes.body.slug).toBe('medium-bar');
    expect(Array.isArray(detailRes.body.compatibleSolutions)).toBe(true);
    expect(Array.isArray(detailRes.body.realizedProjects)).toBe(true);
  });

  it('GET /api/v1/portfolio & GET /api/v1/portfolio/dalewood-road return seeded 125 items (13 VN + 112 US) and PostGIS neighbors', async () => {
    const allRes = await request(app.getHttpServer())
      .get('/api/v1/portfolio')
      .expect(200);

    expect(Array.isArray(allRes.body)).toBe(true);
    expect(allRes.body).toHaveLength(125);

    const usOnlyRes = await request(app.getHttpServer())
      .get('/api/v1/portfolio?country=US')
      .expect(200);
    expect(usOnlyRes.body).toHaveLength(112);

    const visibleOnlyRes = await request(app.getHttpServer())
      .get('/api/v1/portfolio?includeHidden=false')
      .expect(200);

    expect(visibleOnlyRes.body).toHaveLength(106);

    const usVisibleRes = await request(app.getHttpServer())
      .get('/api/v1/portfolio?country=US&includeHidden=false')
      .expect(200);
    expect(usVisibleRes.body).toHaveLength(93);

    const pagedRes = await request(app.getHttpServer())
      .get('/api/v1/portfolio?page=1&limit=10')
      .expect(200);

    expect(pagedRes.body.items).toHaveLength(10);
    expect(pagedRes.body.meta).toEqual({
      total: 125,
      page: 1,
      limit: 10,
      totalPages: 13,
    });

    const detailRes = await request(app.getHttpServer())
      .get('/api/v1/portfolio/dalewood-road')
      .expect(200);

    expect(detailRes.body.slug).toBe('dalewood-road');
    expect(detailRes.body.title).toBe('Dalewood Road');
    expect(Array.isArray(detailRes.body.pageModules)).toBe(true);
    expect(detailRes.body.pageModules.length).toBeGreaterThan(0);
    expect(Array.isArray(detailRes.body.nearbyProjects)).toBe(true);
    expect(detailRes.body.nearbyProjects.length).toBeGreaterThan(0);
    expect(detailRes.body.nearbyProjects.length).toBeLessThanOrEqual(3);
  });

  it('GET /api/v1/portfolio executes PostGIS bbox and ST_DWithin radiusKm queries accurately', async () => {
    // 1. Hudson Valley / Catskills NY bounding box
    const bboxRes = await request(app.getHttpServer())
      .get('/api/v1/portfolio?bbox=-75.6,41.4,-73.3,42.8')
      .expect(200);

    expect(Array.isArray(bboxRes.body)).toBe(true);
    expect(bboxRes.body.length).toBeGreaterThan(5);
    for (const proj of bboxRes.body) {
      expect(proj.longitude).toBeGreaterThanOrEqual(-75.6);
      expect(proj.longitude).toBeLessThanOrEqual(-73.3);
      expect(proj.latitude).toBeGreaterThanOrEqual(41.4);
      expect(proj.latitude).toBeLessThanOrEqual(42.8);
    }

    // 2. Radius search around Dalewood Road (Jamaica, VT: 43.1001116, -72.7781251) within 150 km
    const radiusRes = await request(app.getHttpServer())
      .get('/api/v1/portfolio?lat=43.1001116&lng=-72.7781251&radiusKm=150')
      .expect(200);

    expect(Array.isArray(radiusRes.body)).toBe(true);
    expect(radiusRes.body.length).toBeGreaterThan(1);
    expect(radiusRes.body[0].slug).toBe('dalewood-road');
    expect(radiusRes.body[0].distanceKm).toBeLessThanOrEqual(0.05);

    for (let i = 0; i < radiusRes.body.length; i++) {
      expect(radiusRes.body[i].distanceKm).toBeLessThanOrEqual(150);
      if (i > 0) {
        expect(radiusRes.body[i].distanceKm).toBeGreaterThanOrEqual(
          radiusRes.body[i - 1].distanceKm
        );
      }
    }

    // 3. Invalid bbox & incomplete radius must return 400 Bad Request
    await request(app.getHttpServer())
      .get('/api/v1/portfolio?bbox=not-a-valid-bbox')
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/v1/portfolio?bbox=-73.0,42.5,-75.0,41.0')
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/v1/portfolio?lat=42.0&lng=-74.0')
      .expect(400);
  });

  it('POST /api/v1/estimator/calculate & /submit accept exact camelCase/slug payload from @tie/web apiClient', async () => {
    const calcRes = await request(app.getHttpServer())
      .post('/api/v1/estimator/calculate')
      .send({
        standardPlanSlug: 'medium-bar',
        customConfig: {
          terrain: 'sloped',
          finishTier: 'signature',
          cladding: 'pine',
          addons: ['wraparoundDeck', 'screenedPorch'],
        },
      });

    expect([200, 201]).toContain(calcRes.status);
    expect(calcRes.body).toEqual(
      expect.objectContaining({
        baseHardCost: expect.any(Number),
        optionsHardCost: expect.any(Number),
        totalHardCost: expect.any(Number),
        sitePrepCost: 34000,
        softCost: expect.any(Number),
        contingencyCost: expect.any(Number),
        grandTotalCost: expect.any(Number),
        pricePerSqft: expect.any(Number),
        estimatedTimelineWeeks: expect.any(Number),
        costItems: expect.any(Array),
      })
    );

    const submitRes = await request(app.getHttpServer())
      .post('/api/v1/estimator/submit')
      .send({
        clientName: 'TIE E2E Verifier',
        clientEmail: 'e2e.verifier@tie.vn',
        clientPhone: '+84901112233',
        housingSolutionSlug: 'second-home',
        standardPlanSlug: 'medium-bar',
        landStatus: 'owned',
        customConfig: {
          terrain: 'sloped',
          finishTier: 'signature',
          cladding: 'pine',
          addons: ['wraparoundDeck'],
        },
      })
      .expect(201);

    expect(submitRes.body).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        referenceCode: expect.stringMatching(/^TIE-EST-/),
        clientName: 'TIE E2E Verifier',
        clientEmail: 'e2e.verifier@tie.vn',
        costBreakdown: expect.objectContaining({
          grandTotalCost: expect.any(Number),
        }),
        message: expect.any(String),
      })
    );

    if (submitRes.body.id) {
      createdEstimateIds.push(submitRes.body.id);
    }
  });

  it('GET /api/v1/field-reports/:projectCode returns full FieldReportProject shape', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/field-reports/TIE-FR-CATSKILLS-0482')
      .expect(200);

    expect(res.body.reportCode).toBe('TIE-FR-CATSKILLS-0482');
    expect(res.body.stages).toHaveLength(6);
    expect(Array.isArray(res.body.updates)).toBe(true);
    expect(res.body.estimatedBudget).toBe(620000);

    await request(app.getHttpServer())
      .get('/api/v1/field-reports/latest')
      .expect(200);
  });
});
