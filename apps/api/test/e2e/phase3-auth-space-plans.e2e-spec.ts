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

describe('TIE Backend Phase 3 E2E Suite (Auth JWT Rotation, SpacePlans PostGIS & OptionalJwt)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const runId = Date.now();
  const userAEmail = `e2e-user-a-${runId}@tie.vn`;
  const userBEmail = `e2e-user-b-${runId}@tie.vn`;
  const createdEstimateIds: string[] = [];
  const createdLeadIds: string[] = [];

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
      if (createdLeadIds.length > 0) {
        await prisma.leadSubmission.deleteMany({
          where: { id: { in: createdLeadIds } },
        });
      }
      await prisma.spacePlan.deleteMany({
        where: {
          user: {
            email: { in: [userAEmail, userBEmail] },
          },
        },
      });
      await prisma.leadSubmission.deleteMany({
        where: { email: { in: [userAEmail, userBEmail] } },
      });
      await prisma.user.deleteMany({
        where: { email: { in: [userAEmail, userBEmail] } },
      });
    }
    if (app) {
      await app.close();
    }
  });

  it('GET /api/docs-json exposes Bearer securityScheme and all Auth & SpacePlans endpoints', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200);

    expect(res.body.components?.securitySchemes?.bearer).toBeDefined();
    expect(res.body.paths['/api/v1/auth/register']).toBeDefined();
    expect(res.body.paths['/api/v1/auth/login']).toBeDefined();
    expect(res.body.paths['/api/v1/auth/refresh']).toBeDefined();
    expect(res.body.paths['/api/v1/auth/me']).toBeDefined();
    expect(res.body.paths['/api/v1/auth/logout']).toBeDefined();
    expect(res.body.paths['/api/v1/space-plans']).toBeDefined();
    expect(res.body.paths['/api/v1/space-plans/{id}']).toBeDefined();
  });

  it('authenticates seeded demo@tie.vn account directly via POST /api/v1/auth/login', async () => {
    const demoLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'demo@tie.vn',
        password: 'TieDemo@2026!',
      })
      .expect(200);

    expect(demoLogin.body.user.email).toBe('demo@tie.vn');
    expect(demoLogin.body.user.passwordHash).toBeUndefined();
    expect(demoLogin.body.user.refreshTokenHash).toBeUndefined();
    expect(demoLogin.body.accessToken).toBeTruthy();

    // Cleanly clear demo refresh session after test
    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${demoLogin.body.accessToken}`)
      .expect(200);
  });

  it('executes full lifecycle: anonymous Quiz -> Register auto-link -> Login -> Me -> Refresh Rotation -> SpacePlans PostGIS CRUD -> 403/401/404 -> OptionalJwt Estimate -> Logout', async () => {
    // 1. Anonymous Quiz Lead before registration
    const quizRes = await request(app.getHttpServer())
      .post('/api/v1/leads/quiz')
      .send({
        email: userAEmail,
        fullName: 'E2E User A',
        locationText: 'Livingston Manor, NY',
        answers: { intended_use: 'Second Home', bedrooms: '2 Bed' },
      })
      .expect(201);
    createdLeadIds.push(quizRes.body.id);
    expect(quizRes.body.userId).toBeNull();

    // 2. Register User A with the same email -> auto-links prior Quiz lead
    const regARes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'E2E User A',
        email: `  ${userAEmail.toUpperCase()}  `,
        password: 'UserAPass@2026!',
        phone: '+84911223344',
      })
      .expect(201);

    const userAId: string = regARes.body.user.id;
    expect(regARes.body.user.email).toBe(userAEmail);
    expect(regARes.body.user.passwordHash).toBeUndefined();
    expect(regARes.body.user.refreshTokenHash).toBeUndefined();

    const linkedLead = await prisma.leadSubmission.findUnique({
      where: { id: quizRes.body.id },
    });
    expect(linkedLead?.userId).toBe(userAId);

    // Duplicate registration -> 409 Conflict
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Duplicate User A',
        email: userAEmail,
        password: 'UserAPass@2026!',
      })
      .expect(409);

    // 3. Login wrong password -> 401; valid password -> 200
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: userAEmail, password: 'WrongPassword123!' })
      .expect(401);

    const loginARes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: userAEmail, password: 'UserAPass@2026!' })
      .expect(200);

    const initialRefreshToken: string = loginARes.body.refreshToken;

    // 4. GET /auth/me without token -> 401; with token -> 200 + stats
    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);

    const meRes = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${loginARes.body.accessToken}`)
      .expect(200);

    expect(meRes.body.user.id).toBe(userAId);
    expect(meRes.body.stats).toEqual({
      spacePlansCount: 0,
      estimatesCount: 0,
      leadsCount: 1,
      landEvaluationsCount: 0,
    });

    // 5. Refresh Token Rotation: 1st call succeeds, 2nd call with old token -> 401
    const refreshRes = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: initialRefreshToken })
      .expect(200);

    const userAToken: string = refreshRes.body.accessToken;
    const rotatedRefreshToken: string = refreshRes.body.refreshToken;
    expect(rotatedRefreshToken).not.toBe(initialRefreshToken);

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: initialRefreshToken })
      .expect(401);

    // 6. SpacePlans CRUD + PostGIS geom verification
    await request(app.getHttpServer())
      .post('/api/v1/space-plans')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        name: 'Broken Single Coord',
        standardPlanSlug: 'medium-bar',
        latitude: 41.8144,
      })
      .expect(400);

    const createPlanRes = await request(app.getHttpServer())
      .post('/api/v1/space-plans')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        name: 'Benton Hollow Medium Bar',
        standardPlanSlug: 'medium-bar',
        previewMode: 'axon',
        selectedBedrooms: 2,
        selectedAddons: ['mudroom', 'screened-porch'],
        changeNotes: 'Align main glazing toward creek.',
        latitude: 41.8144426,
        longitude: -74.7799478,
      })
      .expect(201);

    const planId: string = createPlanRes.body.id;
    expect(createPlanRes.body.computedSqft).toBe(1600);
    expect(createPlanRes.body.estimatedCostLow).toBe(514000);
    expect(createPlanRes.body.estimatedCostHigh).toBe(634000);

    // Direct PostGIS SQL verification on space_plans.geom
    const geomCheck1 = await prisma.$queryRaw<
      Array<{ hasGeom: boolean; lat: number; lng: number }>
    >(Prisma.sql`
      SELECT
        (geom IS NOT NULL) AS "hasGeom",
        ST_Y(geom)::double precision AS "lat",
        ST_X(geom)::double precision AS "lng"
      FROM space_plans
      WHERE id = ${planId}
    `);
    expect(geomCheck1[0].hasGeom).toBe(true);
    expect(geomCheck1[0].lat).toBeCloseTo(41.8144426, 5);
    expect(geomCheck1[0].lng).toBeCloseTo(-74.7799478, 5);

    const listPlansRes = await request(app.getHttpServer())
      .get('/api/v1/space-plans')
      .set('Authorization', `Bearer ${userAToken}`)
      .expect(200);
    expect(listPlansRes.body).toHaveLength(1);

    // PATCH SpacePlan: change addons + coordinates -> recomputes pricing & updates PostGIS geom
    const patchPlanRes = await request(app.getHttpServer())
      .patch(`/api/v1/space-plans/${planId}`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        selectedAddons: ['mudroom', 'sauna-deck', 'solar-ready'],
        latitude: 42.0775906,
        longitude: -73.9529126,
      })
      .expect(200);

    // medium-bar (1240, 440k-560k) + mudroom (120, 32k) + sauna-deck (150, 36k) + solar-ready (0, 14k)
    expect(patchPlanRes.body.computedSqft).toBe(1510);
    expect(patchPlanRes.body.estimatedCostLow).toBe(522000);
    expect(patchPlanRes.body.estimatedCostHigh).toBe(642000);

    const geomCheck2 = await prisma.$queryRaw<
      Array<{ hasGeom: boolean; lat: number; lng: number }>
    >(Prisma.sql`
      SELECT
        (geom IS NOT NULL) AS "hasGeom",
        ST_Y(geom)::double precision AS "lat",
        ST_X(geom)::double precision AS "lng"
      FROM space_plans
      WHERE id = ${planId}
    `);
    expect(geomCheck2[0].hasGeom).toBe(true);
    expect(geomCheck2[0].lat).toBeCloseTo(42.0775906, 5);
    expect(geomCheck2[0].lng).toBeCloseTo(-73.9529126, 5);

    // 7. Register User B -> verify 403 Forbidden on cross-user GET/PATCH/DELETE, 401 without token, 404 missing UUID
    const regBRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'E2E User B',
        email: userBEmail,
        password: 'UserBPass@2026!',
      })
      .expect(201);
    const userBToken: string = regBRes.body.accessToken;

    await request(app.getHttpServer())
      .get(`/api/v1/space-plans/${planId}`)
      .set('Authorization', `Bearer ${userBToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/api/v1/space-plans/${planId}`)
      .set('Authorization', `Bearer ${userBToken}`)
      .send({ name: 'Unauthorized Edit' })
      .expect(403);

    await request(app.getHttpServer())
      .delete(`/api/v1/space-plans/${planId}`)
      .set('Authorization', `Bearer ${userBToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get(`/api/v1/space-plans/${planId}`)
      .expect(401);

    await request(app.getHttpServer())
      .get('/api/v1/space-plans/00000000-0000-4000-8000-000000000099')
      .set('Authorization', `Bearer ${userAToken}`)
      .expect(404);

    // 8. OptionalJwtAuthGuard on POST /api/v1/estimator/submit (authenticated vs anonymous)
    const authEstRes = await request(app.getHttpServer())
      .post('/api/v1/estimator/submit')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        clientName: 'E2E User A',
        clientEmail: userAEmail,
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
    createdEstimateIds.push(authEstRes.body.id);

    const savedAuthEst = await prisma.projectEstimate.findUnique({
      where: { id: authEstRes.body.id },
    });
    expect(savedAuthEst?.userId).toBe(userAId);

    const anonEstRes = await request(app.getHttpServer())
      .post('/api/v1/estimator/submit')
      .send({
        clientName: 'Anonymous Visitor',
        clientEmail: 'anon.visitor@tie.vn',
        housingSolutionSlug: 'starter-home',
        standardPlanSlug: 'small-bar',
        landStatus: 'looking',
        customConfig: {
          terrain: 'flat',
          finishTier: 'essential',
          cladding: 'pine',
          addons: [],
        },
      })
      .expect(201);
    createdEstimateIds.push(anonEstRes.body.id);

    const savedAnonEst = await prisma.projectEstimate.findUnique({
      where: { id: anonEstRes.body.id },
    });
    expect(savedAnonEst?.userId).toBeNull();

    // 9. Delete SpacePlan by owner User A -> 200
    const delRes = await request(app.getHttpServer())
      .delete(`/api/v1/space-plans/${planId}`)
      .set('Authorization', `Bearer ${userAToken}`)
      .expect(200);
    expect(delRes.body).toEqual({ deleted: true, id: planId });

    // 10. Logout User A -> subsequent refresh with rotatedRefreshToken must fail 401
    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${userAToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rotatedRefreshToken })
      .expect(401);
  });
});
