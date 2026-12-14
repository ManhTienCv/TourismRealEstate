import * as path from 'path';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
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

describe('Phase D E2E — Smart Briefing, Guest-then-Register Lead Sync, RBAC & Mini-CRM', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminToken: string;

  const uniqueTs = Date.now();
  const guestQuizEmail = `PhaseD.Guest.${uniqueTs}@tie.vn`;
  const guestQuizPassword = 'TiePhaseD#2026!Qa';
  const fallbackQuizEmail = `phased.fallback.${uniqueTs}@tie.vn`;
  const createdLeadIds: string[] = [];
  let createdUserId: string | null = null;

  let baviLeadId = '';
  let baviRefCode = '';
  let registeredClientToken = '';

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
  });

  afterAll(async () => {
    if (prisma?.isConnected) {
      if (createdLeadIds.length > 0) {
        await prisma.leadSubmission.deleteMany({
          where: { id: { in: createdLeadIds } },
        });
      }
      if (createdUserId) {
        await prisma.user.deleteMany({
          where: { id: createdUserId },
        });
      }
    }
    await app?.close();
  });

  it('1. Guest submits Ba Vi Quiz -> GET /leads/quiz/:ref/briefing returns PostGIS VN-BAVI parcels, top Standards, VN projects & ZERO PII', async () => {
    const submitRes = await request(app.getHttpServer())
      .post('/api/v1/leads/quiz')
      .send({
        email: guestQuizEmail,
        fullName: 'Nguyen Minh Phuc',
        phone: '0911223344',
        locationText: 'Ba Vì, Hà Nội',
        answers: {
          first_name: 'Phuc',
          last_name: 'Nguyen Minh',
          user_email: guestQuizEmail,
          phone_number: '0911223344',
          location: 'Ba Vì, Hà Nội',
          'own-land': 'no',
          use_case: 'second_home',
          budget: '500k_750k',
          bedroom: 'two_bedrooms',
          timing: 'next_couple_months',
          standard_base: 'dogtrot',
          inspiration: 'https://pinterest.com/tie/bavi-retreat',
          concerns: ['project_finances'],
        },
      })
      .expect(201);

    expect(submitRes.body.referenceCode).toMatch(/^TIE-QUIZ-[A-F0-9]{6}$/);
    baviLeadId = submitRes.body.id;
    baviRefCode = submitRes.body.referenceCode;
    createdLeadIds.push(baviLeadId);

    const briefingRes = await request(app.getHttpServer())
      .get(`/api/v1/leads/quiz/${encodeURIComponent(baviRefCode)}/briefing?locale=vi`)
      .expect(200);

    expect(briefingRes.body.referenceCode).toBe(baviRefCode);
    expect(briefingRes.body.status).toBe('NEW');
    expect(briefingRes.body.isRegionFallback).toBe(false);
    expect(briefingRes.body.extractedProfile.matchedRegionCode).toBe('VN-BAVI');
    expect(briefingRes.body.extractedProfile.intendedUseSlug).toBe('second-home');
    expect(briefingRes.body.recommendedParcels.length).toBeGreaterThanOrEqual(2);
    expect(briefingRes.body.recommendedParcels[0].regionCode).toBe('VN-BAVI');
    expect(briefingRes.body.recommendedStandards).toHaveLength(2);
    expect(briefingRes.body.recommendedStandards[0].slug).toBe('dogtrot');
    expect(briefingRes.body.referenceVnProjects.length).toBeGreaterThanOrEqual(1);

    // Strictly verify ZERO PII or internal notes leakage on public briefing endpoint
    const serialized = JSON.stringify(briefingRes.body).toLowerCase();
    expect(serialized).not.toContain(guestQuizEmail.toLowerCase());
    expect(serialized).not.toContain('0911223344');
    expect(serialized).not.toContain('nguyen minh phuc');
    expect(briefingRes.body.email).toBeUndefined();
    expect(briefingRes.body.phone).toBeUndefined();
    expect(briefingRes.body.fullName).toBeUndefined();
    expect(briefingRes.body.firstName).toBeUndefined();
    expect(briefingRes.body.adminNotes).toBeUndefined();
    expect(briefingRes.body.assignedTo).toBeUndefined();

    // Unknown referenceCode must return 404
    await request(app.getHttpServer())
      .get('/api/v1/leads/quiz/TIE-QUIZ-000000/briefing')
      .expect(404);
  });

  it('2. Unmapped province in Quiz falls back gracefully to 3 representative Vietnam parcels (never empty)', async () => {
    const submitRes = await request(app.getHttpServer())
      .post('/api/v1/leads/quiz')
      .send({
        email: fallbackQuizEmail,
        fullName: 'Le Thu Ha',
        locationText: 'Tam Đảo, Vĩnh Phúc',
        answers: {
          location: 'Tam Đảo, Vĩnh Phúc',
          'own-land': 'yes',
          use_case: 'microhospitality',
          budget: '750k_1mm',
          bedroom: 'three_bedrooms',
          standard_base: 'im_looking_for_something_more_custom',
        },
      })
      .expect(201);

    createdLeadIds.push(submitRes.body.id);

    const briefingRes = await request(app.getHttpServer())
      .get(`/api/v1/leads/quiz/${encodeURIComponent(submitRes.body.referenceCode)}/briefing`)
      .expect(200);

    expect(briefingRes.body.isRegionFallback).toBe(true);
    expect(briefingRes.body.extractedProfile.matchedRegionCode).toBeNull();
    expect(briefingRes.body.extractedProfile.isCustomDesignRequested).toBe(true);
    expect(briefingRes.body.recommendedParcels).toHaveLength(3);
    for (const parcel of briefingRes.body.recommendedParcels) {
      expect(parcel.regionCode.startsWith('VN-')).toBe(true);
    }
  });

  it('3. Guest who later registers with the same email (case-insensitive) immediately sees their prior Quiz in GET /leads/mine without adminNotes', async () => {
    await request(app.getHttpServer()).get('/api/v1/leads/mine').expect(401);

    const regRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: guestQuizEmail.toLowerCase(),
        password: guestQuizPassword,
        fullName: 'Nguyen Minh Phuc',
      })
      .expect(201);

    registeredClientToken = regRes.body.accessToken;
    createdUserId = regRes.body.user.id;

    const mineRes = await request(app.getHttpServer())
      .get('/api/v1/leads/mine?page=1&limit=10')
      .set('Authorization', `Bearer ${registeredClientToken}`)
      .expect(200);

    expect(mineRes.body.meta.total).toBeGreaterThanOrEqual(1);
    const matched = mineRes.body.items.find(
      (item: { referenceCode: string }) => item.referenceCode === baviRefCode
    );
    expect(matched).toBeDefined();
    expect(matched.status).toBe('NEW');
    expect(matched.adminNotes).toBeUndefined();
    expect(matched.assignedTo).toBeUndefined();
  });

  it('4. PATCH /api/v1/admin/leads/:id enforces ADMIN RBAC (403 for CLIENT) and updates CRM status/notes for ADMIN', async () => {
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/leads/${baviLeadId}`)
      .set('Authorization', `Bearer ${registeredClientToken}`)
      .send({ status: 'CONTACTED' })
      .expect(403);

    const patchRes = await request(app.getHttpServer())
      .patch(`/api/v1/admin/leads/${baviLeadId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'EVALUATING',
        assignedTo: 'KTS. Tran Minh Khoa',
        adminNotes: '=HYPERLINK("http://evil.local") Internal secret note',
      })
      .expect(200);

    expect(patchRes.body.status).toBe('EVALUATING');
    expect(patchRes.body.assignedTo).toBe('KTS. Tran Minh Khoa');
    expect(patchRes.body.adminNotes).toContain('Internal secret note');
  });

  it('5. Updated CRM status syncs to client GET /leads/mine while internal adminNotes remain strictly hidden', async () => {
    const mineRes = await request(app.getHttpServer())
      .get('/api/v1/leads/mine')
      .set('Authorization', `Bearer ${registeredClientToken}`)
      .expect(200);

    const matched = mineRes.body.items.find(
      (item: { referenceCode: string }) => item.referenceCode === baviRefCode
    );
    expect(matched).toBeDefined();
    expect(matched.status).toBe('EVALUATING');
    expect(matched.adminNotes).toBeUndefined();
    expect(matched.assignedTo).toBeUndefined();

    const rawBody = JSON.stringify(mineRes.body);
    expect(rawBody).not.toContain('Internal secret note');
    expect(rawBody).not.toContain('KTS. Tran Minh Khoa');

    // Public briefing also reflects synced status and never exposes adminNotes
    const briefingRes = await request(app.getHttpServer())
      .get(`/api/v1/leads/quiz/${encodeURIComponent(baviRefCode)}/briefing`)
      .expect(200);
    expect(briefingRes.body.status).toBe('EVALUATING');
    expect(JSON.stringify(briefingRes.body)).not.toContain('Internal secret note');
  });

  it('6. Admin GET /admin/leads?status=EVALUATING & CSV export include Status/Assigned To/Admin Notes with formula neutralization', async () => {
    const listRes = await request(app.getHttpServer())
      .get(`/api/v1/admin/leads?status=EVALUATING&q=${encodeURIComponent(guestQuizEmail.toLowerCase())}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(listRes.body.items.length).toBeGreaterThanOrEqual(1);
    expect(listRes.body.items[0].status).toBe('EVALUATING');
    expect(listRes.body.items[0].assignedTo).toBe('KTS. Tran Minh Khoa');

    const csvRes = await request(app.getHttpServer())
      .get(`/api/v1/admin/leads/export?status=EVALUATING&q=${encodeURIComponent(guestQuizEmail.toLowerCase())}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(csvRes.text).toContain('Status');
    expect(csvRes.text).toContain('Assigned To');
    expect(csvRes.text).toContain('Admin Notes');
    expect(csvRes.text).toContain('EVALUATING');
    expect(csvRes.text).toContain(`'=HYPERLINK(""http://evil.local"") Internal secret note`);
  });
});
