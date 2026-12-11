import { ChildProcess, spawn } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaExceptionFilter } from '../../src/common/prisma-exception.filter';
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

async function waitForMlHealth(url: string, timeoutMs = 25000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${url}/health`, {
        signal: AbortSignal.timeout(1200),
      });
      if (res.ok) return;
    } catch {
      // Wait and retry
    }
    await new Promise((r) => setTimeout(r, 350));
  }
  throw new Error(`Timed out waiting for Python ML service at ${url}/health`);
}

describe('Phase 9.1 E2E Suite (PostGIS Reference Layers + 4-Model tie-ml-v2.0.0 + Real SHAP TreeExplainer)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let mlProcess: ChildProcess | null = null;

  const mlPort = 18091;
  const liveMlUrl = `http://127.0.0.1:${mlPort}`;
  const createdEvalIds: string[] = [];
  const createdCustomParcelCodes: string[] = [];

  const validBaviPolygon = {
    type: 'Polygon',
    coordinates: [
      [
        [105.3669, 21.0833],
        [105.3674, 21.0833],
        [105.3674, 21.0837],
        [105.3669, 21.0837],
        [105.3669, 21.0833],
      ],
    ],
  };

  const selfIntersectingBowtiePolygon = {
    type: 'Polygon',
    coordinates: [
      [
        [105.3668, 21.0832],
        [105.3676, 21.0838],
        [105.3676, 21.0832],
        [105.3668, 21.0838],
        [105.3668, 21.0832],
      ],
    ],
  };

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

    await waitForMlHealth(liveMlUrl, 25000);
    process.env.ML_SERVICE_URL = liveMlUrl;
    process.env.ML_TIMEOUT_MS = '2500';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalFilters(new PrismaExceptionFilter());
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
      .setVersion('2.0.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);

    await app.init();
    prisma = app.get(PrismaService);
    expect(prisma.isConnected).toBe(true);
  }, 40000);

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

  it('verifies gis_reference_features PostGIS table (105 valid geometries across 5 layers + GiST index) and Swagger docs', async () => {
    const sqlStats = await prisma.$queryRaw<
      Array<{
        total: number;
        withGeom: number;
        layerCount: number;
        regionCount: number;
        allValid: boolean;
      }>
    >(Prisma.sql`
      SELECT
        count(*)::int AS "total",
        count(geom)::int AS "withGeom",
        count(DISTINCT layer_type)::int AS "layerCount",
        count(DISTINCT region_code)::int AS "regionCount",
        bool_and(ST_IsValid(geom)) AS "allValid"
      FROM gis_reference_features
    `);

    expect(sqlStats[0]).toEqual({
      total: 105,
      withGeom: 105,
      layerCount: 5,
      regionCount: 7,
      allValid: true,
    });

    const idxRows = await prisma.$queryRaw<Array<{ indexname: string }>>(Prisma.sql`
      SELECT indexname
      FROM pg_indexes
      WHERE tablename = 'gis_reference_features'
        AND indexname = 'idx_gis_ref_geom_gist'
    `);
    expect(idxRows).toHaveLength(1);

    const swaggerRes = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200);
    expect(
      swaggerRes.body.paths['/api/v1/land-evaluations/extract-spatial-features']
    ).toBeDefined();
    expect(swaggerRes.body.paths['/api/v1/land-evaluations/model-benchmark']).toBeDefined();
  });

  it('POST /extract-spatial-features extracts PostGIS area/KNN/buffer/intersects for Polygon & Point and rejects invalid bowtie with 400', async () => {
    const polyRes = await request(app.getHttpServer())
      .post('/api/v1/land-evaluations/extract-spatial-features')
      .send({ boundaryGeoJson: validBaviPolygon })
      .expect(200);

    expect(polyRes.body.regionCode).toBe('VN-BAVI');
    expect(polyRes.body.parcelMorphology.isPolygonInput).toBe(true);
    expect(polyRes.body.parcelMorphology.areaM2).toBeGreaterThan(1500);
    expect(polyRes.body.parcelMorphology.perimeterM).toBeGreaterThan(100);
    expect(polyRes.body.parcelMorphology.compactnessIndex).toBeGreaterThan(0.5);
    expect(polyRes.body.nearestRoad?.featureCode).toMatch(/^GIS-VN-BAVI-ROAD-/);
    expect(polyRes.body.nearestWater?.featureCode).toMatch(/^GIS-VN-BAVI-WATER-/);
    expect(polyRes.body.nearestTourism?.featureCode).toMatch(/^GIS-VN-BAVI-TOUR-/);
    expect(polyRes.body.terrainZone?.matchedBy).toBe('ST_Intersects');
    expect(polyRes.body.bufferMetrics.amenityCount1km).toBeGreaterThanOrEqual(1);
    expect(polyRes.body.bufferMetrics.amenityCount3km).toBeGreaterThanOrEqual(
      polyRes.body.bufferMetrics.amenityCount1km
    );
    expect(polyRes.body.bufferMetrics.tourismCount3km).toBeGreaterThanOrEqual(1);
    expect(polyRes.body.postgisQueryMs).toBeLessThan(600);

    // Point input in Da Lat
    const pointRes = await request(app.getHttpServer())
      .post('/api/v1/land-evaluations/extract-spatial-features')
      .send({ latitude: 11.8945, longitude: 108.5082, areaM2: 2250 })
      .expect(200);

    expect(pointRes.body.regionCode).toBe('VN-DALAT');
    expect(pointRes.body.parcelMorphology.isPolygonInput).toBe(false);
    expect(pointRes.body.nearestRoad?.featureCode).toMatch(/^GIS-VN-DALAT-ROAD-/);
    expect(pointRes.body.terrainZone?.matchedBy).toBe('ST_Intersects');

    // Self-intersecting bowtie polygon -> 400 Bad Request via ST_IsValid (zero 500!)
    const bowtieRes = await request(app.getHttpServer())
      .post('/api/v1/land-evaluations/extract-spatial-features')
      .send({ boundaryGeoJson: selfIntersectingBowtiePolygon })
      .expect(400);
    expect(String(bowtieRes.body.message)).toMatch(/ST_IsValid|Invalid GeoJSON/i);
  });

  it('GET /model-benchmark returns live 4-algorithm GroupKFold metrics, GIS ablation & >=200-scenario Top-3 >= 85%', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/land-evaluations/model-benchmark')
      .expect(200);

    expect(res.body.source).toBe('live-ml-service');
    expect(res.body.modelVersion).toBe('tie-ml-v2.0.0');
    expect(res.body.metrics.spatialGroupKFoldBenchmark).toHaveLength(4);
    expect(res.body.metrics.gisAblation.gisLift.deltaR2).toBeGreaterThan(0.5);
    expect(
      res.body.metrics.recommendationScenarioValidation.scenarioCount
    ).toBeGreaterThanOrEqual(200);
    expect(
      res.body.metrics.recommendationScenarioValidation.standardTop3Accuracy
    ).toBeGreaterThanOrEqual(0.85);
  });

  it('POST /evaluate accepts drawn boundaryGeoJson, computes real Vietnamese SHAP TreeExplainer & persists full report', async () => {
    const evalRes = await request(app.getHttpServer())
      .post('/api/v1/land-evaluations/evaluate')
      .send({
        boundaryGeoJson: validBaviPolygon,
        intendedUseSlug: 'second-home',
        targetBedrooms: 2,
        finishTier: 'signature',
        budgetUsd: 560000,
      })
      .expect(201);

    createdEvalIds.push(evalRes.body.id);
    if (String(evalRes.body.parcel?.parcelCode || '').startsWith('TIE-CUSTOM-')) {
      createdCustomParcelCodes.push(evalRes.body.parcel.parcelCode);
    }

    expect(evalRes.body.engineMode).toBe('ml-random-forest');
    expect(evalRes.body.modelVersion).toBe('tie-ml-v2.0.0');
    expect(evalRes.body.parcel.boundaryGeoJson?.type).toBe('Polygon');
    expect(evalRes.body.spatialExtraction?.nearestRoad?.featureCode).toMatch(
      /^GIS-VN-BAVI-ROAD-/
    );
    expect(evalRes.body.recommendedHousingSolutionSlug).toBeTruthy();
    expect(evalRes.body.housingSolutionRecommendations).toHaveLength(3);
    expect(evalRes.body.recommendations).toHaveLength(3);
    expect(evalRes.body.suitability.shapExplanations.length).toBeGreaterThanOrEqual(3);
    for (const exp of evalRes.body.suitability.shapExplanations) {
      expect(['positive', 'negative']).toContain(exp.direction);
      expect(typeof exp.shapValue).toBe('number');
      expect(exp.explanationVi.length).toBeGreaterThan(15);
    }

    // Retrieve saved report and confirm SHAP & spatial extraction persisted intact
    const getRes = await request(app.getHttpServer())
      .get(`/api/v1/land-evaluations/${evalRes.body.referenceCode}`)
      .expect(200);

    expect(getRes.body.modelVersion).toBe('tie-ml-v2.0.0');
    expect(getRes.body.suitability.shapExplanations.length).toBeGreaterThanOrEqual(3);
    expect(getRes.body.recommendedHousingSolutionSlug).toBe(
      evalRes.body.recommendedHousingSolutionSlug
    );
    expect(getRes.body.spatialExtraction?.nearestRoad?.featureCode).toBe(
      evalRes.body.spatialExtraction?.nearestRoad?.featureCode
    );
  });

  it('handles deterministic-fallback cleanly with Vietnamese SHAP explanations when ML service is down', async () => {
    process.env.ML_SERVICE_URL = 'http://127.0.0.1:19998';
    process.env.ML_TIMEOUT_MS = '350';
    try {
      const res = await request(app.getHttpServer())
        .post('/api/v1/land-evaluations/evaluate')
        .send({
          parcelCode: 'TIE-LP-BAVI-01',
          intendedUseSlug: 'second-home',
          targetBedrooms: 2,
          finishTier: 'signature',
        })
        .expect(201);

      createdEvalIds.push(res.body.id);
      expect(res.body.engineMode).toBe('deterministic-fallback');
      expect(res.body.suitability.shapExplanations.length).toBeGreaterThanOrEqual(3);
      expect(res.body.recommendedHousingSolutionSlug).toBeTruthy();
    } finally {
      process.env.ML_SERVICE_URL = liveMlUrl;
      process.env.ML_TIMEOUT_MS = '2500';
    }
  });
});
