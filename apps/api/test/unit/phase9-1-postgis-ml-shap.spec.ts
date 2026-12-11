import 'reflect-metadata';
import { BadRequestException } from '@nestjs/common';
import { LandEvaluationService } from '../../src/modules/land-evaluation/land-evaluation.service';
import { MlScoringService } from '../../src/modules/ml-scoring/ml-scoring.service';
import { MlEvaluateParcelInput } from '../../src/modules/ml-scoring/ml-scoring.types';
import { PrismaService } from '../../src/prisma/prisma.service';

const VALID_BAVI_POLYGON = {
  type: 'Polygon',
  coordinates: [
    [
      [105.3668, 21.0832],
      [105.3676, 21.0832],
      [105.3676, 21.0838],
      [105.3668, 21.0838],
      [105.3668, 21.0832],
    ],
  ],
};

const SAMPLE_INPUT: MlEvaluateParcelInput = {
  coordinates: { lat: 21.0835, lng: 105.3672 },
  regionCode: 'VN-BAVI',
  parcelAreaM2: 2100,
  gisFeatures: {
    elevationM: 220,
    slopeDeg: 8.4,
    aspectDeg: 158,
    ndvi: 0.73,
    mndwi: -0.25,
    distRoadM: 55,
    distPowerM: 80,
    distWaterM: 240,
    distTourismM: 920,
    amenityCount1km: 3,
    amenityCount3km: 6,
    floodRiskIndex: 0.05,
  },
  clientPreferences: {
    intendedUseSlug: 'second-home',
    targetBedrooms: 2,
    finishTier: 'signature',
    budgetUsd: 560000,
  },
};

describe('Phase 9.1 Unit Suite (PostGIS Polygon Validation, SHAP Fallback & ML Benchmark Proxy)', () => {
  let mlScoringService: MlScoringService;
  let landEvaluationService: LandEvaluationService;
  const originalFetch = global.fetch;

  beforeEach(() => {
    const offlinePrisma = { isConnected: false } as unknown as PrismaService;
    mlScoringService = new MlScoringService();
    landEvaluationService = new LandEvaluationService(offlinePrisma, mlScoringService);
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('rejects malformed, unclosed, and out-of-bounds GeoJSON polygons with 400 BadRequestException', async () => {
    expect(() => landEvaluationService.validateGeoJsonPolygon(null)).toThrow(BadRequestException);
    expect(() =>
      landEvaluationService.validateGeoJsonPolygon({ type: 'Point', coordinates: [105.3, 21.0] })
    ).toThrow(BadRequestException);
    expect(() =>
      landEvaluationService.validateGeoJsonPolygon({
        type: 'Polygon',
        coordinates: [
          [
            [105.36, 21.08],
            [105.37, 21.08],
            [105.37, 21.09],
            [105.36, 21.09], // not closed!
          ],
        ],
      })
    ).toThrow(BadRequestException);
    expect(() =>
      landEvaluationService.validateGeoJsonPolygon({
        type: 'Polygon',
        coordinates: [
          [
            [220, 21.08], // lng > 180
            [105.37, 21.08],
            [105.37, 21.09],
            [220, 21.08],
          ],
        ],
      })
    ).toThrow(BadRequestException);

    await expect(landEvaluationService.extractSpatialFeatures({})).rejects.toThrow(
      BadRequestException
    );
    await expect(
      landEvaluationService.extractSpatialFeatures({ latitude: 21.08 })
    ).rejects.toThrow(BadRequestException);
  });

  it('extracts spatial features from valid GeoJSON Polygon and supports boundaryGeoJson in evaluateLand', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('offline unit test'));

    const extracted = await landEvaluationService.extractSpatialFeatures({
      boundaryGeoJson: VALID_BAVI_POLYGON,
    });
    expect(extracted.regionCode).toBe('VN-BAVI');
    expect(extracted.parcelMorphology.isPolygonInput).toBe(true);
    expect(extracted.parcelMorphology.areaM2).toBeGreaterThan(1000);
    expect(extracted.gisFeatures.distTourismM).toBeGreaterThan(0);
    expect(extracted.bufferMetrics.amenityCount3km).toBeGreaterThanOrEqual(
      extracted.bufferMetrics.amenityCount1km
    );
    expect(extracted.postgisQueryMs).toBeGreaterThanOrEqual(0);

    const evaluated = await landEvaluationService.evaluateLand({
      boundaryGeoJson: VALID_BAVI_POLYGON,
      intendedUseSlug: 'second-home',
      targetBedrooms: 2,
      budgetUsd: 560000,
    });
    expect(evaluated.engineMode).toBe('deterministic-fallback');
    expect(evaluated.recommendedHousingSolutionSlug).toBeTruthy();
    expect(evaluated.housingSolutionRecommendations).toHaveLength(3);
    expect(evaluated.suitability.shapExplanations.length).toBeGreaterThanOrEqual(3);
    for (const item of evaluated.suitability.shapExplanations) {
      expect(['positive', 'negative']).toContain(item.direction);
      expect(item.explanationVi.length).toBeGreaterThan(10);
    }
  });

  it('produces complete Vietnamese SHAP fallback explanations and reads artifact-cache metrics when ML is down', async () => {
    const fb = mlScoringService.evaluateDeterministicFallback(SAMPLE_INPUT);
    expect(fb.engineMode).toBe('deterministic-fallback');
    expect(fb.modelVersion).toBe('tie-geotech-fallback-v2.0');
    expect(fb.suitability.shapExplanations?.length).toBeGreaterThanOrEqual(3);
    expect(fb.recommendedHousingSolutionSlug).toBeTruthy();
    expect(fb.housingSolutionRecommendations).toHaveLength(3);

    // Live ML metrics proxy
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        modelVersion: 'tie-ml-v2.0.0',
        metrics: { datasetRows: 5200, selectedSuitabilityAlgorithm: 'LightGBM' },
      }),
    } as any);
    const liveBench = await landEvaluationService.getModelBenchmark();
    expect(liveBench.source).toBe('live-ml-service');
    expect(liveBench.modelVersion).toBe('tie-ml-v2.0.0');

    // Artifact-cache fallback when FastAPI unreachable
    global.fetch = jest.fn().mockRejectedValue(new Error('ECONNREFUSED'));
    const cachedBench = await landEvaluationService.getModelBenchmark();
    expect(cachedBench.source).toBe('artifact-cache');
    expect(cachedBench.modelVersion).toBe('tie-ml-v2.0.0');
    expect((cachedBench.metrics as any).spatialGroupKFoldBenchmark).toHaveLength(4);
  });
});
