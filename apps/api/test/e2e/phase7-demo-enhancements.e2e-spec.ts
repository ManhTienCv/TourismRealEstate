import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { loadBackendEnv } from '../../src/common/env-loader.util';
import { PrismaExceptionFilter } from '../../src/common/prisma-exception.filter';
import { PrismaService } from '../../src/prisma/prisma.service';

loadBackendEnv();

describe('TIE Backend Phase 7 E2E Suite (Parcel Compare, My Evaluations & My Estimates)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const createdEvalIds: string[] = [];
  const createdEstimateIds: string[] = [];

  beforeAll(async () => {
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
      .setVersion('1.0.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);

    await app.init();
    prisma = app.get(PrismaService);
    expect(prisma.isConnected).toBe(true);
  });

  afterAll(async () => {
    if (prisma?.isConnected) {
      if (createdEstimateIds.length > 0) {
        await prisma.projectEstimate.deleteMany({
          where: { id: { in: createdEstimateIds } },
        });
      }
      if (createdEvalIds.length > 0) {
        await prisma.landSuitabilityEvaluation.deleteMany({
          where: { id: { in: createdEvalIds } },
        });
      }
      await prisma.user.updateMany({
        where: { email: { in: ['demo@tie.vn', 'admin@tie.vn'] } },
        data: { refreshTokenHash: null },
      });
    }
    if (app) {
      await app.close();
    }
  });

  it('exposes /mine and /compare routes in Swagger and enforces 401 when unauthenticated', async () => {
    const docsRes = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200);

    expect(docsRes.body.paths['/api/v1/land-evaluations/mine']).toBeDefined();
    expect(docsRes.body.paths['/api/v1/land-evaluations/compare']).toBeDefined();
    expect(docsRes.body.paths['/api/v1/estimator/mine']).toBeDefined();

    await request(app.getHttpServer()).get('/api/v1/land-evaluations/mine').expect(401);
    await request(app.getHttpServer()).get('/api/v1/estimator/mine').expect(401);
  });

  it('supports user-isolated /mine history and public 2-to-3 parcel /compare with highlights & validation', async () => {
    // 1. Login as demo@tie.vn and admin@tie.vn
    const demoLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'demo@tie.vn', password: 'TieDemo@2026!' })
      .expect(200);
    const demoToken: string = demoLogin.body.accessToken;

    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@tie.vn', password: 'TieAdmin@2026!' })
      .expect(200);
    const adminToken: string = adminLogin.body.accessToken;

    // 2. Create 2 land evaluations for demo@tie.vn across different regions + 1 for admin@tie.vn
    const eval1 = await request(app.getHttpServer())
      .post('/api/v1/land-evaluations/evaluate')
      .set('Authorization', `Bearer ${demoToken}`)
      .send({
        parcelCode: 'TIE-LP-BAVI-01',
        intendedUseSlug: 'second-home',
        targetBedrooms: 2,
        finishTier: 'signature',
      })
      .expect(201);
    createdEvalIds.push(eval1.body.id);

    const eval2 = await request(app.getHttpServer())
      .post('/api/v1/land-evaluations/evaluate')
      .set('Authorization', `Bearer ${demoToken}`)
      .send({
        parcelCode: 'TIE-LP-DALAT-02',
        intendedUseSlug: 'micro-hospitality',
        targetBedrooms: 3,
        finishTier: 'bespoke',
      })
      .expect(201);
    createdEvalIds.push(eval2.body.id);

    const adminEval = await request(app.getHttpServer())
      .post('/api/v1/land-evaluations/evaluate')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        parcelCode: 'TIE-LP-SOCSON-01',
        intendedUseSlug: 'starter-home',
        targetBedrooms: 1,
        finishTier: 'essential',
      })
      .expect(201);
    createdEvalIds.push(adminEval.body.id);

    const ref1: string = eval1.body.referenceCode;
    const ref2: string = eval2.body.referenceCode;

    // 3. GET /land-evaluations/mine (also verifies empty query strings ?page=&limit= do not trigger "" -> 0)
    const myEvalsRes = await request(app.getHttpServer())
      .get('/api/v1/land-evaluations/mine?page=&limit=')
      .set('Authorization', `Bearer ${demoToken}`)
      .expect(200);

    const myRefCodes = (myEvalsRes.body.items as Array<{ referenceCode: string }>).map(
      (x) => x.referenceCode
    );
    expect(myRefCodes).toContain(ref1);
    expect(myRefCodes).toContain(ref2);
    expect(myRefCodes).not.toContain(adminEval.body.referenceCode);
    expect(myEvalsRes.body.items[0].parcel.boundaryGeoJson?.type).toBe('Polygon');

    // 4. GET /land-evaluations/compare validation (400 & 404) + valid 2-parcel compare
    await request(app.getHttpServer())
      .get(`/api/v1/land-evaluations/compare?refs=${ref1},${ref1.toLowerCase()}`)
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/v1/land-evaluations/compare?refs=R1,R2,R3,R4')
      .expect(400);

    const missingRes = await request(app.getHttpServer())
      .get(`/api/v1/land-evaluations/compare?refs=${ref1},TIE-LSE-NOTFND`)
      .expect(404);
    expect(missingRes.body.missingRefs).toEqual(['TIE-LSE-NOTFND']);

    const compareRes = await request(app.getHttpServer())
      .get(`/api/v1/land-evaluations/compare?refs=${ref2.toLowerCase()},${ref1}`)
      .expect(200);

    expect(compareRes.body.items).toHaveLength(2);
    expect(compareRes.body.items[0].referenceCode).toBe(ref2);
    expect(compareRes.body.items[1].referenceCode).toBe(ref1);
    expect([ref1, ref2]).toContain(compareRes.body.highlights.highestOverallScoreRef);
    expect([ref1, ref2]).toContain(compareRes.body.highlights.highestTopographyRef);
    expect([ref1, ref2]).toContain(compareRes.body.highlights.highestEcologyRef);
    expect([ref1, ref2]).toContain(compareRes.body.highlights.highestInfrastructureRef);
    expect([ref1, ref2]).toContain(compareRes.body.highlights.lowestGrandTotalCostRef);
    expect([ref1, ref2]).toContain(compareRes.body.highlights.lowestSlopeRef);

    // 5. Submit an estimate as demo@tie.vn and verify GET /estimator/mine isolation
    const estRes = await request(app.getHttpServer())
      .post('/api/v1/estimator/submit')
      .set('Authorization', `Bearer ${demoToken}`)
      .send({
        clientName: 'TIE Demo Client',
        clientEmail: 'demo@tie.vn',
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
    createdEstimateIds.push(estRes.body.id);

    const myEstRes = await request(app.getHttpServer())
      .get('/api/v1/estimator/mine?page=&limit=')
      .set('Authorization', `Bearer ${demoToken}`)
      .expect(200);

    expect(myEstRes.body.meta.total).toBeGreaterThanOrEqual(1);
    const foundEst = (myEstRes.body.items as Array<any>).find(
      (item) => item.referenceCode === estRes.body.referenceCode
    );
    expect(foundEst).toBeDefined();
    expect(foundEst.totalCost).toBeGreaterThan(0);
    expect(foundEst.standardPlan?.slug).toBe('medium-bar');
    expect(foundEst.housingSolution?.slug).toBe('second-home');

    // Admin account should not see demo's newly created estimate in /estimator/mine
    const adminEstRes = await request(app.getHttpServer())
      .get('/api/v1/estimator/mine')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const leaked = (adminEstRes.body.items as Array<any>).some(
      (item) => item.referenceCode === estRes.body.referenceCode
    );
    expect(leaked).toBe(false);
  });
});
