from __future__ import annotations

from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class CoordinatesDto(BaseModel):
    lat: float = Field(..., ge=-90.0, le=90.0)
    lng: float = Field(..., ge=-180.0, le=180.0)


class GisFeaturesDto(BaseModel):
    elevationM: float = Field(..., ge=-50.0, le=5000.0)
    slopeDeg: float = Field(..., ge=0.0, le=65.0)
    aspectDeg: float = Field(165.0, ge=0.0, le=360.0)
    ndvi: float = Field(..., ge=-1.0, le=1.0)
    mndwi: float = Field(..., ge=-1.0, le=1.0)
    distRoadM: float = Field(..., ge=0.0, le=20000.0)
    distPowerM: float = Field(..., ge=0.0, le=20000.0)
    distWaterM: float = Field(300.0, ge=0.0, le=50000.0)
    floodRiskIndex: float = Field(0.05, ge=0.0, le=1.0)
    distTourismM: float = Field(1500.0, ge=0.0, le=50000.0)
    amenityCount1km: int = Field(2, ge=0, le=500)
    amenityCount3km: int = Field(6, ge=0, le=2000)


class ClientPreferencesDto(BaseModel):
    intendedUseSlug: str = Field("second-home", min_length=2, max_length=64)
    targetBedrooms: int = Field(2, ge=0, le=8)
    finishTier: str = Field("signature", min_length=2, max_length=40)
    budgetUsd: Optional[float] = Field(None, ge=50000.0, le=10000000.0)


class EvaluateParcelRequest(BaseModel):
    coordinates: CoordinatesDto
    regionCode: str = Field("VN-BAVI", min_length=2, max_length=40)
    parcelAreaM2: float = Field(..., gt=50.0, le=500000.0)
    gisFeatures: GisFeaturesDto
    clientPreferences: ClientPreferencesDto = Field(default_factory=ClientPreferencesDto)


class SubScoresDto(BaseModel):
    topography: float
    landscapeEcology: float
    infrastructureAccess: float


class RiskFlagDto(BaseModel):
    code: str
    severity: str
    message: str


class FeatureContributionDto(BaseModel):
    feature: str
    impact: float


class ShapExplanationDto(BaseModel):
    feature: str
    labelVi: str
    labelEn: str
    value: float
    unit: str
    shapValue: float
    direction: str
    impactPct: float
    explanationVi: str
    explanationEn: str


class SuitabilityResultDto(BaseModel):
    overallScore: float
    grade: str
    buildable: bool
    subScores: SubScoresDto
    riskFlags: List[RiskFlagDto]
    featureContributions: List[FeatureContributionDto]
    predictedGradeProba: Dict[str, float] = Field(default_factory=dict)
    shapBaseValue: float = 0.0
    shapExplanations: List[ShapExplanationDto] = Field(default_factory=list)


class PlanRecommendationDto(BaseModel):
    standardPlanSlug: str
    confidence: float
    recommendedFoundation: str
    recommendedEnergyPackage: str
    rationale: str


class HousingSolutionRecommendationDto(BaseModel):
    housingSolutionSlug: str
    confidence: float
    rationaleVi: str
    rationaleEn: str


class CostPredictionDto(BaseModel):
    predictedSitePrepCostUsd: float
    regionalHardCostMultiplier: float
    expectedVariancePct: float


class EvaluateParcelResponse(BaseModel):
    modelVersion: str
    selectedSuitabilityAlgorithm: str
    suitability: SuitabilityResultDto
    recommendedHousingSolutionSlug: str
    housingSolutionRecommendations: List[HousingSolutionRecommendationDto] = Field(
        default_factory=list
    )
    recommendations: List[PlanRecommendationDto]
    costPrediction: CostPredictionDto


class HealthResponse(BaseModel):
    status: str
    modelVersion: str
    loadedModels: List[str]
    selectedAlgorithm: Optional[str] = None
    shapExplainerReady: bool = False
    metricsSummary: Optional[Dict[str, float]] = None


class ModelMetricsResponse(BaseModel):
    modelVersion: str
    metrics: Dict[str, Any]
