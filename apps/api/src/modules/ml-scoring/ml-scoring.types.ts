export interface MlEvaluateParcelInput {
  coordinates: {
    lat: number;
    lng: number;
  };
  regionCode: string;
  parcelAreaM2: number;
  gisFeatures: {
    elevationM: number;
    slopeDeg: number;
    aspectDeg: number;
    ndvi: number;
    mndwi: number;
    distRoadM: number;
    distPowerM: number;
    distWaterM: number;
    floodRiskIndex: number;
    distTourismM?: number;
    amenityCount1km?: number;
    amenityCount3km?: number;
  };
  clientPreferences: {
    intendedUseSlug: string;
    targetBedrooms: number;
    finishTier: string;
    budgetUsd?: number;
  };
}

export interface MlRiskFlag {
  code: string;
  severity: string;
  message: string;
}

export interface MlShapExplanation {
  feature: string;
  labelVi: string;
  labelEn: string;
  value: number;
  unit: string;
  shapValue: number;
  direction: 'positive' | 'negative';
  impactPct: number;
  explanationVi: string;
  explanationEn: string;
}

export interface MlHousingSolutionRecommendation {
  housingSolutionSlug: string;
  confidence: number;
  rationaleVi: string;
  rationaleEn: string;
}

export interface MlPlanRecommendation {
  standardPlanSlug: string;
  confidence: number;
  recommendedFoundation: string;
  recommendedEnergyPackage: string;
  rationale: string;
}

export type LiveMlEngineMode = 'ml-lightgbm' | 'ml-random-forest';
export type MlEngineMode = LiveMlEngineMode | 'deterministic-fallback';

export function isLiveMlEngineMode(mode?: string | null): mode is LiveMlEngineMode {
  return mode === 'ml-lightgbm' || mode === 'ml-random-forest';
}

export interface MlEvaluateParcelOutput {
  engineMode: MlEngineMode;
  modelVersion: string;
  selectedSuitabilityAlgorithm?: string;
  suitability: {
    overallScore: number;
    grade: string;
    buildable: boolean;
    subScores: {
      topography: number;
      landscapeEcology: number;
      infrastructureAccess: number;
    };
    riskFlags: MlRiskFlag[];
    featureContributions: Array<{ feature: string; impact: number }>;
    predictedGradeProba?: Record<string, number>;
    shapBaseValue?: number;
    shapExplanations?: MlShapExplanation[];
  };
  recommendedHousingSolutionSlug?: string;
  housingSolutionRecommendations?: MlHousingSolutionRecommendation[];
  recommendations: MlPlanRecommendation[];
  costPrediction: {
    predictedSitePrepCostUsd: number;
    regionalHardCostMultiplier: number;
    expectedVariancePct: number;
  };
}

export interface MlModelBenchmarkResponse {
  source: 'live-ml-service' | 'artifact-cache';
  modelVersion: string;
  metrics: Record<string, unknown>;
}
