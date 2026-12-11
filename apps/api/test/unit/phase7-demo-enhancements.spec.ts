import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EstimatorService } from '../../src/modules/estimator/estimator.service';
import { LandEvaluationService } from '../../src/modules/land-evaluation/land-evaluation.service';

function makeEvalRow(overrides: {
  id: string;
  referenceCode: string;
  userId?: string | null;
  parcelId: string;
  parcelCode: string;
  regionCode: string;
  slopeDeg: number;
  overallScore: number;
  topography: number;
  landscapeEcology: number;
  infrastructureAccess: number;
  grandTotalCost: number;
}) {
  return {
    id: overrides.id,
    referenceCode: overrides.referenceCode,
    landParcelId: overrides.parcelId,
    userId: overrides.userId ?? 'user-demo-1',
    suitabilityScore: overrides.overallScore,
    grade: overrides.overallScore >= 80 ? 'A_EXCELLENT' : 'B_GOOD',
    engineMode: 'ml-random-forest',
    modelVersion: 'tie-ml-v1.0.0',
    subScoresJson: {
      topography: overrides.topography,
      landscapeEcology: overrides.landscapeEcology,
      infrastructureAccess: overrides.infrastructureAccess,
      buildable: true,
      riskFlags: [],
      featureContributions: [{ feature: 'slope_deg', impact: 0.42 }],
      appliedGisFeatures: {
        elevationM: 220,
        slopeDeg: overrides.slopeDeg,
        aspectDeg: 160,
        ndvi: 0.72,
        mndwi: -0.22,
        distRoadM: 60,
        distPowerM: 80,
        distWaterM: 250,
        floodRiskIndex: 0.05,
      },
      appliedAreaM2: 1900,
      appliedRegionCode: overrides.regionCode,
    },
    rankedPlansJson: [
      {
        standardPlanSlug: 'medium-bar',
        confidence: 0.84,
        recommendedFoundation: 'crawl_space',
        recommendedEnergyPackage: 'solar_ready_heatpump',
        rationale: 'Balanced footprint for moderate terrain.',
      },
    ],
    costEstimateJson: {
      recommendedPlanSlug: 'medium-bar',
      recommendedPlanName: 'Medium Bar',
      sqft: 1240,
      finishTier: 'signature',
      baseHardCost: 340000,
      finishAndCladdingCost: 62000,
      totalHardCost: 402000,
      sitePrepCost: 32000,
      softCost: 52730,
      contingencyCost: 24337,
      grandTotalCost: overrides.grandTotalCost,
      pricePerSqft: Math.round(overrides.grandTotalCost / 1240),
      regionalHardCostMultiplier: 0.96,
      expectedVariancePct: 2.7,
    },
    landParcel: {
      id: overrides.parcelId,
      parcelCode: overrides.parcelCode,
      title: `Parcel ${overrides.parcelCode}`,
      regionCode: overrides.regionCode,
      addressText: 'Vietnam',
      areaM2: 1900,
      elevationM: 220,
      slopeDeg: overrides.slopeDeg,
      aspectDeg: 160,
      ndvi: 0.72,
      mndwi: -0.22,
      distRoadM: 60,
      distPowerM: 80,
      distWaterM: 250,
      floodRiskIndex: 0.05,
      latitude: 21.08,
      longitude: 105.36,
    },
    recommendedPlan: {
      id: 'plan-medium-bar',
      slug: 'medium-bar',
      name: 'Medium Bar',
      sqftArea: 1240,
      bedrooms: 2,
      bathrooms: 1.5,
      baseCostPerSqft: 320,
      exteriorImageUrl: '/standards/covers/medium-bar.jpg',
      axon3dImageUrl: '/standards/axonometric/medium-bar.jpg',
    },
    createdAt: new Date('2026-12-11T10:00:00Z'),
  };
}

describe('Phase 7 Unit Tests — Parcel Comparison, My Evaluations & My Estimates', () => {
  describe('LandEvaluationService.compareEvaluations', () => {
    it('rejects fewer than 2 unique refs (including duplicates/empties) and more than 3 refs with 400', async () => {
      const prismaMock = { isConnected: true };
      const service = new LandEvaluationService(prismaMock as any, {} as any);

      await expect(service.compareEvaluations('')).rejects.toThrow(BadRequestException);
      await expect(service.compareEvaluations('TIE-LSE-AAA111')).rejects.toThrow(
        BadRequestException
      );
      await expect(
        service.compareEvaluations(' tie-lse-aaa111 , TIE-LSE-AAA111 , ')
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.compareEvaluations('TIE-LSE-1,TIE-LSE-2,TIE-LSE-3,TIE-LSE-4')
      ).rejects.toThrow(BadRequestException);
    });

    it('throws 404 NotFoundException with missingRefs array when any reference code does not exist', async () => {
      const rowA = makeEvalRow({
        id: 'ev-1',
        referenceCode: 'TIE-LSE-AAA111',
        parcelId: 'p-1',
        parcelCode: 'TIE-LP-BAVI-01',
        regionCode: 'VN-BAVI',
        slopeDeg: 8.6,
        overallScore: 86.2,
        topography: 92,
        landscapeEcology: 88,
        infrastructureAccess: 80,
        grandTotalCost: 480000,
      });

      const prismaMock = {
        isConnected: true,
        landSuitabilityEvaluation: {
          findMany: jest.fn().mockResolvedValue([rowA]),
        },
        $queryRaw: jest.fn().mockResolvedValue([]),
      };
      const service = new LandEvaluationService(prismaMock as any, {} as any);

      try {
        await service.compareEvaluations('TIE-LSE-AAA111,TIE-LSE-MISSING');
        fail('Expected NotFoundException');
      } catch (err) {
        expect(err).toBeInstanceOf(NotFoundException);
        const resp = (err as NotFoundException).getResponse() as Record<string, unknown>;
        expect(resp.missingRefs).toEqual(['TIE-LSE-MISSING']);
      }
    });

    it('preserves requested order and accurately computes all 6 comparison highlights', async () => {
      const rowA = makeEvalRow({
        id: 'ev-1',
        referenceCode: 'TIE-LSE-AAA111',
        parcelId: 'p-1',
        parcelCode: 'TIE-LP-BAVI-01',
        regionCode: 'VN-BAVI',
        slopeDeg: 6.4,
        overallScore: 84.0,
        topography: 95.0,
        landscapeEcology: 82.0,
        infrastructureAccess: 75.0,
        grandTotalCost: 465000,
      });
      const rowB = makeEvalRow({
        id: 'ev-2',
        referenceCode: 'TIE-LSE-BBB222',
        parcelId: 'p-2',
        parcelCode: 'TIE-LP-DALAT-02',
        regionCode: 'VN-DALAT',
        slopeDeg: 11.2,
        overallScore: 88.5,
        topography: 84.0,
        landscapeEcology: 96.5,
        infrastructureAccess: 86.0,
        grandTotalCost: 492000,
      });
      const rowC = makeEvalRow({
        id: 'ev-3',
        referenceCode: 'TIE-LSE-CCC333',
        parcelId: 'p-3',
        parcelCode: 'TIE-LP-SOCSON-01',
        regionCode: 'VN-SOCSON',
        slopeDeg: 8.9,
        overallScore: 81.2,
        topography: 88.0,
        landscapeEcology: 79.0,
        infrastructureAccess: 91.5,
        grandTotalCost: 448000,
      });

      const prismaMock = {
        isConnected: true,
        landSuitabilityEvaluation: {
          // Return out of order from DB to confirm service reorders to input refs
          findMany: jest.fn().mockResolvedValue([rowA, rowC, rowB]),
        },
        $queryRaw: jest.fn().mockResolvedValue([]),
      };
      const service = new LandEvaluationService(prismaMock as any, {} as any);

      const res = await service.compareEvaluations(
        ' tie-lse-bbb222 , TIE-LSE-AAA111, tie-lse-bbb222 , TIE-LSE-CCC333 '
      );

      expect(res.items.map((i) => i.referenceCode)).toEqual([
        'TIE-LSE-BBB222',
        'TIE-LSE-AAA111',
        'TIE-LSE-CCC333',
      ]);
      expect(res.highlights).toEqual({
        highestOverallScoreRef: 'TIE-LSE-BBB222',
        highestTopographyRef: 'TIE-LSE-AAA111',
        highestEcologyRef: 'TIE-LSE-BBB222',
        highestInfrastructureRef: 'TIE-LSE-CCC333',
        lowestGrandTotalCostRef: 'TIE-LSE-CCC333',
        lowestSlopeRef: 'TIE-LSE-AAA111',
      });
    });
  });

  describe('LandEvaluationService.getMyEvaluations', () => {
    it('queries strictly by userId and returns paginated serialized evaluations', async () => {
      const row = makeEvalRow({
        id: 'ev-10',
        referenceCode: 'TIE-LSE-MY0001',
        userId: 'user-42',
        parcelId: 'p-10',
        parcelCode: 'TIE-LP-BAVI-01',
        regionCode: 'VN-BAVI',
        slopeDeg: 7.5,
        overallScore: 87.3,
        topography: 93,
        landscapeEcology: 89,
        infrastructureAccess: 80,
        grandTotalCost: 472000,
      });

      const prismaMock = {
        isConnected: true,
        landSuitabilityEvaluation: {
          count: jest.fn().mockResolvedValue(1),
          findMany: jest.fn().mockResolvedValue([row]),
        },
        $transaction: jest.fn(async (ops: Promise<any>[]) => Promise.all(ops)),
        $queryRaw: jest.fn().mockResolvedValue([
          {
            id: 'p-10',
            geojson: JSON.stringify({
              type: 'Polygon',
              coordinates: [
                [
                  [105.3, 21.0],
                  [105.31, 21.0],
                  [105.31, 21.01],
                  [105.3, 21.01],
                  [105.3, 21.0],
                ],
              ],
            }),
          },
        ]),
      };

      const service = new LandEvaluationService(prismaMock as any, {} as any);
      const res = await service.getMyEvaluations('user-42', { page: 1, limit: 10 });

      expect(prismaMock.landSuitabilityEvaluation.count).toHaveBeenCalledWith({
        where: { userId: 'user-42' },
      });
      expect(res.meta).toEqual({ total: 1, page: 1, limit: 10, totalPages: 1 });
      expect(res.items).toHaveLength(1);
      expect(res.items[0].referenceCode).toBe('TIE-LSE-MY0001');
      expect(res.items[0].parcel.boundaryGeoJson?.type).toBe('Polygon');
    });
  });

  describe('EstimatorService.getMyEstimates', () => {
    it('filters by userId and derives totalCost from costBreakdown JSONB', async () => {
      const prismaMock = {
        isConnected: true,
        projectEstimate: {
          count: jest.fn().mockResolvedValue(2),
          findMany: jest.fn().mockResolvedValue([
            {
              id: 'est-1',
              referenceCode: 'TIE-EST-001',
              clientName: 'Demo User',
              clientEmail: 'demo@tie.vn',
              clientPhone: null,
              landStatus: 'owned',
              landEvaluationId: 'ev-10',
              standardPlan: { id: 'sp-1', slug: 'medium-bar', name: 'Medium Bar', sqftArea: 1240 },
              housingSolution: { id: 'hs-1', slug: 'second-home', name: 'Second Home' },
              customConfig: { terrain: 'sloped', finishTier: 'signature' },
              costBreakdown: { grandTotalCost: 512400, pricePerSqft: 413 },
              createdAt: new Date('2026-12-11T10:00:00Z'),
            },
            {
              id: 'est-2',
              referenceCode: 'TIE-EST-002',
              clientName: 'Demo User',
              clientEmail: 'demo@tie.vn',
              clientPhone: null,
              landStatus: 'looking',
              landEvaluationId: null,
              standardPlan: { id: 'sp-2', slug: 'small-bar', name: 'Small Bar', sqftArea: 820 },
              housingSolution: { id: 'hs-2', slug: 'starter-home', name: 'Starter Home' },
              customConfig: { terrain: 'flat', finishTier: 'essential' },
              costBreakdown: { total_cost: 349000 },
              createdAt: new Date('2026-12-10T10:00:00Z'),
            },
          ]),
        },
        $transaction: jest.fn(async (ops: Promise<any>[]) => Promise.all(ops)),
      };

      const service = new EstimatorService(prismaMock as any);
      const res = await service.getMyEstimates('user-42', { page: 1, limit: 20 });

      expect(prismaMock.projectEstimate.count).toHaveBeenCalledWith({
        where: { userId: 'user-42' },
      });
      expect(res.meta).toEqual({ total: 2, page: 1, limit: 20, totalPages: 1 });
      expect(res.items[0].totalCost).toBe(512400);
      expect(res.items[0].landEvaluationId).toBe('ev-10');
      expect(res.items[1].totalCost).toBe(349000);
    });
  });
});
