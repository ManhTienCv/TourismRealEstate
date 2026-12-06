import 'reflect-metadata';
import * as crypto from 'crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from '../../src/modules/auth/auth.service';
import {
  hashPassword,
  hashRefreshToken,
  verifyPassword,
  verifyRefreshTokenHash,
} from '../../src/modules/auth/password.util';
import { SpacePlansService } from '../../src/modules/space-plans/space-plans.service';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('TIE Backend Phase 3 Unit Suite (Auth JWT & SpacePlans — Offline / CI-Safe)', () => {
  let authService: AuthService;
  let spacePlansService: SpacePlansService;

  beforeEach(() => {
    const offlinePrisma = {
      isConnected: false,
    } as unknown as PrismaService;

    const jwtService = new JwtService({});
    authService = new AuthService(offlinePrisma, jwtService);
    spacePlansService = new SpacePlansService(offlinePrisma);
  });

  describe('password.util (scrypt & SHA-256 refresh token hashing)', () => {
    it('hashes and verifies passwords and matches exact Phase 1 seed.ts scrypt format', async () => {
      const hash = await hashPassword('MySecurePass@2026');
      expect(hash.startsWith('scrypt$')).toBe(true);
      expect(await verifyPassword('MySecurePass@2026', hash)).toBe(true);
      expect(await verifyPassword('WrongPass@2026', hash)).toBe(false);
      expect(await verifyPassword('MySecurePass@2026', 'malformed-hash')).toBe(false);

      // Exact compatibility with Phase 1 seed.ts hashPasswordScrypt('TieDemo@2026!', fixedSaltHex)
      const fixedSalt = 'a1f09e5d7c4b8321e6d2049f18b7a5c3';
      const seedDerived = crypto
        .scryptSync('TieDemo@2026!', fixedSalt, 64)
        .toString('hex');
      const seedHash = `scrypt$${fixedSalt}$${seedDerived}`;
      expect(await verifyPassword('TieDemo@2026!', seedHash)).toBe(true);
    });

    it('hashes and verifies long JWT refresh tokens safely without 72-byte truncation', () => {
      const longJwtLike = `${'eyJhbGciOiJIUzI1NiJ9.'.repeat(6)}signatureA`;
      const slightlyDifferentAtEnd = `${'eyJhbGciOiJIUzI1NiJ9.'.repeat(6)}signatureB`;
      const digest = hashRefreshToken(longJwtLike);

      expect(verifyRefreshTokenHash(longJwtLike, digest)).toBe(true);
      expect(verifyRefreshTokenHash(slightlyDifferentAtEnd, digest)).toBe(false);
      expect(verifyRefreshTokenHash(longJwtLike, null)).toBe(false);
    });
  });

  describe('AuthService (register, login, refresh rotation, logout)', () => {
    it('registers sanitized user, blocks duplicate email (409), authenticates login, and rotates refresh tokens', async () => {
      const reg = await authService.register({
        fullName: 'Unit User A',
        email: '  Unit.UserA@TIE.vn ',
        password: 'Password@1234',
      });

      expect(reg.user.email).toBe('unit.usera@tie.vn');
      expect((reg.user as any).passwordHash).toBeUndefined();
      expect((reg.user as any).refreshTokenHash).toBeUndefined();
      expect(reg.accessToken).toBeTruthy();
      expect(reg.refreshToken).toBeTruthy();

      await expect(
        authService.register({
          fullName: 'Duplicate',
          email: 'unit.usera@tie.vn',
          password: 'Password@1234',
        })
      ).rejects.toThrow(ConflictException);

      await expect(
        authService.login({
          email: 'unit.usera@tie.vn',
          password: 'WrongPassword!',
        })
      ).rejects.toThrow(UnauthorizedException);

      const loginRes = await authService.login({
        email: 'UNIT.USERA@TIE.VN',
        password: 'Password@1234',
      });
      const firstRefresh = loginRes.refreshToken;

      const rotated = await authService.refresh({ refreshToken: firstRefresh });
      expect(rotated.refreshToken).not.toBe(firstRefresh);

      // Reusing old refresh token after rotation must fail with 401
      await expect(
        authService.refresh({ refreshToken: firstRefresh })
      ).rejects.toThrow(UnauthorizedException);

      // Logout revokes current refresh token
      await authService.logout(reg.user.id);
      await expect(
        authService.refresh({ refreshToken: rotated.refreshToken })
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('SpacePlansService (server pricing, coordinate pair validation & 403/404)', () => {
    it('computes sqft & cost server-side, validates coordinates, and blocks cross-user access (403)', async () => {
      const userA = '11111111-1111-4111-8111-111111111111';
      const userB = '22222222-2222-4222-8222-222222222222';

      const created = await spacePlansService.createForUser(userA, {
        name: 'Hudson Ridge Cabin',
        standardPlanSlug: 'medium-bar',
        previewMode: 'axon',
        selectedBedrooms: '2',
        selectedAddons: ['mudroom', 'screened-porch', 'mudroom'], // deduplicated
        latitude: 41.8144,
        longitude: -74.7799,
      });

      // medium-bar (1240 sqft, $440k-$560k) + mudroom (120, $32k) + screened-porch (240, $42k)
      expect(created.selectedAddons).toEqual(['mudroom', 'screened-porch']);
      expect(created.computedSqft).toBe(1600);
      expect(created.estimatedCostLow).toBe(514000);
      expect(created.estimatedCostHigh).toBe(634000);
      expect(created.location).toEqual({ lat: 41.8144, lng: -74.7799 });

      // Unpaired latitude without longitude -> 400
      await expect(
        spacePlansService.createForUser(userA, {
          name: 'Broken Coords',
          standardPlanSlug: 'adu',
          latitude: 42.1,
        })
      ).rejects.toThrow(BadRequestException);

      // Negative bedrooms -> 400
      await expect(
        spacePlansService.createForUser(userA, {
          name: 'Negative Beds',
          standardPlanSlug: 'adu',
          selectedBedrooms: '-1',
        })
      ).rejects.toThrow(BadRequestException);

      // Cross-user access by User B -> 403 Forbidden
      await expect(
        spacePlansService.getByIdForUser(userB, created.id)
      ).rejects.toThrow(ForbiddenException);
      await expect(
        spacePlansService.updateForUser(userB, created.id, { name: 'Hijack' })
      ).rejects.toThrow(ForbiddenException);
      await expect(
        spacePlansService.deleteForUser(userB, created.id)
      ).rejects.toThrow(ForbiddenException);

      // Non-existent UUID -> 404 NotFoundException
      await expect(
        spacePlansService.getByIdForUser(
          userA,
          '99999999-9999-4999-8999-999999999999'
        )
      ).rejects.toThrow(NotFoundException);
    });
  });
});
