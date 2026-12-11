import { ChildProcess, spawn } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';

if (!process.env.DATABASE_URL) {
  try {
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
      // Wait and retry
    }
    await new Promise((r) => setTimeout(r, 350));
  }
  throw new Error(`Timed out waiting for Python ML service at ${url}/health`);
}

describe('TIE Backend Phase 4 E2E Suite (PostGIS Land Parcels + Live FastAPI ML + Fallback)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let mlProcess: ChildProcess | null = null;

  const mlPort = 18086;
  const liveMlUrl = `http://127.0.0.1:${mlPort}`;
  const createdEvalIds: string[] = [];
  const createdCustomParcelCodes: string[] = [];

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

    const swaggerConfig = new DocumentBuilder()
      .setTitle('TIE PropTech API')
      .setVersion('1.0.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);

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
      if (createdEvalIds.length > 0) {
        await prisma.landSuitabilityEvaluation.deleteMany({
          where: { id: { in: createdEvalIds } },
        });
      }
      if (createdCustomParcelCodes.length > 0) {
        await prisma.landParcel.deleteMany({
          where: { parcelCode: { in: createdCustomParcelCodes } },
        });
      }
    }

    if (app) {
      await app.close();
    }
  });

  it('GET /api/docs-json exposes all Phase 4 /land-evaluations endpoints', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200);

    expect(res.body.paths['/api/v1/land-evaluations/parcels']).toBeDefined();
    expect(res.body.paths['/api/v1/land-evaluations/evaluate']).toBeDefined();
    expect(res.body.paths['/api/v1/land-evaluations/{referenceCode}']).toBeDefined();
  });

  it('verifies 24 PostGIS land_parcels (valid Point + Polygon GeoJSON) and spatial bbox/radius filters', async () => {
    const sqlStats = await prisma.$queryRaw<
      Array<{
        total: number;
        withGeom: number;
        withBoundary: number;
        allValid: boolean;
      }>
    >(Prisma.sql`
      SELECT
        count(*)::int AS "total",
        count(geom)::int AS "withGeom",
        count(boundary)::int AS "withBoundary",
        bool_and(ST_IsValid(boundary)) AS "allValid"
      FROM land_parcels
      WHERE parcel_code LIKE 'TIE-LP-%'
    `);

    expect(sqlStats[0]).toEqual({
      total: 24,
      withGeom: 24,
      withBoundary: 24,
      allValid: true,
    });

    const allRes = await request(app.getHttpServer())
      .get('/api/v1/land-evaluations/parcels')
      .expect(200);

    expect(allRes.body).toHaveLength(24);
    expect(allRes.body[0].boundaryGeoJson).toEqual(
      expect.objectContaining({
        type: 'Polygon',
        coordinates: expect.any(Array),
      })
    );

    const baviRes = await request(app.getHttpServer())
      .get('/api/v1/land-evaluations/parcels?regionCode=VN-BAVI')
      .expect(200);
    expect(baviRes.body).toHaveLength(4);

    const bboxRes = await request(app.getHttpServer())
      .get('/api/v1/land-evaluations/parcels?bbox=105.30,21.05,105.42,21.12')
      .expect(200);
    expect(bboxRes.body).toHaveLength(4);

    const radiusRes = await request(app.getHttpServer())
      .get('/api/v1/land-evaluations/parcels?lat=21.0835&lng=105.3672&radiusKm=15')
      .expect(200);
    expect(radiusRes.body.length).toBeGreaterThanOrEqual(4);
    expect(radiusRes.body[0].parcelCode).toBe('TIE-LP-BAVI-01');
    expect(radiusRes.body[0].distanceKm).toBeLessThanOrEqual(0.05);
  });

  it('evaluates parcels via LIVE Python FastAPI ML service (engineMode="ml-random-forest") and persists report', async () => {
    process.env.ML_SERVICE_URL = liveMlUrl;

    const evalRes = await request(app.getHttpServer())
      .post('/api/v1/land-evaluations/evaluate')
      .send({
        parcelCode: 'TIE-LP-BAVI-01',
        intendedUseSlug: 'second-home',
        targetBedrooms: 2,
        finishTier: 'signature',
      })
      .expect(201);

    createdEvalIds.push(evalRes.body.id);

    expect(evalRes.body.engineMode).toBe('ml-random-forest');
    expect(evalRes.body.modelVersion).toMatch(/^tie-ml-v2\./);
    expect(evalRes.body.suitability.overallScore).toBeGreaterThanOrEqual(75);
    expect(evalRes.body.recommendations).toHaveLength(3);
    expect(evalRes.body.costEstimate.expectedVariancePct).toBeLessThan(5.0);
    expect(evalRes.body.costEstimate.grandTotalCost).toBeGreaterThan(0);

    // Retrieve saved report by referenceCode
    const getReportRes = await request(app.getHttpServer())
      .get(`/api/v1/land-evaluations/${evalRes.body.referenceCode}`)
      .expect(200);

    expect(getReportRes.body.referenceCode).toBe(evalRes.body.referenceCode);
    expect(getReportRes.body.engineMode).toBe('ml-random-forest');
    expect(getReportRes.body.parcel.boundaryGeoJson?.type).toBe('Polygon');

    // Evaluate custom map pin coordinates (PostGIS nearest interpolation + custom parcel creation)
    const customCoordRes = await request(app.getHttpServer())
      .post('/api/v1/land-evaluations/evaluate')
      .send({
        latitude: 21.0885,
        longitude: 105.3745,
        areaM2: 2100,
        intendedUseSlug: 'hybrid-home',
        targetBedrooms: 2,
        finishTier: 'signature',
      })
      .expect(201);

    createdEvalIds.push(customCoordRes.body.id);
    if (String(customCoordRes.body.parcel?.parcelCode || '').startsWith('TIE-CUSTOM-')) {
      createdCustomParcelCodes.push(customCoordRes.body.parcel.parcelCode);
    }

    expect(customCoordRes.body.engineMode).toBe('ml-random-forest');
    expect(customCoordRes.body.parcel.boundaryGeoJson?.type).toBe('Polygon');
  });

  it('activates deterministic geotechnical fallback cleanly when ML service is unreachable (0 HTTP 500)', async () => {
    process.env.ML_SERVICE_URL = 'http://127.0.0.1:19999';
    process.env.ML_TIMEOUT_MS = '350';

    try {
      const fallbackRes = await request(app.getHttpServer())
        .post('/api/v1/land-evaluations/evaluate')
        .send({
          parcelCode: 'TIE-LP-DALAT-01',
          intendedUseSlug: 'second-home',
          targetBedrooms: 2,
          finishTier: 'signature',
        })
        .expect(201);

      createdEvalIds.push(fallbackRes.body.id);

      expect(fallbackRes.body.engineMode).toBe('deterministic-fallback');
      expect(fallbackRes.body.suitability.overallScore).toBeGreaterThan(70);
      expect(fallbackRes.body.recommendations).toHaveLength(3);
      expect(fallbackRes.body.costEstimate.grandTotalCost).toBeGreaterThan(0);
    } finally {
      process.env.ML_SERVICE_URL = liveMlUrl;
      process.env.ML_TIMEOUT_MS = '2500';
    }
  });
});
