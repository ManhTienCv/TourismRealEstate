import 'reflect-metadata';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { LandEvaluationService } from '../../src/modules/land-evaluation/land-evaluation.service';
import { MlScoringService } from '../../src/modules/ml-scoring/ml-scoring.service';
import { MlEvaluateParcelInput } from '../../src/modules/ml-scoring/ml-scoring.types';
import { PrismaService } from '../../src/prisma/prisma.service';

const SAMPLE_ML_INPUT: MlEvaluateParcelInput = {
  coordinates: { lat: 21.0835, lng: 105.3672 },
  regionCode: 'VN-BAVI',
  parcelAreaM2: 1850,
  gisFeatures: {
    elevationM: 215.4,
    slopeDeg: 8.6,
    aspectDeg: 162,
    ndvi: 0.71,
    mndwi: -0.26,
    distRoadM: 55,
    distPowerM: 75,
    distWaterM: 280,
    floodRiskIndex: 0.06,
  },
  clientPreferences: {
    intendedUseSlug: 'second-home',
    targetBedrooms: 2,
    finishTier: 'signature',
  },
};

describe('TIE Backend Phase 4 Unit Suite (MlScoringService & LandEvaluationService — Offline / CI-Safe)', () => {
  let mlScoringService: MlScoringService;
  let landEvaluationService: LandEvaluationService;
  const originalFetch = global.fetch;

  beforeEach(() => {
    const offlinePrisma = {
      isConnected: false,
    } as unknown as PrismaService;

    mlScoringService = new MlScoringService();
    landEvaluationService = new LandEvaluationService(offlinePrisma, mlScoringService);
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  describe('MlScoringService (HTTP FastAPI + Deterministic Fallback)', () => {
    it('returns engineMode="ml-random-forest" when FastAPI responds 200 OK', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          modelVersion: 'tie-ml-v1.0.0',
          suitability: {
            overallScore: 89.2,
            grade: 'A_EXCELLENT',
            buildable: true,
            subScores: {
              topography: 88,
              landscapeEcology: 91,
              infrastructureAccess: 89,
            },
            riskFlags: [],
            featureContributions: [{ feature: 'dist_road_m', impact: 0.66 }],
          },
          recommendations: [
            {
              standardPlanSlug: 'medium-bar',
              confidence: 0.64,
              recommendedFoundation: 'crawl_space',
              recommendedEnergyPackage: 'solar_ready_heatpump',
              rationale: 'Linear contour match.',
            },
          ],
          costPrediction: {
            predictedSitePrepCostUsd: 31500,
            regionalHardCostMultiplier: 0.92,
            expectedVariancePct: 2.41,
          },
        }),
      } as any);

      const res = await mlScoringService.evaluateParcel(SAMPLE_ML_INPUT);
      expect(res.engineMode).toBe('ml-random-forest');
      expect(res.suitability.overallScore).toBe(89.2);
      expect(res.costPrediction.expectedVariancePct).toBeLessThan(5.0);
    });

    it('gracefully falls back to engineMode="deterministic-fallback" on network timeout/error', async () => {
      global.fetch = jest.fn().mockRejectedValue(new Error('connect ECONNREFUSED'));

      const res = await mlScoringService.evaluateParcel(SAMPLE_ML_INPUT);
      expect(res.engineMode).toBe('deterministic-fallback');
      expect(res.suitability.overallScore).toBeGreaterThan(70);
      expect(res.recommendations).toHaveLength(3);
      expect(res.costPrediction.expectedVariancePct).toBeLessThan(5.0);
    });
  });

  describe('LandEvaluationService (Filtering, Validation & Report Retrieval)', () => {
    it('filters parcels by regionCode, rejects malformed bbox/coordinates, and evaluates + retrieves report', async () => {
      global.fetch = jest.fn().mockRejectedValue(new Error('offline unit test'));

      const baviParcels = (await landEvaluationService.getParcels({
        regionCode: 'VN-BAVI',
      })) as any[];
      expect(baviParcels).toHaveLength(1);
      expect(baviParcels[0].parcelCode).toBe('TIE-LP-BAVI-01');

      await expect(
        landEvaluationService.getParcels({ bbox: 'invalid-bbox' })
      ).rejects.toThrow(BadRequestException);

      // Missing both parcelCode and coordinates -> 400
      await expect(
        landEvaluationService.evaluateLand({})
      ).rejects.toThrow(BadRequestException);

      // Unpaired latitude without longitude -> 400
      await expect(
        landEvaluationService.evaluateLand({ latitude: 21.08 })
      ).rejects.toThrow(BadRequestException);

      // Unknown parcelCode -> 404
      await expect(
        landEvaluationService.evaluateLand({ parcelCode: 'TIE-LP-MISSING-99' })
      ).rejects.toThrow(NotFoundException);

      const report = await landEvaluationService.evaluateLand({
        parcelCode: 'TIE-LP-BAVI-01',
        intendedUseSlug: 'second-home',
        targetBedrooms: 2,
        finishTier: 'signature',
      });
      expect(report.referenceCode).toMatch(/^TIE-LSE-/);
      expect(report.costEstimate.grandTotalCost).toBeGreaterThan(0);

      const fetched = await landEvaluationService.getEvaluationByReferenceCode(
        report.referenceCode
      );
      expect(fetched.referenceCode).toBe(report.referenceCode);
    });
  });
});
