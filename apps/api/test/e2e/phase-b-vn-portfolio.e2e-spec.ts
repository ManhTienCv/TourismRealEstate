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

describe('Phase B E2E — Real Vietnam Portfolio Localization & PostGIS Priority', () => {
  let app: INestApplication;
  let prisma: PrismaService;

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
    expect(prisma.isConnected).toBe(true);
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('GET /api/v1/portfolio prioritizes all 13 real Vietnam projects first while preserving all 112 US benchmarks', async () => {
    const allRes = await request(app.getHttpServer())
      .get('/api/v1/portfolio')
      .expect(200);

    expect(Array.isArray(allRes.body)).toBe(true);
    expect(allRes.body).toHaveLength(125);

    const first13 = allRes.body.slice(0, 13);
    expect(first13.every((p: any) => p.country === 'VN')).toBe(true);
    expect(first13[0].slug).toBe('vn-quin-pavilion-ba-vi');
    expect(first13[1].slug).toBe('vn-up-house-soc-son');
    expect(first13[2].slug).toBe('vn-bao-loc-house-lam-dong');

    const rest112 = allRes.body.slice(13);
    expect(rest112).toHaveLength(112);
    expect(rest112.every((p: any) => p.country === 'US')).toBe(true);
  });

  it('GET /api/v1/portfolio filters accurately by country (VN/US/ALL), regionCode, and rejects invalid country', async () => {
    const vnRes = await request(app.getHttpServer())
      .get('/api/v1/portfolio?country=VN')
      .expect(200);
    expect(vnRes.body).toHaveLength(13);
    for (const proj of vnRes.body) {
      expect(proj.country).toBe('VN');
      expect(proj.heroImageUrl).toMatch(/^\/vn-portfolio\/vn-/);
      expect(proj.architect).toBeTruthy();
      expect(proj.sourceUrl).toMatch(/^https:\/\/www\.archdaily\.com\//);
      expect(proj.latitude).toBeGreaterThanOrEqual(8);
      expect(proj.latitude).toBeLessThanOrEqual(24);
      expect(proj.longitude).toBeGreaterThanOrEqual(102);
      expect(proj.longitude).toBeLessThanOrEqual(110);
    }

    const baviRes = await request(app.getHttpServer())
      .get('/api/v1/portfolio?country=VN&regionCode=VN-BAVI')
      .expect(200);
    expect(baviRes.body).toHaveLength(3);
    expect(baviRes.body.map((p: any) => p.slug)).toEqual([
      'vn-quin-pavilion-ba-vi',
      'vn-mian-farm-cottage-ba-vi',
      'vn-folded-roof-house-ba-vi',
    ]);

    const dalatRes = await request(app.getHttpServer())
      .get('/api/v1/portfolio?regionCode=VN-DALAT')
      .expect(200);
    expect(dalatRes.body).toHaveLength(3);

    await request(app.getHttpServer())
      .get('/api/v1/portfolio?country=INVALID')
      .expect(400);
  });

  it('supports PostGIS ST_DWithin radius search in Vietnam and returns rich detail pageModules + nearbyProjects', async () => {
    const radiusRes = await request(app.getHttpServer())
      .get('/api/v1/portfolio?lat=21.0842&lng=105.3745&radiusKm=80')
      .expect(200);

    expect(radiusRes.body.length).toBeGreaterThanOrEqual(5);
    expect(radiusRes.body[0].slug).toBe('vn-quin-pavilion-ba-vi');
    expect(radiusRes.body[0].distanceKm).toBeLessThanOrEqual(0.05);
    expect(radiusRes.body.every((p: any) => p.country === 'VN')).toBe(true);

    const detailRes = await request(app.getHttpServer())
      .get('/api/v1/portfolio/vn-quin-pavilion-ba-vi')
      .expect(200);

    expect(detailRes.body.slug).toBe('vn-quin-pavilion-ba-vi');
    expect(detailRes.body.country).toBe('VN');
    expect(detailRes.body.regionCode).toBe('VN-BAVI');
    expect(detailRes.body.heroImageUrl).toBe('/vn-portfolio/vn-quin-pavilion-ba-vi/hero.jpg');
    expect(Array.isArray(detailRes.body.pageModules)).toBe(true);
    expect(detailRes.body.pageModules.length).toBeGreaterThanOrEqual(4);
    expect(Array.isArray(detailRes.body.nearbyProjects)).toBe(true);
    expect(detailRes.body.nearbyProjects).toHaveLength(3);
  });
});
