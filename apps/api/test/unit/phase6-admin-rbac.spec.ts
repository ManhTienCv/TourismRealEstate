import {
  BadRequestException,
  ConflictException,
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Prisma, UserRole } from '@prisma/client';
import { AdminService } from '../../src/modules/admin/admin.service';
import { buildCsvBuffer, sanitizeCsvCell } from '../../src/modules/admin/csv.util';
import { JwtStrategy } from '../../src/modules/auth/jwt.strategy';
import { RolesGuard } from '../../src/modules/auth/roles.guard';

function createMockExecutionContext(user?: Record<string, unknown>): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  } as unknown as ExecutionContext;
}

describe('Phase 6 Unit Tests — RBAC RolesGuard, JwtStrategy, CSV Safety & AdminService', () => {
  describe('RolesGuard', () => {
    it('allows requests when no @Roles metadata is attached', () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue(undefined),
      } as unknown as Reflector;
      const guard = new RolesGuard(reflector);

      expect(guard.canActivate(createMockExecutionContext())).toBe(true);
    });

    it('throws 401 Unauthorized when request.user is missing', () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue([UserRole.ADMIN]),
      } as unknown as Reflector;
      const guard = new RolesGuard(reflector);

      expect(() => guard.canActivate(createMockExecutionContext(undefined))).toThrow(
        UnauthorizedException
      );
    });

    it('throws 403 Forbidden when authenticated CLIENT attempts ADMIN route', () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue([UserRole.ADMIN]),
      } as unknown as Reflector;
      const guard = new RolesGuard(reflector);

      expect(() =>
        guard.canActivate(
          createMockExecutionContext({
            sub: 'user-client-1',
            email: 'demo@tie.vn',
            role: UserRole.CLIENT,
          })
        )
      ).toThrow(ForbiddenException);
    });

    it('permits authenticated ADMIN user when ADMIN role is required', () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue([UserRole.ADMIN]),
      } as unknown as Reflector;
      const guard = new RolesGuard(reflector);

      expect(
        guard.canActivate(
          createMockExecutionContext({
            sub: 'user-admin-1',
            email: 'admin@tie.vn',
            role: UserRole.ADMIN,
          })
        )
      ).toBe(true);
    });
  });

  describe('JwtStrategy live DB verification', () => {
    it('rejects refresh tokens used as access tokens with 401', async () => {
      const strategy = new JwtStrategy();
      await expect(
        strategy.validate({
          sub: 'u1',
          email: 'admin@tie.vn',
          role: UserRole.ADMIN,
          type: 'refresh',
        })
      ).rejects.toThrow(UnauthorizedException);
    });

    it('throws 401 if DB is connected and the user account was deleted', async () => {
      const prismaMock = {
        isConnected: true,
        user: {
          findUnique: jest.fn().mockResolvedValue(null),
        },
      };
      const strategy = new JwtStrategy(prismaMock as any);

      await expect(
        strategy.validate({
          sub: 'deleted-user',
          email: 'ghost@tie.vn',
          role: UserRole.ADMIN,
          type: 'access',
        })
      ).rejects.toThrow(UnauthorizedException);
    });

    it('returns the live role from DB rather than trusting stale JWT claims', async () => {
      const prismaMock = {
        isConnected: true,
        user: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'user-1',
            email: 'demoted@tie.vn',
            role: UserRole.CLIENT,
          }),
        },
      };
      const strategy = new JwtStrategy(prismaMock as any);

      const validated = await strategy.validate({
        sub: 'user-1',
        email: 'demoted@tie.vn',
        role: UserRole.ADMIN,
        type: 'access',
      });

      expect(validated.role).toBe(UserRole.CLIENT);
      expect(validated.sub).toBe('user-1');
    });
  });

  describe('csv.util (Formula Injection Protection & UTF-8 BOM)', () => {
    it('neutralizes leading =, +, -, @, tab, and space-prefixed formula payloads', () => {
      expect(sanitizeCsvCell('=CMD|calc')).toBe("'=CMD|calc");
      expect(sanitizeCsvCell('+SUM(A1:A2)')).toBe("'+SUM(A1:A2)");
      expect(sanitizeCsvCell('-10+2')).toBe("'-10+2");
      expect(sanitizeCsvCell('@HYPERLINK("http://evil")')).toBe(
        `"'@HYPERLINK(""http://evil"")"`
      );
      expect(sanitizeCsvCell('  =1+1')).toBe("'  =1+1");
      expect(sanitizeCsvCell('\t=2+2')).toBe("'\t=2+2");
    });

    it('escapes RFC 4180 quotes, commas, and newlines while preserving Unicode with BOM', () => {
      expect(sanitizeCsvCell('Ba Vì, "Hà Nội"')).toBe('"Ba Vì, ""Hà Nội"""');
      const buf = buildCsvBuffer(['Name', 'Note'], [['Đồi thông Yên Bài', '=1+1']]);
      const decoded = buf.toString('utf8');
      expect(decoded.startsWith('\uFEFF')).toBe(true);
      expect(decoded).toContain('Đồi thông Yên Bài');
      expect(decoded).toContain("'=1+1");
    });
  });

  describe('AdminService boundary validation & transactional guards', () => {
    it('validates GeoJSON Polygon structure strictly before PostGIS', () => {
      const service = new AdminService({ isConnected: false } as any);

      const validPoly = {
        type: 'Polygon',
        coordinates: [
          [
            [105.3688, 21.084],
            [105.3694, 21.084],
            [105.3694, 21.0844],
            [105.3688, 21.0844],
            [105.3688, 21.084],
          ],
        ],
      };
      expect(service.validateBoundaryGeoJson(validPoly)).toEqual(validPoly);

      // Wrong type
      expect(() =>
        service.validateBoundaryGeoJson({ type: 'Point', coordinates: [105.3, 21.0] })
      ).toThrow(BadRequestException);

      // Too few vertices (< 4)
      expect(() =>
        service.validateBoundaryGeoJson({
          type: 'Polygon',
          coordinates: [
            [
              [105.3, 21.0],
              [105.4, 21.0],
              [105.3, 21.0],
            ],
          ],
        })
      ).toThrow(BadRequestException);

      // Unclosed linear ring
      expect(() =>
        service.validateBoundaryGeoJson({
          type: 'Polygon',
          coordinates: [
            [
              [105.3688, 21.084],
              [105.3694, 21.084],
              [105.3694, 21.0844],
              [105.3688, 21.0844],
            ],
          ],
        })
      ).toThrow(BadRequestException);

      // Out-of-bounds WGS84 coordinate
      expect(() =>
        service.validateBoundaryGeoJson({
          type: 'Polygon',
          coordinates: [
            [
              [210, 21.084],
              [105.3694, 21.084],
              [105.3694, 21.0844],
              [210, 21.084],
            ],
          ],
        })
      ).toThrow(BadRequestException);
    });

    it('rejects reserved TIE-CUSTOM- parcelCode with 400 and maps P2002 to 409', async () => {
      const prismaMock = {
        isConnected: true,
        $transaction: jest.fn(),
      };
      const service = new AdminService(prismaMock as any);

      const basePayload = {
        parcelCode: 'TIE-CUSTOM-999',
        title: 'Invalid Custom Parcel',
        regionCode: 'VN-BAVI',
        areaM2: 1800,
        elevationM: 210,
        slopeDeg: 8,
        ndvi: 0.7,
        mndwi: -0.2,
        distRoadM: 50,
        distPowerM: 80,
        floodRiskIndex: 0.05,
        latitude: 21.084,
        longitude: 105.369,
      };

      await expect(service.createParcel(basePayload)).rejects.toThrow(BadRequestException);
      expect(prismaMock.$transaction).not.toHaveBeenCalled();

      prismaMock.$transaction.mockRejectedValueOnce(
        new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
          code: 'P2002',
          clientVersion: '5.22.0',
        })
      );

      await expect(
        service.createParcel({ ...basePayload, parcelCode: 'TIE-LP-BAVI-01' })
      ).rejects.toThrow(ConflictException);
    });

    it('enforces 404, 409 (linked evaluations), and clean delete inside $transaction', async () => {
      const txMock = {
        landParcel: {
          findUnique: jest.fn(),
          delete: jest.fn(),
        },
        landSuitabilityEvaluation: {
          count: jest.fn(),
        },
      };
      const prismaMock = {
        isConnected: true,
        $transaction: jest.fn(async (cb: (tx: any) => Promise<any>) => cb(txMock)),
      };
      const service = new AdminService(prismaMock as any);

      // 1. Missing parcel -> 404
      txMock.landParcel.findUnique.mockResolvedValueOnce(null);
      await expect(service.deleteParcel('missing-id')).rejects.toThrow(NotFoundException);

      // 2. Parcel has linked evaluations -> 409 Conflict
      txMock.landParcel.findUnique.mockResolvedValueOnce({
        id: 'parcel-1',
        parcelCode: 'TIE-LP-BAVI-99',
      });
      txMock.landSuitabilityEvaluation.count.mockResolvedValueOnce(2);
      await expect(service.deleteParcel('parcel-1')).rejects.toThrow(ConflictException);
      expect(txMock.landParcel.delete).not.toHaveBeenCalled();

      // 3. Unreferenced parcel -> deleted cleanly
      txMock.landParcel.findUnique.mockResolvedValueOnce({
        id: 'parcel-1',
        parcelCode: 'TIE-LP-BAVI-99',
      });
      txMock.landSuitabilityEvaluation.count.mockResolvedValueOnce(0);
      txMock.landParcel.delete.mockResolvedValueOnce({ id: 'parcel-1' });

      const result = await service.deleteParcel('parcel-1');
      expect(result).toEqual({ deleted: true, id: 'parcel-1' });
      expect(txMock.landParcel.delete).toHaveBeenCalledWith({ where: { id: 'parcel-1' } });
    });
  });
});
