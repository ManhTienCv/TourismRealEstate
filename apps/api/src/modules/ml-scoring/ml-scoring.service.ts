import { Injectable, Logger } from '@nestjs/common';
import {
  MlEvaluateParcelInput,
  MlEvaluateParcelOutput,
  MlPlanRecommendation,
  MlRiskFlag,
} from './ml-scoring.types';

const REGION_MULTIPLIERS: Record<string, number> = {
  'VN-BAVI': 0.92,
  'VN-SOCSON': 0.9,
  'VN-LUONGSON': 0.89,
  'VN-DALAT': 1.04,
  'VN-BAOLOC': 0.95,
  'US-CATSKILLS': 1.08,
  'US-HUDSON': 1.12,
};

const FALLBACK_RATIONALES: Record<string, string> = {
  adu: 'Compact single-module footprint minimizes grading disturbance on tight or secondary build envelopes.',
  'small-bar': 'Narrow 16ft linear bar aligns parallel to hill contours, minimizing earthwork on sloped parcels.',
  'medium-bar': 'Balanced 2-bedroom linear volume maximizes valley sightlines while keeping foundation spans economical.',
  'big-bar': 'Generous 3-bedroom linear barn pavilion captures panoramic ridgelines with separated living and sleeping wings.',
  dogtrot: 'Central breezeway naturally ventilates dual living/sleeping wings on scenic forest or waterfront acreage.',
  'small-l': 'Dual-wing L-geometry shelters a private outdoor terrace on gentle upland clearings.',
  'big-l': 'Expansive L-layout frames a central courtyard terrace for multi-season family living on broad shelves.',
  village: 'Multi-pavilion constellation distributes structural load across natural benches for compounds or hospitality.',
};

@Injectable()
export class MlScoringService {
  private readonly logger = new Logger(MlScoringService.name);

  async evaluateParcel(input: MlEvaluateParcelInput): Promise<MlEvaluateParcelOutput> {
    const baseUrl = (process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000').replace(
      /\/+$/,
      ''
    );
    const timeoutMs = Math.max(250, Number(process.env.ML_TIMEOUT_MS || 2500));

    try {
      const res = await fetch(`${baseUrl}/internal/v1/ml/evaluate-parcel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (res.ok) {
        const data = (await res.json()) as Omit<MlEvaluateParcelOutput, 'engineMode'>;
        return {
          ...data,
          engineMode: 'ml-random-forest',
        };
      }

      this.logger.warn(
        `ML microservice returned HTTP ${res.status}; activating deterministic geotechnical fallback.`
      );
    } catch (err: any) {
      this.logger.warn(
        `ML microservice unreachable (${err?.message || 'timeout'}); activating deterministic geotechnical fallback.`
      );
    }

    return this.evaluateDeterministicFallback(input);
  }

  evaluateDeterministicFallback(input: MlEvaluateParcelInput): MlEvaluateParcelOutput {
    const g = input.gisFeatures;
    const prefs = input.clientPreferences;

    const southBonus = 6.0 * Math.cos(((g.aspectDeg - 155.0) * Math.PI) / 180.0);
    const topography = Math.max(
      8.0,
      Math.min(
        99.0,
        95.0 -
          1.35 * Math.max(0.0, g.slopeDeg - 6.0) -
          0.055 * Math.pow(Math.max(0.0, g.slopeDeg - 14.0), 2) -
          34.0 * g.floodRiskIndex +
          southBonus
      )
    );

    const waterBonus =
      10.0 * Math.exp(-Math.pow(g.distWaterM - 220.0, 2) / (2.0 * Math.pow(210.0, 2)));
    const landscapeEcology = Math.max(
      10.0,
      Math.min(
        99.0,
        58.0 +
          42.0 * Math.max(0.0, Math.min(0.85, g.ndvi)) +
          waterBonus -
          38.0 * Math.max(0.0, g.floodRiskIndex - 0.3)
      )
    );

    const infrastructureAccess = Math.max(
      8.0,
      Math.min(
        99.0,
        97.0 -
          24.0 * Math.log1p(g.distRoadM / 65.0) -
          15.0 * Math.log1p(g.distPowerM / 95.0)
      )
    );

    const overallScore = Number(
      Math.max(
        5.0,
        Math.min(
          99.5,
          0.38 * topography + 0.28 * landscapeEcology + 0.34 * infrastructureAccess
        )
      ).toFixed(1)
    );

    let grade = 'D_HIGH_RISK';
    if (overallScore >= 82.0) grade = 'A_EXCELLENT';
    else if (overallScore >= 68.0) grade = 'B_GOOD';
    else if (overallScore >= 50.0) grade = 'C_MODERATE_PREP';

    const buildable =
      overallScore >= 45.0 && g.slopeDeg <= 33.0 && g.floodRiskIndex < 0.8;

    const riskFlags: MlRiskFlag[] = [];
    if (g.slopeDeg >= 22.0) {
      riskFlags.push({
        code: 'STEEP_SLOPE_GEOTECH_REQUIRED',
        severity: 'warning',
        message: `Steep terrain (${g.slopeDeg.toFixed(
          1
        )} deg) requires engineered helical piers and switchback access grading.`,
      });
    } else if (g.slopeDeg >= 8.0) {
      riskFlags.push({
        code: 'MODERATE_SLOPE_PIER_RECOMMENDED',
        severity: 'info',
        message: `Moderate grade (${g.slopeDeg.toFixed(
          1
        )} deg) pairs cleanly with pier-and-beam foundations, reducing excavation volume.`,
      });
    }
    if (g.floodRiskIndex >= 0.45 || g.mndwi >= 0.25) {
      riskFlags.push({
        code: 'HYDROLOGY_FLOOD_SETBACK_ALERT',
        severity: g.floodRiskIndex >= 0.65 ? 'high' : 'warning',
        message:
          'Elevated flood/hydrology susceptibility; site primary structure on upper contour bench.',
      });
    }
    if (g.distRoadM > 450.0) {
      riskFlags.push({
        code: 'EXTENDED_DRIVEWAY_CRANE_ACCESS',
        severity: 'warning',
        message: `Road distance (${Math.round(
          g.distRoadM
        )} m) increases driveway civil budget and requires modular crane clearance check.`,
      });
    }
    if (g.distPowerM > 500.0) {
      riskFlags.push({
        code: 'OFFGRID_SOLAR_BATTERY_RECOMMENDED',
        severity: 'info',
        message: `Power grid distance (${Math.round(
          g.distPowerM
        )} m) favors solar + battery microgrid over long trenching.`,
      });
    }
    if (riskFlags.length === 0) {
      riskFlags.push({
        code: 'OPTIMAL_BUILD_BENCH',
        severity: 'info',
        message: 'Well-drained gentle topography with proximate road and utility access.',
      });
    }

    const foundation =
      g.slopeDeg < 6.0 && g.floodRiskIndex < 0.25
        ? 'slab_on_grade'
        : g.slopeDeg <= 12.0 && g.floodRiskIndex < 0.35
        ? 'crawl_space'
        : 'pier_and_beam';

    let energy = 'high_efficiency_grid';
    if (g.distPowerM > 500.0) {
      energy = 'net_zero_passive_battery';
    } else if (
      g.ndvi <= 0.72 ||
      prefs.finishTier === 'signature' ||
      prefs.finishTier === 'bespoke'
    ) {
      energy = 'solar_ready_heatpump';
    }

    const localContributions = this.computeLocalFeatureContributions(g);

    const candidates = this.rankFallbackStandards(
      input.parcelAreaM2,
      g.slopeDeg,
      prefs.intendedUseSlug,
      prefs.targetBedrooms
    );

    const recommendations: MlPlanRecommendation[] = candidates.map((c) => ({
      standardPlanSlug: c.slug,
      confidence: c.confidence,
      recommendedFoundation: foundation,
      recommendedEnergyPackage: energy,
      rationale: FALLBACK_RATIONALES[c.slug] || FALLBACK_RATIONALES['medium-bar'],
    }));

    const regionMult = REGION_MULTIPLIERS[input.regionCode.toUpperCase()] ?? 1.0;
    const rawSiteCost =
      (18500.0 +
        760.0 * g.slopeDeg +
        42.0 * Math.pow(g.slopeDeg, 2) +
        36.0 * g.distRoadM +
        21.0 * g.distPowerM +
        5200.0 * Math.max(0.0, Math.min(1.0, g.ndvi)) +
        1.45 * input.parcelAreaM2 +
        19500.0 * Math.pow(g.floodRiskIndex, 1.4)) *
      regionMult;

    return {
      engineMode: 'deterministic-fallback',
      modelVersion: 'tie-geotech-fallback-v1.0',
      suitability: {
        overallScore,
        grade,
        buildable,
        subScores: {
          topography: Number(topography.toFixed(1)),
          landscapeEcology: Number(landscapeEcology.toFixed(1)),
          infrastructureAccess: Number(infrastructureAccess.toFixed(1)),
        },
        riskFlags,
        featureContributions: localContributions,
      },
      recommendations,
      costPrediction: {
        predictedSitePrepCostUsd: Math.round(Math.max(12000, rawSiteCost)),
        regionalHardCostMultiplier: Number(regionMult.toFixed(3)),
        expectedVariancePct: 4.2,
      },
    };
  }

  private computeLocalFeatureContributions(
    g: MlEvaluateParcelInput['gisFeatures']
  ): Array<{ feature: string; impact: number }> {
    // Synchronized 1:1 with services/ml/app/engine.py local geotechnical sensitivity
    const slopeImpact =
      1.35 * Math.max(0.0, g.slopeDeg - 6.0) +
      0.055 * Math.pow(Math.max(0.0, g.slopeDeg - 14.0), 2) +
      (g.slopeDeg <= 6.0 ? (6.0 - g.slopeDeg) * 1.1 : 0.0);

    const roadImpact =
      Math.abs(24.0 * Math.log1p(g.distRoadM / 65.0) - 24.0 * Math.log1p(185.0 / 65.0)) +
      (g.distRoadM > 300 ? 12.0 : g.distRoadM < 80 ? 8.0 : 2.0);

    const powerImpact =
      Math.abs(15.0 * Math.log1p(g.distPowerM / 95.0) - 15.0 * Math.log1p(210.0 / 95.0)) +
      (g.distPowerM > 400 ? 8.0 : 2.0);

    const floodImpact =
      34.0 * Math.abs(g.floodRiskIndex - 0.12) +
      38.0 * Math.max(0.0, g.floodRiskIndex - 0.3) +
      (g.floodRiskIndex >= 0.45 ? 10.0 : 1.5);

    const ndviImpact =
      42.0 * Math.abs(Math.max(0.0, Math.min(0.85, g.ndvi)) - 0.62) + 3.0;

    const waterBonus =
      10.0 * Math.exp(-Math.pow(g.distWaterM - 220.0, 2) / (2.0 * Math.pow(210.0, 2)));
    const waterImpact = Math.abs(waterBonus - 5.0) + 1.5;

    const aspectImpact =
      Math.abs(6.0 * Math.cos(((g.aspectDeg - 155.0) * Math.PI) / 180.0)) + 1.0;

    const rawScores: Array<{ feature: string; score: number }> = [
      { feature: 'slope_deg', score: Math.max(0.5, slopeImpact) },
      { feature: 'dist_road_m', score: Math.max(0.5, roadImpact) },
      { feature: 'flood_risk_index', score: Math.max(0.5, floodImpact) },
      { feature: 'dist_power_m', score: Math.max(0.5, powerImpact) },
      { feature: 'ndvi', score: Math.max(0.5, ndviImpact) },
      { feature: 'dist_water_m', score: Math.max(0.5, waterImpact) },
      { feature: 'aspect_deg', score: Math.max(0.5, aspectImpact) },
    ];

    rawScores.sort((a, b) => b.score - a.score);
    const top5 = rawScores.slice(0, 5);
    const total = top5.reduce((acc, item) => acc + item.score, 0) || 1;
    return top5.map((item) => ({
      feature: item.feature,
      impact: Number((item.score / total).toFixed(4)),
    }));
  }

  private rankFallbackStandards(
    areaM2: number,
    slopeDeg: number,
    useSlug: string,
    beds: number
  ): Array<{ slug: string; confidence: number }> {
    if (useSlug === 'adu' || areaM2 < 680 || beds === 0) {
      return [
        { slug: 'adu', confidence: 0.68 },
        { slug: 'small-bar', confidence: 0.22 },
        { slug: 'medium-bar', confidence: 0.1 },
      ];
    }
    if (
      (useSlug === 'multi-gen-compound' || useSlug === 'micro-hospitality') &&
      areaM2 >= 2400 &&
      beds >= 4
    ) {
      return [
        { slug: 'village', confidence: 0.62 },
        { slug: 'big-l', confidence: 0.24 },
        { slug: 'dogtrot', confidence: 0.14 },
      ];
    }
    if (beds >= 4 && slopeDeg <= 14.0 && areaM2 >= 1900) {
      return [
        { slug: 'big-l', confidence: 0.56 },
        { slug: 'village', confidence: 0.26 },
        { slug: 'big-bar', confidence: 0.18 },
      ];
    }
    if (beds <= 1 || (slopeDeg > 16.5 && beds <= 2) || areaM2 < 1050) {
      return [
        { slug: 'small-bar', confidence: 0.6 },
        { slug: 'medium-bar', confidence: 0.27 },
        { slug: 'adu', confidence: 0.13 },
      ];
    }
    if (useSlug === 'hybrid-home' && areaM2 >= 1350 && slopeDeg <= 15.0) {
      return [
        { slug: 'dogtrot', confidence: 0.55 },
        { slug: 'small-l', confidence: 0.26 },
        { slug: 'medium-bar', confidence: 0.19 },
      ];
    }
    if (beds >= 3 && areaM2 >= 1650) {
      return [
        { slug: 'big-bar', confidence: 0.52 },
        { slug: 'dogtrot', confidence: 0.29 },
        { slug: 'big-l', confidence: 0.19 },
      ];
    }
    return [
      { slug: 'medium-bar', confidence: 0.54 },
      { slug: 'dogtrot', confidence: 0.27 },
      { slug: 'small-l', confidence: 0.19 },
    ];
  }
}
