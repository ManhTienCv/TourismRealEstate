import * as fs from 'fs';
import * as path from 'path';
import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import {
  MlEvaluateParcelInput,
  MlEvaluateParcelOutput,
  MlHousingSolutionRecommendation,
  MlModelBenchmarkResponse,
  MlPlanRecommendation,
  MlRiskFlag,
  MlShapExplanation,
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

const FALLBACK_SOLUTION_RATIONALES: Record<string, { vi: string; en: string }> = {
  adu: {
    vi: 'Phù hợp quỹ đất nhỏ gọn hoặc giai đoạn đầu tư tinh gọn với 1 mô-đun độc lập, ít can thiệp san gạt.',
    en: 'Ideal for compact lots or phased entry with a self-contained modular cabin.',
  },
  'starter-home': {
    vi: 'Tối ưu tổng vốn đầu tư ban đầu trên quỹ đất vừa phải, dễ nâng cấp mở rộng về sau.',
    en: 'Optimizes initial capital efficiency on modest parcels with room to expand.',
  },
  'second-home': {
    vi: 'Cân bằng trải nghiệm nghỉ dưỡng cuối tuần giữa thiên nhiên với chi phí xây dựng hợp lý.',
    en: 'Balances weekend nature retreat comfort with disciplined construction budgets.',
  },
  'hybrid-home': {
    vi: 'Thuận tiện kết nối tiện ích địa phương, kết hợp nghỉ dưỡng gia đình và khai thác cho thuê.',
    en: 'Combines strong local amenity access with blended personal and rental use.',
  },
  'investment-property': {
    vi: 'Hưởng lợi từ khoảng cách gần điểm du lịch và tiện ích vùng, tối ưu tỷ suất khai thác lưu trú.',
    en: 'Leverages tourism and amenity proximity for consistent rental performance.',
  },
  'forever-home': {
    vi: 'Phù hợp an cư lâu dài trên quỹ đất rộng, địa hình ổn định và hạ tầng kỹ thuật sẵn sàng.',
    en: 'Built for primary residence living on generous, gently graded parcels.',
  },
  'micro-hospitality': {
    vi: 'Khai thác hiệu quả lô đất lớn gần điểm du lịch với cụm nhiều mô-đun nghỉ dưỡng sinh thái.',
    en: 'Unlocks multi-unit boutique hospitality on larger parcels near tourism anchors.',
  },
  'multi-gen-compound': {
    vi: 'Tổ hợp không gian tách lớp cho gia đình đa thế hệ trên quỹ đất rộng và riêng tư.',
    en: 'Supports multi-generational family estates on broad, private parcels.',
  },
};

@Injectable()
export class MlScoringService {
  private readonly logger = new Logger(MlScoringService.name);

  private getMlBaseUrl(): string {
    return (process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
  }

  private getMlTimeoutMs(): number {
    return Math.max(250, Number(process.env.ML_TIMEOUT_MS || 2500));
  }

  async getModelMetrics(): Promise<MlModelBenchmarkResponse> {
    const baseUrl = this.getMlBaseUrl();
    const timeoutMs = this.getMlTimeoutMs();

    try {
      const res = await fetch(`${baseUrl}/internal/v1/ml/metrics`, {
        method: 'GET',
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.ok) {
        const body = (await res.json()) as {
          modelVersion: string;
          metrics: Record<string, unknown>;
        };
        return {
          source: 'live-ml-service',
          modelVersion: body.modelVersion || String(body.metrics?.modelVersion || 'tie-ml-v2.0.0'),
          metrics: body.metrics || {},
        };
      }
    } catch (err: any) {
      this.logger.warn(
        `ML metrics endpoint unreachable (${err?.message || 'timeout'}); reading local artifact metrics.json.`
      );
    }

    const candidatePaths = [
      path.resolve(process.cwd(), 'services/ml/artifacts/metrics.json'),
      path.resolve(process.cwd(), '../../services/ml/artifacts/metrics.json'),
      path.resolve(__dirname, '../../../../../services/ml/artifacts/metrics.json'),
    ];
    for (const candidate of candidatePaths) {
      if (fs.existsSync(candidate)) {
        const parsed = JSON.parse(fs.readFileSync(candidate, 'utf8')) as Record<string, unknown>;
        return {
          source: 'artifact-cache',
          modelVersion: String(parsed.modelVersion || 'tie-ml-v2.0.0'),
          metrics: parsed,
        };
      }
    }

    throw new ServiceUnavailableException(
      'ML model benchmark metrics are currently unavailable.'
    );
  }

  async evaluateParcel(input: MlEvaluateParcelInput): Promise<MlEvaluateParcelOutput> {
    const baseUrl = this.getMlBaseUrl();
    const timeoutMs = this.getMlTimeoutMs();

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
    const distTourismM = g.distTourismM ?? 1500;
    const amenityCount1km = g.amenityCount1km ?? 2;
    const amenityCount3km = g.amenityCount3km ?? 6;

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

    const tourismAmenityScore = Math.max(
      20.0,
      Math.min(
        99.0,
        52.0 +
          26.0 * Math.exp(-distTourismM / 2400.0) +
          3.6 * Math.min(amenityCount1km, 6) +
          1.0 * Math.min(amenityCount3km, 14)
      )
    );

    const overallScore = Number(
      Math.max(
        5.0,
        Math.min(
          99.5,
          0.35 * topography +
            0.25 * landscapeEcology +
            0.3 * infrastructureAccess +
            0.1 * tourismAmenityScore
        )
      ).toFixed(1)
    );

    let grade = 'D_HIGH_RISK';
    if (overallScore >= 82.0) grade = 'A_EXCELLENT';
    else if (overallScore >= 68.0) grade = 'B_GOOD';
    else if (overallScore >= 50.0) grade = 'C_MODERATE_PREP';

    const predictedGradeProba: Record<string, number> = {
      A_EXCELLENT: grade === 'A_EXCELLENT' ? 0.84 : grade === 'B_GOOD' ? 0.12 : 0.02,
      B_GOOD: grade === 'B_GOOD' ? 0.78 : grade === 'A_EXCELLENT' ? 0.14 : 0.1,
      C_MODERATE_PREP: grade === 'C_MODERATE_PREP' ? 0.78 : grade === 'B_GOOD' ? 0.08 : 0.08,
      D_HIGH_RISK: grade === 'D_HIGH_RISK' ? 0.82 : grade === 'C_MODERATE_PREP' ? 0.1 : 0.01,
    };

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

    const contributions = this.computeLocalFeatureContributions(g);
    const shapExplanations = this.computeFallbackShap(g);

    const candidates = this.rankFallbackStandards(
      input.parcelAreaM2,
      g.slopeDeg,
      prefs.intendedUseSlug,
      prefs.targetBedrooms,
      prefs.budgetUsd
    );

    const recommendations: MlPlanRecommendation[] = candidates.map((c) => ({
      standardPlanSlug: c.slug,
      confidence: c.confidence,
      recommendedFoundation: foundation,
      recommendedEnergyPackage: energy,
      rationale: FALLBACK_RATIONALES[c.slug] || FALLBACK_RATIONALES['medium-bar'],
    }));

    const solutionRecs = this.rankFallbackSolutions(
      input.parcelAreaM2,
      g.slopeDeg,
      distTourismM,
      amenityCount3km,
      prefs.targetBedrooms,
      prefs.budgetUsd
    );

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
      modelVersion: 'tie-geotech-fallback-v2.0',
      selectedSuitabilityAlgorithm: 'DeterministicFallback',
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
        featureContributions: contributions,
        predictedGradeProba,
        shapBaseValue: 68.5,
        shapExplanations,
      },
      recommendedHousingSolutionSlug: solutionRecs[0].housingSolutionSlug,
      housingSolutionRecommendations: solutionRecs,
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

  private computeFallbackShap(
    g: MlEvaluateParcelInput['gisFeatures']
  ): MlShapExplanation[] {
    const distTourismM = g.distTourismM ?? 1500;
    const amenityCount3km = g.amenityCount3km ?? 6;

    const signedEntries: Array<{
      feature: string;
      labelVi: string;
      labelEn: string;
      value: number;
      unit: string;
      delta: number;
      explanationVi: string;
      explanationEn: string;
    }> = [
      {
        feature: 'slope_deg',
        labelVi: 'Độ dốc địa hình (DEM)',
        labelEn: 'Terrain Slope (DEM)',
        value: g.slopeDeg,
        unit: '°',
        delta: Number(
          (
            0.35 *
            (9.5 -
              1.35 * Math.max(0, g.slopeDeg - 6) -
              0.055 * Math.pow(Math.max(0, g.slopeDeg - 14), 2))
          ).toFixed(3)
        ),
        explanationVi:
          g.slopeDeg <= 12
            ? `Độ dốc ${g.slopeDeg.toFixed(1)}° tương đối thuận lợi cho thi công móng mô-đun.`
            : `Độ dốc ${g.slopeDeg.toFixed(1)}° khá lớn, đòi hỏi móng trụ cột (Pier & Beam) và gia cố taluy.`,
        explanationEn:
          g.slopeDeg <= 12
            ? `Moderate ${g.slopeDeg.toFixed(1)}° slope supports efficient modular foundation work.`
            : `Steep ${g.slopeDeg.toFixed(1)}° slope requires engineered pier-and-beam stabilization.`,
      },
      {
        feature: 'dist_road_m',
        labelVi: 'Khoảng cách tới đường bộ chính',
        labelEn: 'Distance to Primary Road',
        value: g.distRoadM,
        unit: 'm',
        delta: Number(
          (
            0.3 *
            (24 * Math.log1p(185 / 65) - 24 * Math.log1p(g.distRoadM / 65))
          ).toFixed(3)
        ),
        explanationVi:
          g.distRoadM <= 200
            ? `Cách đường chính ${Math.round(g.distRoadM)} m, thuận lợi đưa xe cẩu lắp ghép mô-đun.`
            : `Khoảng cách đường bộ ${Math.round(g.distRoadM)} m làm tăng chi phí mở đường nội bộ.`,
        explanationEn:
          g.distRoadM <= 200
            ? `Proximate ${Math.round(g.distRoadM)} m road access supports crane delivery.`
            : `Extended ${Math.round(g.distRoadM)} m road setback increases driveway civil budget.`,
      },
      {
        feature: 'dist_power_m',
        labelVi: 'Khoảng cách tới lưới điện',
        labelEn: 'Distance to Power Grid',
        value: g.distPowerM,
        unit: 'm',
        delta: Number(
          (
            0.3 *
            (15 * Math.log1p(210 / 95) - 15 * Math.log1p(g.distPowerM / 95))
          ).toFixed(3)
        ),
        explanationVi:
          g.distPowerM <= 250
            ? `Gần lưới điện (${Math.round(g.distPowerM)} m), tiết kiệm chi phí kéo tuyến hạ thế.`
            : `Cách xa lưới điện (${Math.round(g.distPowerM)} m), nên cân nhắc điện mặt trời lưu trữ.`,
        explanationEn:
          g.distPowerM <= 250
            ? `Close ${Math.round(g.distPowerM)} m power access reduces trenching cost.`
            : `Long ${Math.round(g.distPowerM)} m utility setback favors hybrid solar-battery setup.`,
      },
      {
        feature: 'flood_risk_index',
        labelVi: 'Chỉ số rủi ro ngập lụt',
        labelEn: 'Flood Risk Index',
        value: g.floodRiskIndex,
        unit: '',
        delta: Number(
          (
            0.35 * 34 * (0.12 - g.floodRiskIndex) -
            0.25 * 38 * Math.max(0, g.floodRiskIndex - 0.3)
          ).toFixed(3)
        ),
        explanationVi:
          g.floodRiskIndex < 0.25
            ? `Rủi ro ngập lụt thấp (${g.floodRiskIndex.toFixed(2)}), thoát nước tự nhiên an toàn.`
            : `Chỉ số ngập lụt cao (${g.floodRiskIndex.toFixed(2)}), cần nâng cốt nền và rãnh thoát lũ.`,
        explanationEn:
          g.floodRiskIndex < 0.25
            ? `Low flood risk index (${g.floodRiskIndex.toFixed(2)}) confirms safe drainage.`
            : `Elevated flood risk (${g.floodRiskIndex.toFixed(2)}) requires setback and elevated slab/piers.`,
      },
      {
        feature: 'ndvi',
        labelVi: 'Chỉ số phủ thực vật (NDVI)',
        labelEn: 'Vegetation Index (NDVI)',
        value: g.ndvi,
        unit: '',
        delta: Number(
          (0.25 * 42 * (Math.max(0, Math.min(0.85, g.ndvi)) - 0.62)).toFixed(3)
        ),
        explanationVi:
          g.ndvi >= 0.62
            ? `Độ phủ xanh tốt (NDVI = ${g.ndvi.toFixed(2)}), tăng giá trị cảnh quan nghỉ dưỡng.`
            : `Độ phủ xanh trung bình (NDVI = ${g.ndvi.toFixed(2)}), nên bổ sung cây xanh tạo vi khí hậu.`,
        explanationEn:
          g.ndvi >= 0.62
            ? `Strong vegetation canopy (NDVI = ${g.ndvi.toFixed(2)}) boosts eco-resort appeal.`
            : `Moderate vegetation (NDVI = ${g.ndvi.toFixed(2)}) can be enhanced with native landscaping.`,
      },
      {
        feature: 'dist_tourism_m',
        labelVi: 'Khoảng cách tới điểm du lịch',
        labelEn: 'Distance to Tourism Anchor',
        value: distTourismM,
        unit: 'm',
        delta: Number(
          (
            0.1 *
            (26 * Math.exp(-distTourismM / 2400) - 26 * Math.exp(-1500 / 2400) +
              (amenityCount3km - 6) * 0.8)
          ).toFixed(3)
        ),
        explanationVi:
          distTourismM <= 1500
            ? `Gần điểm du lịch (${Math.round(distTourismM)} m), thuận lợi khai thác lưu trú nghỉ dưỡng.`
            : `Khoảng cách tới điểm du lịch ${Math.round(distTourismM)} m hướng tới nhóm khách tìm yên tĩnh.`,
        explanationEn:
          distTourismM <= 1500
            ? `Close ${Math.round(distTourismM)} m tourism proximity strengthens hospitality demand.`
            : `Quieter ${Math.round(distTourismM)} m setback suits private retreat positioning.`,
      },
    ];

    signedEntries.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
    const top5 = signedEntries.slice(0, 5);
    const totalAbs = top5.reduce((acc, item) => acc + Math.max(0.1, Math.abs(item.delta)), 0) || 1;

    const shapExplanations: MlShapExplanation[] = top5.map((item) => ({
      feature: item.feature,
      labelVi: item.labelVi,
      labelEn: item.labelEn,
      value: Number(item.value.toFixed(4)),
      unit: item.unit,
      shapValue: item.delta,
      direction: item.delta >= 0 ? 'positive' : 'negative',
      impactPct: Number(((Math.max(0.1, Math.abs(item.delta)) / totalAbs) * 100).toFixed(1)),
      explanationVi: item.explanationVi,
      explanationEn: item.explanationEn,
    }));

    return shapExplanations;
  }

  private rankFallbackSolutions(
    areaM2: number,
    slopeDeg: number,
    distTourismM: number,
    amenityCount3km: number,
    beds: number,
    budgetUsd?: number
  ): MlHousingSolutionRecommendation[] {
    const budget = budgetUsd ?? 560000;
    let ranked: Array<{ slug: string; confidence: number }>;

    if (areaM2 < 700 || beds === 0 || budget < 310000) {
      ranked = [
        { slug: 'adu', confidence: 0.68 },
        { slug: 'starter-home', confidence: 0.2 },
        { slug: 'second-home', confidence: 0.12 },
      ];
    } else if (areaM2 >= 2500 && beds >= 4 && budget >= 980000) {
      ranked =
        distTourismM <= 1800 || amenityCount3km >= 7
          ? [
              { slug: 'micro-hospitality', confidence: 0.62 },
              { slug: 'multi-gen-compound', confidence: 0.24 },
              { slug: 'investment-property', confidence: 0.14 },
            ]
          : [
              { slug: 'multi-gen-compound', confidence: 0.6 },
              { slug: 'forever-home', confidence: 0.25 },
              { slug: 'micro-hospitality', confidence: 0.15 },
            ];
    } else if (distTourismM <= 1400 && amenityCount3km >= 6 && budget >= 540000) {
      ranked = [
        { slug: 'investment-property', confidence: 0.58 },
        { slug: 'hybrid-home', confidence: 0.26 },
        { slug: 'second-home', confidence: 0.16 },
      ];
    } else if (beds >= 3 && areaM2 >= 1850 && slopeDeg <= 12.5 && budget >= 680000) {
      ranked = [
        { slug: 'forever-home', confidence: 0.56 },
        { slug: 'hybrid-home', confidence: 0.27 },
        { slug: 'second-home', confidence: 0.17 },
      ];
    } else {
      ranked = [
        { slug: 'second-home', confidence: 0.58 },
        { slug: 'hybrid-home', confidence: 0.26 },
        { slug: 'starter-home', confidence: 0.16 },
      ];
    }

    return ranked.map((r) => {
      const rat =
        FALLBACK_SOLUTION_RATIONALES[r.slug] || FALLBACK_SOLUTION_RATIONALES['second-home'];
      return {
        housingSolutionSlug: r.slug,
        confidence: r.confidence,
        rationaleVi: rat.vi,
        rationaleEn: rat.en,
      };
    });
  }

  private rankFallbackStandards(
    areaM2: number,
    slopeDeg: number,
    useSlug: string,
    beds: number,
    budgetUsd?: number
  ): Array<{ slug: string; confidence: number }> {
    const budget = budgetUsd ?? 580000;
    if (useSlug === 'adu' || areaM2 < 680 || beds === 0 || budget < 310000) {
      return [
        { slug: 'adu', confidence: 0.68 },
        { slug: 'small-bar', confidence: 0.22 },
        { slug: 'medium-bar', confidence: 0.1 },
      ];
    }
    if (
      (useSlug === 'multi-gen-compound' || useSlug === 'micro-hospitality') &&
      areaM2 >= 2300 &&
      beds >= 4 &&
      budget >= 900000
    ) {
      return [
        { slug: 'village', confidence: 0.62 },
        { slug: 'big-l', confidence: 0.24 },
        { slug: 'dogtrot', confidence: 0.14 },
      ];
    }
    if (beds >= 4 && slopeDeg <= 14.0 && areaM2 >= 1900 && budget >= 760000) {
      return [
        { slug: 'big-l', confidence: 0.56 },
        { slug: 'village', confidence: 0.26 },
        { slug: 'big-bar', confidence: 0.18 },
      ];
    }
    if (beds <= 1 || (slopeDeg > 16.5 && beds <= 2) || areaM2 < 1050 || budget < 430000) {
      return [
        { slug: 'small-bar', confidence: 0.6 },
        { slug: 'medium-bar', confidence: 0.27 },
        { slug: 'adu', confidence: 0.13 },
      ];
    }
    if (useSlug === 'hybrid-home' && areaM2 >= 1350 && slopeDeg <= 15.0 && budget >= 500000) {
      return [
        { slug: 'dogtrot', confidence: 0.55 },
        { slug: 'small-l', confidence: 0.26 },
        { slug: 'medium-bar', confidence: 0.19 },
      ];
    }
    if (beds >= 3 && areaM2 >= 1650 && budget >= 620000) {
      return [
        { slug: 'big-bar', confidence: 0.52 },
        { slug: 'dogtrot', confidence: 0.29 },
        { slug: 'big-l', confidence: 0.19 },
      ];
    }
    return [
      { slug: 'medium-bar', confidence: 0.58 },
      { slug: 'small-l', confidence: 0.26 },
      { slug: 'dogtrot', confidence: 0.16 },
    ];
  }
}
