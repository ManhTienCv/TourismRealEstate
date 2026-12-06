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
  };
  clientPreferences: {
    intendedUseSlug: string;
    targetBedrooms: number;
    finishTier: string;
  };
}

export interface MlRiskFlag {
  code: string;
  severity: string;
  message: string;
}

export interface MlPlanRecommendation {
  standardPlanSlug: string;
  confidence: number;
  recommendedFoundation: string;
  recommendedEnergyPackage: string;
  rationale: string;
}

export interface MlEvaluateParcelOutput {
  engineMode: 'ml-random-forest' | 'deterministic-fallback';
  modelVersion: string;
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
  };
  recommendations: MlPlanRecommendation[];
  costPrediction: {
    predictedSitePrepCostUsd: number;
    regionalHardCostMultiplier: number;
    expectedVariancePct: number;
  };
}
