import { ChildProcess, spawn } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { loadBackendEnv } from '../../src/common/env-loader.util';
import { PrismaService } from '../../src/prisma/prisma.service';

loadBackendEnv();

function resolveMlPythonBinary(mlDir: string): string {
  const winVenv = path.join(mlDir, '.venv', 'Scripts', 'python.exe');
  if (fs.existsSync(winVenv)) return winVenv;
  const nixVenv = path.join(mlDir, '.venv', 'bin', 'python');
  if (fs.existsSync(nixVenv)) return nixVenv;
  return 'python';
}

async function waitForMlHealth(url: string, timeoutMs = 20000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${url}/health`, {
        signal: AbortSignal.timeout(1000),
      });
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 350));
  }
  throw new Error(`Timed out waiting for Python ML service at ${url}/health`);
}

describe('Pre-Phase 5 Stabilization Adversarial Regression E2E Suite (AUDIT-01..17)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let mlProcess: ChildProcess | null = null;

  const mlPort = 18087;
  const liveMlUrl = `http://127.0.0.1:${mlPort}`;

  const createdEmails = new Set<string>();
  const createdEvalIds = new Set<string>();
  const createdCustomParcelCodes = new Set<string>();
  const createdSpacePlanIds = new Set<string>();

  beforeAll(async () => {
    const mlDir = path.resolve(__dirname, '../../../../services/ml');
    const pyBin = resolveMlPythonBinary(mlDir);

    mlProcess = spawn(
      pyBin,
      ['-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', String(mlPort)],
      {
        cwd: mlDir,
        stdio: 'ignore',
        env: { ...process.env, PYTHONPATH: mlDir },
      }
    );

    await waitForMlHealth(liveMlUrl, 22000);
    process.env.ML_SERVICE_URL = liveMlUrl;
    process.env.ML_TIMEOUT_MS = '2500';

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
  }, 35000);

  afterAll(async () => {
    if (mlProcess && !mlProcess.killed) {
      mlProcess.kill();
      mlProcess = null;
    }

    if (prisma?.isConnected) {
      if (createdEvalIds.size > 0) {
        await prisma.landSuitabilityEvaluation.deleteMany({
          where: { id: { in: Array.from(createdEvalIds) } },
        });
      }
      if (createdCustomParcelCodes.size > 0) {
        await prisma.landParcel.deleteMany({
          where: { parcelCode: { in: Array.from(createdCustomParcelCodes) } },
        });
      }
      if (createdSpacePlanIds.size > 0) {
        await prisma.spacePlan.deleteMany({
          where: { id: { in: Array.from(createdSpacePlanIds) } },
        });
      }
      if (createdEmails.size > 0) {
        const emailList = Array.from(createdEmails);
        await prisma.projectEstimate.deleteMany({
          where: { clientEmail: { in: emailList } },
        });
        await prisma.leadSubmission.deleteMany({
          where: { email: { in: emailList } },
        });
        await prisma.user.deleteMany({
          where: { email: { in: emailList } },
        });
      }
    }

    if (app) {
      await app.close();
    }
  });

  it('AUDIT-01 & AUDIT-02: blocks selectedBedrooms=100000 with 400 and handles concurrent duplicate register with [201, 409]', async () => {
    const raceEmail = 'e2e-reg-race-audit@tie.vn';
    createdEmails.add(raceEmail);

    const [r1, r2] = await Promise.all([
      request(app.getHttpServer()).post('/api/v1/auth/register').send({
        fullName: 'Race User 1',
        email: raceEmail,
        password: 'StrongPassword@2026!',
      }),
      request(app.getHttpServer()).post('/api/v1/auth/register').send({
        fullName: 'Race User 2',
        email: raceEmail,
        password: 'StrongPassword@2026!',
      }),
    ]);

    const sortedStatuses = [r1.status, r2.status].sort((a, b) => a - b);
    expect(sortedStatuses).toEqual([201, 409]);

    const winnerToken = r1.status === 201 ? r1.body.accessToken : r2.body.accessToken;

    // AUDIT-01: selectedBedrooms=100000 must return 400 (never 500 INT4 overflow)
    await request(app.getHttpServer())
      .post('/api/v1/space-plans')
      .set('Authorization', `Bearer ${winnerToken}`)
      .send({
        name: 'Overflow Guard Test',
        standardPlanSlug: 'medium-bar',
        selectedBedrooms: 100000,
      })
      .expect(400);

    // AUDIT-16: GET /auth/me exposes landEvaluationsCount
    const meRes = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${winnerToken}`)
      .expect(200);
    expect(typeof meRes.body.stats.landEvaluationsCount).toBe('number');
  });

  it('AUDIT-03: handles valid JWT for deleted user without 500 (401 on space-plans; 201 + DB persisted with userId=null on optional routes)', async () => {
    const ghostEmail = 'e2e-reg-ghost-audit@tie.vn';
    const ghostQuizEmail = 'e2e-reg-ghost-quiz@tie.vn';
    const ghostEstEmail = 'e2e-reg-ghost-est@tie.vn';
    createdEmails.add(ghostEmail);
    createdEmails.add(ghostQuizEmail);
    createdEmails.add(ghostEstEmail);

    const reg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Ghost Audit User',
        email: ghostEmail,
        password: 'StrongPassword@2026!',
      })
      .expect(201);

    const ghostToken = reg.body.accessToken;
    await prisma.user.delete({ where: { id: reg.body.user.id } });

    // Authenticated-only endpoint -> 401
    await request(app.getHttpServer())
      .post('/api/v1/space-plans')
      .set('Authorization', `Bearer ${ghostToken}`)
      .send({ name: 'Ghost Plan', standardPlanSlug: 'medium-bar' })
      .expect(401);

    // OptionalJwtAuthGuard endpoints -> 201 with userId: null & REALLY persisted in DB
    const quizRes = await request(app.getHttpServer())
      .post('/api/v1/leads/quiz')
      .set('Authorization', `Bearer ${ghostToken}`)
      .send({
        email: ghostQuizEmail,
        fullName: 'Ghost Quiz',
        answers: { q1: 'second-home' },
      })
      .expect(201);
    expect(quizRes.body.userId).toBeNull();
    expect(
      await prisma.leadSubmission.count({ where: { email: ghostQuizEmail } })
    ).toBe(1);

    const estRes = await request(app.getHttpServer())
      .post('/api/v1/estimator/submit')
      .set('Authorization', `Bearer ${ghostToken}`)
      .send({
        clientName: 'Ghost Estimator',
        clientEmail: ghostEstEmail,
        housingSolutionSlug: 'second-home',
        standardPlanSlug: 'medium-bar',
        landStatus: 'evaluating',
        customConfig: { terrain: 'flat', finishTier: 'essential', cladding: 'pine', addons: [] },
      })
      .expect(201);
    expect(estRes.body.userId).toBeNull();
    expect(
      await prisma.projectEstimate.count({ where: { clientEmail: ghostEstEmail } })
    ).toBe(1);

    const evalRes = await request(app.getHttpServer())
      .post('/api/v1/land-evaluations/evaluate')
      .set('Authorization', `Bearer ${ghostToken}`)
      .send({ parcelCode: 'TIE-LP-BAVI-01' })
      .expect(201);
    createdEvalIds.add(evalRes.body.id);
    expect(evalRes.body.userId).toBeNull();
    expect(
      await prisma.landSuitabilityEvaluation.count({ where: { id: evalRes.body.id } })
    ).toBe(1);
  });

  it('AUDIT-05 & AUDIT-09: isolates TIE-CUSTOM-* from GET /parcels and reflects gisOverrides in report without mutating curated parcel', async () => {
    const customEval = await request(app.getHttpServer())
      .post('/api/v1/land-evaluations/evaluate')
      .send({
        latitude: 21.0891,
        longitude: 105.3719,
        areaM2: 2050,
        intendedUseSlug: 'second-home',
        targetBedrooms: 2,
        finishTier: 'signature',
      })
      .expect(201);

    createdEvalIds.add(customEval.body.id);
    const customCode = customEval.body.parcel.parcelCode;
    expect(customCode).toMatch(/^TIE-CUSTOM-/);
    createdCustomParcelCodes.add(customCode);

    // Default GET /parcels must stay strictly at 24 curated parcels
    const defaultParcels = await request(app.getHttpServer())
      .get('/api/v1/land-evaluations/parcels')
      .expect(200);
    expect(defaultParcels.body).toHaveLength(24);
    expect(
      defaultParcels.body.some((p: any) => String(p.parcelCode).startsWith('TIE-CUSTOM-'))
    ).toBe(false);

    // Opt-in includeCustom=true includes the custom parcel
    const withCustomParcels = await request(app.getHttpServer())
      .get('/api/v1/land-evaluations/parcels?includeCustom=true')
      .expect(200);
    expect(
      withCustomParcels.body.some((p: any) => p.parcelCode === customCode)
    ).toBe(true);

    // gisOverrides reflected in response & GET /:referenceCode without mutating DB TIE-LP-BAVI-01
    const overrideRes = await request(app.getHttpServer())
      .post('/api/v1/land-evaluations/evaluate')
      .send({
        parcelCode: 'TIE-LP-BAVI-01',
        gisOverrides: { slopeDeg: 28.5, floodRiskIndex: 0.65 },
      })
      .expect(201);
    createdEvalIds.add(overrideRes.body.id);
    expect(overrideRes.body.appliedGisFeatures.slopeDeg).toBe(28.5);
    expect(overrideRes.body.parcel.slopeDeg).toBe(28.5);

    const fetchedOverride = await request(app.getHttpServer())
      .get(`/api/v1/land-evaluations/${overrideRes.body.referenceCode}`)
      .expect(200);
    expect(fetchedOverride.body.appliedGisFeatures.slopeDeg).toBe(28.5);
    expect(fetchedOverride.body.parcel.slopeDeg).toBe(28.5);

    const originalDbParcel = await prisma.landParcel.findUnique({
      where: { parcelCode: 'TIE-LP-BAVI-01' },
    });
    expect(originalDbParcel?.slopeDeg).toBe(8.6);
  });

  it('AUDIT-06: verifies ST_DWithin + ST_Expand uses GiST Index Cond (geom && ...) across all 3 spatial tables with 0 dropped rows', async () => {
    const checks = [
      {
        table: 'portfolio_projects',
        indexName: 'idx_portfolio_projects_geom_gist',
        lng: -74.7,
        lat: 41.8,
        radiusKm: 80,
      },
      {
        table: 'development_opportunities',
        indexName: 'idx_development_opportunities_geom_gist',
        lng: -75.0562,
        lat: 41.7672,
        radiusKm: 80,
      },
      {
        table: 'land_parcels',
        indexName: 'idx_land_parcels_geom_gist',
        lng: 105.3672,
        lat: 21.0835,
        radiusKm: 25,
      },
    ];

    for (const c of checks) {
      const radiusMeters = c.radiusKm * 1000.0;
      const planLines = await prisma.$transaction(async (tx) => {
        await tx.$executeRawUnsafe('SET LOCAL enable_seqscan = off');
        const rows = await tx.$queryRawUnsafe<Array<{ 'QUERY PLAN': string }>>(`
          EXPLAIN (ANALYZE, COSTS OFF)
          SELECT id FROM ${c.table}
          WHERE geom IS NOT NULL
            AND geom && ST_Expand(
              ST_SetSRID(ST_MakePoint(${c.lng}, ${c.lat}), 4326),
              (${c.radiusKm} / 109.0) / GREATEST(0.15, COS(RADIANS(${c.lat})))
            )
            AND ST_DWithin(
              geom::geography,
              ST_SetSRID(ST_MakePoint(${c.lng}, ${c.lat}), 4326)::geography,
              ${radiusMeters}
            )
        `);
        return rows.map((r) => r['QUERY PLAN']);
      });

      const fullPlan = planLines.join('\n');
      expect(fullPlan).toContain(c.indexName);
      expect(fullPlan).toMatch(/Index Cond:.*geom &&/);

      // Ensure 100% result parity against unpruned ST_DWithin
      const exactCount = await prisma.$queryRawUnsafe<Array<{ cnt: number }>>(`
        SELECT COUNT(*)::int AS cnt FROM ${c.table}
        WHERE geom IS NOT NULL
          AND ST_DWithin(
            geom::geography,
            ST_SetSRID(ST_MakePoint(${c.lng}, ${c.lat}), 4326)::geography,
            ${radiusMeters}
          )
      `);
      const prunedCount = await prisma.$queryRawUnsafe<Array<{ cnt: number }>>(`
        SELECT COUNT(*)::int AS cnt FROM ${c.table}
        WHERE geom IS NOT NULL
          AND geom && ST_Expand(
            ST_SetSRID(ST_MakePoint(${c.lng}, ${c.lat}), 4326),
            (${c.radiusKm} / 109.0) / GREATEST(0.15, COS(RADIANS(${c.lat})))
          )
          AND ST_DWithin(
            geom::geography,
            ST_SetSRID(ST_MakePoint(${c.lng}, ${c.lat}), 4326)::geography,
            ${radiusMeters}
          )
      `);
      expect(prunedCount[0].cnt).toBe(exactCount[0].cnt);
    }
  });

  it('AUDIT-07: verifies all DTO edge cases over live HTTP (includeHidden, empty strings, invalid gisOverrides & short regionCode)', async () => {
    const hiddenFalse = await request(app.getHttpServer())
      .get('/api/v1/portfolio?includeHidden=false')
      .expect(200);
    expect(hiddenFalse.body).toHaveLength(106);
    expect(hiddenFalse.body.some((p: any) => p.hidePage === true)).toBe(false);

    const hiddenFalseUs = await request(app.getHttpServer())
      .get('/api/v1/portfolio?country=US&includeHidden=false')
      .expect(200);
    expect(hiddenFalseUs.body).toHaveLength(93);

    await request(app.getHttpServer())
      .get('/api/v1/portfolio?includeHidden=notabool')
      .expect(400);

    const emptyParcelFilters = await request(app.getHttpServer())
      .get('/api/v1/land-evaluations/parcels?minAreaM2=&maxSlopeDeg=')
      .expect(200);
    expect(emptyParcelFilters.body).toHaveLength(24);

    await request(app.getHttpServer())
      .get('/api/v1/land-evaluations/parcels?lat=&lng=105.36&radiusKm=50')
      .expect(400);

    const emptyStandardFilters = await request(app.getHttpServer())
      .get('/api/v1/standards?minBeds=&maxSqft=')
      .expect(200);
    expect(emptyStandardFilters.body).toHaveLength(8);

    await request(app.getHttpServer())
      .get('/api/v1/standards?minBeds=-1')
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/land-evaluations/evaluate')
      .send({ parcelCode: 'TIE-LP-BAVI-01', gisOverrides: { slopeDeg: '' } })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/land-evaluations/evaluate')
      .send({ parcelCode: 'TIE-LP-BAVI-01', regionCode: 'X' })
      .expect(400);
  });

  it('AUDIT-09 & AUDIT-14: verifies ml-random-forest vs deterministic-fallback parity (high_efficiency_grid & dynamic featureContributions)', async () => {
    // Live FastAPI mode
    process.env.ML_SERVICE_URL = liveMlUrl;
    const mlDalat = await request(app.getHttpServer())
      .post('/api/v1/land-evaluations/evaluate')
      .send({
        parcelCode: 'TIE-LP-DALAT-02',
        intendedUseSlug: 'second-home',
        targetBedrooms: 2,
        finishTier: 'essential',
      })
      .expect(201);
    createdEvalIds.add(mlDalat.body.id);
    expect(mlDalat.body.engineMode).toBe('ml-random-forest');
    expect(mlDalat.body.recommendations[0].recommendedEnergyPackage).toBe(
      'high_efficiency_grid'
    );

    const steepMl = await request(app.getHttpServer())
      .post('/api/v1/land-evaluations/evaluate')
      .send({
        parcelCode: 'TIE-LP-BAVI-01',
        gisOverrides: { slopeDeg: 34, distRoadM: 180, floodRiskIndex: 0.08 },
      })
      .expect(201);
    createdEvalIds.add(steepMl.body.id);

    const remoteMl = await request(app.getHttpServer())
      .post('/api/v1/land-evaluations/evaluate')
      .send({
        parcelCode: 'TIE-LP-BAVI-01',
        gisOverrides: { slopeDeg: 6.5, distRoadM: 2200, floodRiskIndex: 0.08 },
      })
      .expect(201);
    createdEvalIds.add(remoteMl.body.id);

    expect(steepMl.body.suitability.featureContributions[0].feature).toBe('slope_deg');
    expect(remoteMl.body.suitability.featureContributions[0].feature).toBe('dist_road_m');

    // Deterministic fallback mode
    process.env.ML_SERVICE_URL = 'http://127.0.0.1:19999';
    process.env.ML_TIMEOUT_MS = '350';
    try {
      const fbDalat = await request(app.getHttpServer())
        .post('/api/v1/land-evaluations/evaluate')
        .send({
          parcelCode: 'TIE-LP-DALAT-02',
          intendedUseSlug: 'second-home',
          targetBedrooms: 2,
          finishTier: 'essential',
        })
        .expect(201);
      createdEvalIds.add(fbDalat.body.id);
      expect(fbDalat.body.engineMode).toBe('deterministic-fallback');
      expect(fbDalat.body.recommendations[0].recommendedEnergyPackage).toBe(
        'high_efficiency_grid'
      );
      expect(fbDalat.body.suitability.featureContributions[0].feature).toBe(
        mlDalat.body.suitability.featureContributions[0].feature
      );
    } finally {
      process.env.ML_SERVICE_URL = liveMlUrl;
      process.env.ML_TIMEOUT_MS = '2500';
    }
  });
});
