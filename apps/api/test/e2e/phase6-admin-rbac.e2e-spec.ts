import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { loadBackendEnv } from '../../src/common/env-loader.util';
import { PrismaExceptionFilter } from '../../src/common/prisma-exception.filter';
import { PrismaService } from '../../src/prisma/prisma.service';

loadBackendEnv();

describe('TIE Backend Phase 6 E2E Suite (Admin Portal RBAC, CSV Export & PostGIS Parcels CRUD)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const runId = Date.now();
  const testParcelCode = `TIE-LP-E2E-${String(runId).slice(-5)}`;
  const testEmail = `e2e-admin-${runId}@tie.vn`;

  const createdLeadIds: string[] = [];
  const createdEstimateIds: string[] = [];
  const createdEvalIds: string[] = [];
  let createdParcelId: string | null = null;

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
      if (createdEvalIds.length > 0) {
        await prisma.landSuitabilityEvaluation.deleteMany({
          where: { id: { in: createdEvalIds } },
        });
      }
      if (createdParcelId) {
        await prisma.landSuitabilityEvaluation.deleteMany({
          where: { landParcelId: createdParcelId },
        });
        await prisma.landParcel.deleteMany({
          where: { id: createdParcelId },
        });
      }
      await prisma.landParcel.deleteMany({
        where: { parcelCode: testParcelCode },
      });
      if (createdLeadIds.length > 0) {
        await prisma.leadSubmission.deleteMany({
          where: { id: { in: createdLeadIds } },
        });
      }
      if (createdEstimateIds.length > 0) {
        await prisma.projectEstimate.deleteMany({
          where: { id: { in: createdEstimateIds } },
        });
      }
      // Reset refresh tokens on seeded accounts so DB stays spotless
      await prisma.user.updateMany({
        where: { email: { in: ['admin@tie.vn', 'demo@tie.vn'] } },
        data: { refreshTokenHash: null },
      });
    }
    if (app) {
      await app.close();
    }
  });

  it('exposes /api/v1/admin/* endpoints in Swagger OpenAPI spec', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200);

    expect(res.body.paths['/api/v1/admin/overview']).toBeDefined();
    expect(res.body.paths['/api/v1/admin/leads']).toBeDefined();
    expect(res.body.paths['/api/v1/admin/leads/export']).toBeDefined();
    expect(res.body.paths['/api/v1/admin/estimates']).toBeDefined();
    expect(res.body.paths['/api/v1/admin/estimates/export']).toBeDefined();
    expect(res.body.paths['/api/v1/admin/evaluations']).toBeDefined();
    expect(res.body.paths['/api/v1/admin/parcels']).toBeDefined();
    expect(res.body.paths['/api/v1/admin/parcels/{id}']).toBeDefined();
  });

  it('enforces strict RBAC: 401 without token and 403 Forbidden for CLIENT role', async () => {
    await request(app.getHttpServer()).get('/api/v1/admin/overview').expect(401);

    const clientLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'demo@tie.vn', password: 'TieDemo@2026!' })
      .expect(200);
    const clientToken: string = clientLogin.body.accessToken;
    expect(clientLogin.body.user.role).toBe('CLIENT');

    await request(app.getHttpServer())
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${clientToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/v1/admin/leads')
      .set('Authorization', `Bearer ${clientToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .post('/api/v1/admin/parcels')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({ parcelCode: 'TIE-LP-BLOCK-01' })
      .expect(403);
  });

  it('executes full ADMIN workflow: Overview, Leads/Estimates CSV formula-safe export, Evaluations & PostGIS Parcels CRUD with 409 lock', async () => {
    // 1. Login as seeded ADMIN
    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@tie.vn', password: 'TieAdmin@2026!' })
      .expect(200);
    expect(adminLogin.body.user.role).toBe('ADMIN');
    const adminToken: string = adminLogin.body.accessToken;

    // 2. GET /admin/overview
    const overviewRes = await request(app.getHttpServer())
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(overviewRes.body.counts.catalogLandParcels).toBeGreaterThanOrEqual(24);
    expect(overviewRes.body.counts.admins).toBeGreaterThanOrEqual(1);
    expect(overviewRes.body.systemHealth.database).toBe('ok');
    expect(overviewRes.body.systemHealth.postgisVersion).toBeTruthy();
    expect(['online', 'offline']).toContain(overviewRes.body.systemHealth.mlService.status);

    // 3. Seed 1 formula-injection lead and 1 project estimate, then verify admin listing & CSV export
    const leadRes = await request(app.getHttpServer())
      .post('/api/v1/leads/contact')
      .send({
        fullName: '=CMD|calc',
        email: testEmail,
        partnershipType: 'Developer',
        message: 'Testing formula safety & admin listing.',
      })
      .expect(201);
    createdLeadIds.push(leadRes.body.id);

    const estRes = await request(app.getHttpServer())
      .post('/api/v1/estimator/submit')
      .send({
        clientName: '+ADMIN_EST_TEST',
        clientEmail: testEmail,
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

    const leadsListRes = await request(app.getHttpServer())
      .get(`/api/v1/admin/leads?type=CONTACT&q=${encodeURIComponent(testEmail)}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(leadsListRes.body.items).toHaveLength(1);
    expect(leadsListRes.body.items[0].email).toBe(testEmail);

    const leadsCsvRes = await request(app.getHttpServer())
      .get(`/api/v1/admin/leads/export?q=${encodeURIComponent(testEmail)}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(leadsCsvRes.headers['content-type']).toContain('text/csv');
    expect(leadsCsvRes.headers['content-disposition']).toContain('tie-leads.csv');
    expect(leadsCsvRes.text.startsWith('\uFEFF')).toBe(true);
    expect(leadsCsvRes.text).toContain("'=CMD|calc");

    const estListRes = await request(app.getHttpServer())
      .get(`/api/v1/admin/estimates?q=${encodeURIComponent(testEmail)}&standardPlanSlug=medium-bar`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(estListRes.body.items).toHaveLength(1);

    const estCsvRes = await request(app.getHttpServer())
      .get(`/api/v1/admin/estimates/export?q=${encodeURIComponent(testEmail)}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(estCsvRes.headers['content-type']).toContain('text/csv');
    expect(estCsvRes.text).toContain("'+ADMIN_EST_TEST");

    // 4. Parcel validation guards: TIE-CUSTOM-* -> 400, unclosed GeoJSON -> 400, bowtie self-intersection -> 400
    const baseParcelPayload = {
      parcelCode: testParcelCode,
      title: 'Đồi thông Yên Bài — E2E Admin Parcel',
      regionCode: 'VN-BAVI',
      addressText: 'Yên Bài, Ba Vì, Hà Nội',
      areaM2: 1950,
      elevationM: 215,
      slopeDeg: 8.4,
      aspectDeg: 160,
      ndvi: 0.72,
      mndwi: -0.22,
      distRoadM: 60,
      distPowerM: 75,
      distWaterM: 240,
      floodRiskIndex: 0.05,
      latitude: 21.0842,
      longitude: 105.3691,
    };

    await request(app.getHttpServer())
      .post('/api/v1/admin/parcels')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...baseParcelPayload, parcelCode: 'TIE-CUSTOM-999' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/admin/parcels')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...baseParcelPayload,
        boundaryGeoJson: {
          type: 'Polygon',
          coordinates: [
            [
              [105.3688, 21.084],
              [105.3694, 21.084],
              [105.3694, 21.0844],
              [105.3688, 21.0844],
            ],
          ],
        },
      })
      .expect(400);

    // Self-intersecting bowtie polygon -> fails PostGIS ST_IsValid -> must return 400 (never 500)
    await request(app.getHttpServer())
      .post('/api/v1/admin/parcels')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...baseParcelPayload,
        boundaryGeoJson: {
          type: 'Polygon',
          coordinates: [
            [
              [105.3688, 21.084],
              [105.3694, 21.0844],
              [105.3694, 21.084],
              [105.3688, 21.0844],
              [105.3688, 21.084],
            ],
          ],
        },
      })
      .expect(400);

    // 5. Create valid parcel -> 201 + verify PostGIS Point & Polygon + visibility in public Land Evaluator
    const createRes = await request(app.getHttpServer())
      .post('/api/v1/admin/parcels')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(baseParcelPayload)
      .expect(201);

    createdParcelId = createRes.body.id;
    expect(createRes.body.parcelCode).toBe(testParcelCode);
    expect(createRes.body.boundaryGeoJson?.type).toBe('Polygon');

    // Duplicate parcelCode -> 409 Conflict
    await request(app.getHttpServer())
      .post('/api/v1/admin/parcels')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(baseParcelPayload)
      .expect(409);

    const postgisRows = await prisma.$queryRaw<
      Array<{ hasGeom: boolean; isValidBoundary: boolean; lat: number; lng: number }>
    >(Prisma.sql`
      SELECT
        (geom IS NOT NULL) AS "hasGeom",
        ST_IsValid(boundary) AS "isValidBoundary",
        ST_Y(geom)::double precision AS "lat",
        ST_X(geom)::double precision AS "lng"
      FROM land_parcels
      WHERE id = ${createdParcelId}
    `);
    expect(postgisRows[0]?.hasGeom).toBe(true);
    expect(postgisRows[0]?.isValidBoundary).toBe(true);
    expect(postgisRows[0]?.lat).toBeCloseTo(21.0842, 4);
    expect(postgisRows[0]?.lng).toBeCloseTo(105.3691, 4);

    // Confirm parcel immediately appears in public Land Evaluator catalog
    const publicParcelsRes = await request(app.getHttpServer())
      .get('/api/v1/land-evaluations/parcels?regionCode=VN-BAVI')
      .expect(200);
    const foundInPublic = (publicParcelsRes.body as Array<{ parcelCode: string }>).some(
      (p) => p.parcelCode === testParcelCode
    );
    expect(foundInPublic).toBe(true);

    // 6. PATCH parcel (invalid UUID -> 400; valid update -> 200 & PostGIS resync)
    await request(app.getHttpServer())
      .patch('/api/v1/admin/parcels/not-a-valid-uuid')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ slopeDeg: 9.2 })
      .expect(400);

    const patchRes = await request(app.getHttpServer())
      .patch(`/api/v1/admin/parcels/${createdParcelId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Đồi thông Yên Bài — Updated',
        slopeDeg: 9.2,
        latitude: 21.0865,
        longitude: 105.3712,
      })
      .expect(200);
    expect(patchRes.body.slopeDeg).toBe(9.2);
    expect(patchRes.body.latitude).toBeCloseTo(21.0865, 4);

    // 7. Create a Land Evaluation linked to this parcel -> check GET /admin/evaluations -> DELETE must return 409!
    const evalRes = await request(app.getHttpServer())
      .post('/api/v1/land-evaluations/evaluate')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        parcelCode: testParcelCode,
        intendedUseSlug: 'second-home',
        targetBedrooms: 2,
        finishTier: 'signature',
      })
      .expect(201);
    createdEvalIds.push(evalRes.body.id);

    const adminEvalsRes = await request(app.getHttpServer())
      .get(`/api/v1/admin/evaluations?q=${encodeURIComponent(testParcelCode)}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(adminEvalsRes.body.items).toHaveLength(1);
    expect(adminEvalsRes.body.items[0].referenceCode).toBe(evalRes.body.referenceCode);

    // DELETE while linked evaluation exists -> 409 Conflict
    await request(app.getHttpServer())
      .delete(`/api/v1/admin/parcels/${createdParcelId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(409);

    // Remove linked evaluation -> DELETE succeeds 200 -> repeat DELETE returns 404
    await prisma.landSuitabilityEvaluation.delete({ where: { id: evalRes.body.id } });
    const evalIdx = createdEvalIds.indexOf(evalRes.body.id);
    if (evalIdx >= 0) createdEvalIds.splice(evalIdx, 1);

    const deleteRes = await request(app.getHttpServer())
      .delete(`/api/v1/admin/parcels/${createdParcelId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(deleteRes.body).toEqual({ deleted: true, id: createdParcelId });

    await request(app.getHttpServer())
      .delete(`/api/v1/admin/parcels/${createdParcelId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);

    createdParcelId = null;
  });
});
