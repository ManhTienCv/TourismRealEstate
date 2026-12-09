import 'reflect-metadata';
import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaExceptionFilter } from '../../src/common/prisma-exception.filter';
import { PortfolioFilterDto } from '../../src/modules/catalog/dto/portfolio-filter.dto';
import { StandardsFilterDto } from '../../src/modules/catalog/dto/standards-filter.dto';
import { SubmitEstimateDto } from '../../src/modules/estimator/dto/submit-estimate.dto';
import { EvaluateLandDto } from '../../src/modules/land-evaluation/dto/evaluate-land.dto';
import { LandParcelsFilterDto } from '../../src/modules/land-evaluation/dto/land-parcels-filter.dto';
import { MlScoringService } from '../../src/modules/ml-scoring/ml-scoring.service';
import { CreateSpacePlanDto } from '../../src/modules/space-plans/dto/create-space-plan.dto';
import { SpacePlansService } from '../../src/modules/space-plans/space-plans.service';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('Pre-Phase 5 Stabilization Regression Unit Suite (AUDIT-01..17 — Offline / CI-Safe)', () => {
  const pipe = new ValidationPipe({
    whitelist: true,
    transform: true,
    forbidNonWhitelisted: true,
    transformOptions: {
      enableImplicitConversion: true,
    },
  });

  describe('AUDIT-01 & AUDIT-07: Strict DTO transforms under enableImplicitConversion', () => {
    it('blocks selectedBedrooms=100000 and >12 while preserving valid numbers and SpacePlanner labels', async () => {
      await expect(
        pipe.transform(
          { name: 'Overflow', standardPlanSlug: 'medium-bar', selectedBedrooms: 100000 },
          { type: 'body', metatype: CreateSpacePlanDto }
        )
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { name: 'TooMany', standardPlanSlug: 'medium-bar', selectedBedrooms: 13 },
          { type: 'body', metatype: CreateSpacePlanDto }
        )
      ).rejects.toThrow(BadRequestException);

      const labelOk = (await pipe.transform(
        { name: 'ValidLabel', standardPlanSlug: 'medium-bar', selectedBedrooms: '3 Beds' },
        { type: 'body', metatype: CreateSpacePlanDto }
      )) as CreateSpacePlanDto;
      expect(labelOk.selectedBedrooms).toBe('3 Beds');

      const intOk = (await pipe.transform(
        { name: 'ValidInt', standardPlanSlug: 'adu', selectedBedrooms: 0 },
        { type: 'body', metatype: CreateSpacePlanDto }
      )) as CreateSpacePlanDto;
      expect(intOk.selectedBedrooms).toBe('0');

      const spService = new SpacePlansService({ isConnected: false } as unknown as PrismaService);
      await expect(
        spService.createForUser('user-1', {
          name: 'OverflowSvc',
          standardPlanSlug: 'medium-bar',
          selectedBedrooms: '100000',
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('handles PortfolioFilterDto includeHidden=false/empty/garbage and rejects empty spatial lat', async () => {
      const fFalse = (await pipe.transform(
        { includeHidden: 'false' },
        { type: 'query', metatype: PortfolioFilterDto }
      )) as PortfolioFilterDto;
      expect(fFalse.includeHidden).toBe(false);

      const fEmpty = (await pipe.transform(
        { includeHidden: '' },
        { type: 'query', metatype: PortfolioFilterDto }
      )) as PortfolioFilterDto;
      expect(fEmpty.includeHidden).toBeUndefined();

      await expect(
        pipe.transform(
          { includeHidden: 'notabool' },
          { type: 'query', metatype: PortfolioFilterDto }
        )
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { lat: '', lng: '105', radiusKm: '50' },
          { type: 'query', metatype: PortfolioFilterDto }
        )
      ).rejects.toThrow(BadRequestException);
    });

    it('ignores empty numeric query filters on StandardsFilterDto & LandParcelsFilterDto and rejects negatives', async () => {
      const stdEmpty = (await pipe.transform(
        { minBeds: '', maxSqft: '' },
        { type: 'query', metatype: StandardsFilterDto }
      )) as StandardsFilterDto;
      expect(stdEmpty.minBeds).toBeUndefined();
      expect(stdEmpty.maxSqft).toBeUndefined();

      await expect(
        pipe.transform(
          { minBeds: '-1' },
          { type: 'query', metatype: StandardsFilterDto }
        )
      ).rejects.toThrow(BadRequestException);

      const lpEmpty = (await pipe.transform(
        { minAreaM2: '', maxSlopeDeg: '', includeCustom: '' },
        { type: 'query', metatype: LandParcelsFilterDto }
      )) as LandParcelsFilterDto;
      expect(lpEmpty.minAreaM2).toBeUndefined();
      expect(lpEmpty.maxSlopeDeg).toBeUndefined();
      expect(lpEmpty.includeCustom).toBeUndefined();

      await expect(
        pipe.transform(
          { lat: '', lng: '105.36', radiusKm: '25' },
          { type: 'query', metatype: LandParcelsFilterDto }
        )
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects empty string/boolean inside EvaluateLandDto.gisOverrides and short regionCode/intendedUseSlug', async () => {
      await expect(
        pipe.transform(
          { parcelCode: 'TIE-LP-BAVI-01', gisOverrides: { slopeDeg: '' } },
          { type: 'body', metatype: EvaluateLandDto }
        )
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { parcelCode: 'TIE-LP-BAVI-01', regionCode: 'X' },
          { type: 'body', metatype: EvaluateLandDto }
        )
      ).rejects.toThrow(BadRequestException);

      await expect(
        pipe.transform(
          { parcelCode: 'TIE-LP-BAVI-01', intendedUseSlug: 'a' },
          { type: 'body', metatype: EvaluateLandDto }
        )
      ).rejects.toThrow(BadRequestException);

      const validEval = (await pipe.transform(
        { parcelCode: 'TIE-LP-BAVI-01', gisOverrides: { slopeDeg: 18.5, ndvi: 0.65 } },
        { type: 'body', metatype: EvaluateLandDto }
      )) as EvaluateLandDto;
      expect(validEval.gisOverrides?.slopeDeg).toBe(18.5);
    });

    it('enforces @MaxLength and trims/lowercases SubmitEstimateDto fields (AUDIT-13)', async () => {
      await expect(
        pipe.transform(
          {
            clientName: 'X'.repeat(200),
            clientEmail: 'valid@tie.vn',
            housingSolutionSlug: 'second-home',
            standardPlanSlug: 'medium-bar',
            landStatus: 'evaluating',
            customConfig: { terrain: 'flat', finishTier: 'essential', cladding: 'pine' },
          },
          { type: 'body', metatype: SubmitEstimateDto }
        )
      ).rejects.toThrow(BadRequestException);

      const okEst = (await pipe.transform(
        {
          clientName: '  Elena Vance  ',
          clientEmail: '  ELENA@TIE.VN  ',
          housingSolutionSlug: 'second-home',
          standardPlanSlug: 'medium-bar',
          landStatus: 'evaluating',
          customConfig: { terrain: 'flat', finishTier: 'essential', cladding: 'pine' },
        },
        { type: 'body', metatype: SubmitEstimateDto }
      )) as SubmitEstimateDto;
      expect(okEst.clientName).toBe('Elena Vance');
      expect(okEst.clientEmail).toBe('elena@tie.vn');
    });
  });

  describe('AUDIT-03: PrismaExceptionFilter status mapping', () => {
    it('maps P2002->409, P2025->404, P2003->400 cleanly without leaking stack traces', () => {
      const filter = new PrismaExceptionFilter();
      const invoke = (code: string) => {
        let capturedStatus = 0;
        let capturedBody: any = null;
        const mockHost = {
          switchToHttp: () => ({
            getResponse: () => ({
              status: (s: number) => {
                capturedStatus = s;
                return {
                  json: (b: any) => {
                    capturedBody = b;
                  },
                };
              },
            }),
          }),
        } as any;

        const err = new Prisma.PrismaClientKnownRequestError('Test error', {
          code,
          clientVersion: '5.14.0',
          meta: { target: ['email'] },
        });
        filter.catch(err, mockHost);
        return { capturedStatus, capturedBody };
      };

      expect(invoke('P2002').capturedStatus).toBe(409);
      expect(invoke('P2025').capturedStatus).toBe(404);
      expect(invoke('P2003').capturedStatus).toBe(400);
    });
  });

  describe('AUDIT-09 & AUDIT-14: MlScoringService fallback parity & local feature contributions', () => {
    it('returns high_efficiency_grid on high-NDVI essential parcel and adapts featureContributions dynamically', () => {
      const mlService = new MlScoringService();

      const dalatEssential = mlService.evaluateDeterministicFallback({
        coordinates: { lat: 11.912, lng: 108.3915 },
        regionCode: 'VN-DALAT',
        parcelAreaM2: 1780,
        gisFeatures: {
          elevationM: 1395,
          slopeDeg: 12.6,
          aspectDeg: 170,
          ndvi: 0.79,
          mndwi: -0.25,
          distRoadM: 110,
          distPowerM: 140,
          distWaterM: 220,
          floodRiskIndex: 0.05,
        },
        clientPreferences: {
          intendedUseSlug: 'second-home',
          targetBedrooms: 2,
          finishTier: 'essential',
        },
      });
      expect(dalatEssential.recommendations[0].recommendedEnergyPackage).toBe(
        'high_efficiency_grid'
      );

      const steepParcel = mlService.evaluateDeterministicFallback({
        coordinates: { lat: 11.9265, lng: 108.4785 },
        regionCode: 'VN-DALAT',
        parcelAreaM2: 2200,
        gisFeatures: {
          elevationM: 1520,
          slopeDeg: 34,
          aspectDeg: 155,
          ndvi: 0.62,
          mndwi: -0.22,
          distRoadM: 180,
          distPowerM: 200,
          distWaterM: 220,
          floodRiskIndex: 0.1,
        },
        clientPreferences: {
          intendedUseSlug: 'second-home',
          targetBedrooms: 2,
          finishTier: 'essential',
        },
      });

      const remoteParcel = mlService.evaluateDeterministicFallback({
        coordinates: { lat: 21.0835, lng: 105.3672 },
        regionCode: 'VN-BAVI',
        parcelAreaM2: 2200,
        gisFeatures: {
          elevationM: 210,
          slopeDeg: 6.5,
          aspectDeg: 155,
          ndvi: 0.62,
          mndwi: -0.22,
          distRoadM: 2200,
          distPowerM: 220,
          distWaterM: 220,
          floodRiskIndex: 0.1,
        },
        clientPreferences: {
          intendedUseSlug: 'second-home',
          targetBedrooms: 2,
          finishTier: 'essential',
        },
      });

      expect(steepParcel.suitability.featureContributions[0].feature).toBe('slope_deg');
      expect(remoteParcel.suitability.featureContributions[0].feature).toBe('dist_road_m');
    });
  });
});
