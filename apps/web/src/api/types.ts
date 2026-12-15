export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface SpatialFilterParams {
  bbox?: string;
  lat?: number;
  lng?: number;
  radiusKm?: number;
}

export interface PortfolioQueryParams extends SpatialFilterParams {
  country?: 'VN' | 'US' | 'ALL';
  regionCode?: string;
  solution?: string;
  standard?: string;
  bedrooms?: string;
  bathrooms?: string;
  area?: string;
  status?: string;
  includeHidden?: boolean;
  page?: number;
  limit?: number;
}

export interface AuthUserDto {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: 'CLIENT' | 'ADMIN';
  createdAt: string;
  updatedAt: string;
}

export interface AuthSessionResponse {
  user: AuthUserDto;
  accessToken: string;
  refreshToken: string;
}

export interface AuthMeResponse {
  user: AuthUserDto;
  stats: {
    spacePlansCount: number;
    estimatesCount: number;
    leadsCount: number;
    landEvaluationsCount?: number;
  };
}

export interface DevelopmentParcelItem {
  id: string;
  title: string;
  slug: string;
  readableLocation: string;
  summary: string;
  image: string;
  imageUrl: string;
  isCustomHtml: boolean;
  categories: Array<{ id?: string; title: string; slug?: string }>;
  latitude: number | null;
  longitude: number | null;
  location: { lat: number; lng: number } | null;
  standardPlan?: { id: string; slug: string; name: string } | null;
  housingSolution?: { id: string; slug: string; name: string } | null;
  distanceKm?: number;
}

export interface DevelopmentDetailItem extends DevelopmentParcelItem {
  tabbedNav?: Record<string, unknown> | null;
  pageModules?: unknown[];
  customHtml?: string | null;
  seo?: Record<string, unknown> | null;
  nearbyDevelopments?: Array<{
    id: string;
    slug: string;
    title: string;
    readableLocation: string;
    imageUrl: string;
    latitude: number;
    longitude: number;
    distanceKm: number;
  }>;
}

export interface GuideCategoryItem {
  id: string;
  slug: string;
  title: string;
  sortOrder: number;
  articleCount: number;
}

export interface GuideArticleSummary {
  id: string;
  slug: string;
  title: string;
  date: string;
  publishedDate: string;
  publishedAt?: string | null;
  author: string;
  heroImage: string;
  heroImageUrl: string;
  excerpt: string;
  categories: Array<{ id: string; slug: string; title: string }>;
}

export interface GuideArticleDetail extends GuideArticleSummary {
  contentBlocks: unknown[];
  content: unknown[];
  relatedArticles: GuideArticleSummary[];
}

export interface LandReportArticleDto {
  id: string;
  slug: string;
  kind: 'LAND_REPORT' | 'TOWN_GUIDE';
  kindLabel: 'Land Report' | 'Town Guides';
  categoryLabel: string;
  townGuideNumber: string | null;
  areaName: string | null;
  region: string | null;
  dateLabel: string;
  monthGroup: string;
  sortOrderLatest: number;
  topScore: number;
  readTime: string;
  title: string;
  subtitle: string;
  coverImage: string;
  coverImageUrl: string;
  keyTakeaways: string[];
  sections?: Array<{ heading: string; paragraphs: string[] }>;
  notes?: LandReportNoteDto[];
}

export interface LandReportNoteDto {
  id: string;
  code: string;
  articleId: string;
  attachedArticleId: string;
  author: string;
  date: string;
  dateLabel: string;
  body: string;
  article?: {
    id: string;
    slug: string;
    title: string;
    coverImageUrl: string;
    categoryLabel: string;
    kind: string;
  };
}

export interface SpacePlanItem {
  id: string;
  userId: string;
  standardPlanId: string;
  standardPlan: {
    id: string;
    slug: string;
    name: string;
    title: string;
  } | null;
  name: string;
  previewMode: 'axon' | 'cover' | string;
  selectedBedrooms: string;
  selectedAddons: string[];
  changeNotes: string;
  computedSqft: number;
  estimatedCostLow: number;
  estimatedCostHigh: number;
  latitude: number | null;
  longitude: number | null;
  location: { lat: number; lng: number } | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSpacePlanInput {
  name: string;
  standardPlanSlug?: string;
  standardPlanId?: string;
  previewMode?: 'axon' | 'cover';
  selectedBedrooms?: string | number;
  selectedAddons?: string[];
  changeNotes?: string;
  latitude?: number;
  longitude?: number;
}

export type UpdateSpacePlanInput = Partial<
  Omit<CreateSpacePlanInput, 'latitude' | 'longitude'>
> & {
  latitude?: number | null;
  longitude?: number | null;
};

export interface LandParcelDto {
  id: string;
  parcelCode: string;
  title: string;
  regionCode: string;
  addressText: string | null;
  areaM2: number;
  elevationM: number;
  slopeDeg: number;
  aspectDeg: number;
  ndvi: number;
  mndwi: number;
  distRoadM: number;
  distPowerM: number;
  distWaterM: number;
  floodRiskIndex: number;
  latitude: number;
  longitude: number;
  location: { lat: number; lng: number };
  boundaryGeoJson: Record<string, unknown> | null;
  distanceKm?: number;
}

export interface GeoJsonPolygon {
  type: 'Polygon';
  coordinates: number[][][];
}

export interface EvaluateLandInput {
  parcelCode?: string;
  latitude?: number;
  longitude?: number;
  regionCode?: string;
  areaM2?: number;
  boundaryGeoJson?: GeoJsonPolygon | Record<string, unknown>;
  intendedUseSlug?: string;
  targetBedrooms?: number;
  finishTier?: 'essential' | 'signature' | 'bespoke';
  budgetUsd?: number;
  gisOverrides?: Partial<{
    elevationM: number;
    slopeDeg: number;
    aspectDeg: number;
    ndvi: number;
    mndwi: number;
    distRoadM: number;
    distPowerM: number;
    distWaterM: number;
    distTourismM: number;
    amenityCount1km: number;
    amenityCount3km: number;
    floodRiskIndex: number;
  }>;
}

export interface AppliedGisFeaturesDto {
  elevationM: number;
  slopeDeg: number;
  aspectDeg: number;
  ndvi: number;
  mndwi: number;
  distRoadM: number;
  distPowerM: number;
  distWaterM: number;
  distTourismM?: number;
  amenityCount1km?: number;
  amenityCount3km?: number;
  floodRiskIndex: number;
}

export interface ShapExplanationDto {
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

export interface HousingSolutionRecommendationDto {
  housingSolutionSlug: string;
  confidence: number;
  rationaleVi: string;
  rationaleEn: string;
}

export interface SpatialNeighborDto {
  featureCode: string;
  name: string;
  category: string | null;
  distanceM: number;
}

export interface SpatialTerrainZoneDto {
  featureCode: string;
  name: string;
  category: string | null;
  regionCode: string;
  matchedBy: 'ST_Intersects' | 'KNN_FALLBACK';
}

export interface SpatialBufferMetricsDto {
  amenityCount1km: number;
  amenityCount3km: number;
  tourismCount3km: number;
}

export interface SpatialParcelMorphologyDto {
  areaM2: number;
  perimeterM: number;
  compactnessIndex: number;
  isPolygonInput: boolean;
}

export interface SpatialExtractionSummaryDto {
  nearestRoad: SpatialNeighborDto | null;
  nearestWater: SpatialNeighborDto | null;
  nearestTourism: SpatialNeighborDto | null;
  terrainZone: SpatialTerrainZoneDto | null;
  bufferMetrics: SpatialBufferMetricsDto;
  parcelMorphology: SpatialParcelMorphologyDto;
  postgisQueryMs: number;
}

export interface ExtractSpatialFeaturesInput {
  boundaryGeoJson?: GeoJsonPolygon | Record<string, unknown>;
  latitude?: number;
  longitude?: number;
  areaM2?: number;
}

export interface SpatialExtractionResponseDto extends SpatialExtractionSummaryDto {
  regionCode: string;
  centroid: { lat: number; lng: number };
  gisFeatures: Required<AppliedGisFeaturesDto>;
  boundaryGeoJson: Record<string, unknown> | null;
}

export interface ModelBenchmarkRowDto {
  algorithm: string;
  displayName: string;
  cvStrategy: string;
  accuracy: number;
  macroF1: number;
  rocAucOvrMacro: number;
  r2: number;
  mae: number;
  accuracyStd: number;
  r2Std: number;
  treeExplainerCompatible: boolean;
}

export interface GisAblationMetricsDto {
  featureCount: number;
  accuracy: number;
  macroF1: number;
  rocAucOvrMacro: number;
  r2: number;
  mae: number;
}

export interface ModelBenchmarkResponseDto {
  source: 'live-ml-service' | 'artifact-cache';
  modelVersion: string;
  metrics: {
    modelVersion: string;
    selectedSuitabilityAlgorithm: string;
    datasetRows: number;
    trainRows: number;
    testRows: number;
    regions?: string[];
    suitabilityR2: number;
    suitabilityCvR2?: number;
    suitabilityMae: number;
    suitabilityAccuracy: number;
    suitabilityMacroF1: number;
    suitabilityRocAucOvrMacro: number;
    standardTop1Accuracy?: number;
    standardTop3Accuracy?: number;
    standardMacroF1?: number;
    solutionTop1Accuracy?: number;
    solutionTop3Accuracy?: number;
    costMapePct: number;
    costMaeUsd: number;
    costR2: number;
    spatialGroupKFoldBenchmark: ModelBenchmarkRowDto[];
    gisAblation: {
      evaluatedAlgorithm: string;
      cvStrategy: string;
      withGisFeatures: GisAblationMetricsDto;
      withoutGisFeatures: GisAblationMetricsDto;
      gisLift: {
        deltaAccuracy: number;
        deltaMacroF1: number;
        deltaRocAuc: number;
        deltaR2: number;
        deltaMae: number;
      };
    };
    recommendationScenarioValidation: {
      scenarioCount: number;
      targetTop3Accuracy: number;
      passedTarget: boolean;
      standardTop1Accuracy: number;
      standardTop3Accuracy: number;
      standardMacroF1: number;
      housingSolutionTop1Accuracy: number;
      housingSolutionTop3Accuracy: number;
    };
    featureImportances?: Array<{ feature: string; importance: number }>;
  };
}

export interface LandEvaluationReportDto {
  id: string;
  referenceCode: string;
  engineMode: 'ml-lightgbm' | 'ml-random-forest' | 'deterministic-fallback';
  modelVersion: string;
  selectedSuitabilityAlgorithm?: string | null;
  userId: string | null;
  parcel: LandParcelDto;
  appliedGisFeatures?: AppliedGisFeaturesDto;
  spatialExtraction?: SpatialExtractionSummaryDto | null;
  suitability: {
    overallScore: number;
    grade: string;
    buildable: boolean;
    subScores: {
      topography: number;
      landscapeEcology: number;
      infrastructureAccess: number;
    };
    riskFlags: Array<{ code: string; severity: string; message: string }>;
    featureContributions: Array<{ feature: string; impact: number }>;
    predictedGradeProba?: Record<string, number>;
    shapBaseValue?: number;
    shapExplanations?: ShapExplanationDto[];
  };
  recommendedHousingSolutionSlug?: string | null;
  housingSolutionRecommendations?: HousingSolutionRecommendationDto[];
  recommendedPlan: {
    id: string;
    slug: string;
    name: string;
    sqftArea: number;
    bedrooms: number;
    bathrooms: number;
    baseCostPerSqft: number;
    exteriorImageUrl: string;
    axon3dImageUrl: string;
  };
  recommendations: Array<{
    standardPlanSlug: string;
    confidence: number;
    recommendedFoundation: string;
    recommendedEnergyPackage: string;
    rationale: string;
  }>;
  costEstimate: {
    recommendedPlanSlug: string;
    recommendedPlanName: string;
    sqft: number;
    finishTier: string;
    baseHardCost: number;
    finishAndCladdingCost: number;
    totalHardCost: number;
    sitePrepCost: number;
    softCost: number;
    contingencyCost: number;
    grandTotalCost: number;
    pricePerSqft: number;
    regionalHardCostMultiplier: number;
    expectedVariancePct: number;
  };
  createdAt: string;
}

// =========================================================================
// Phase 7 — Parcel Comparison & Personal Account Dossier Types
// =========================================================================
export interface LandComparisonHighlightsDto {
  highestOverallScoreRef: string;
  highestTopographyRef: string;
  highestEcologyRef: string;
  highestInfrastructureRef: string;
  lowestGrandTotalCostRef: string;
  lowestSlopeRef: string;
}

export interface LandComparisonResponseDto {
  items: LandEvaluationReportDto[];
  highlights: LandComparisonHighlightsDto;
}

export interface MyEstimateItemDto {
  id: string;
  referenceCode: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string | null;
  landStatus: string;
  landEvaluationId: string | null;
  standardPlan: {
    id: string;
    slug: string;
    name: string;
    sqftArea: number;
  } | null;
  housingSolution: {
    id: string;
    slug: string;
    name: string;
  } | null;
  customConfig: Record<string, unknown>;
  costBreakdown: Record<string, unknown>;
  totalCost: number;
  createdAt: string;
}

// =========================================================================
// Phase D — Smart Briefing & Client Lead CRM Tracking Types
// =========================================================================
export type LeadStatus = 'NEW' | 'CONTACTED' | 'EVALUATING' | 'PROPOSAL_SENT' | 'CLOSED';

export interface QuizBriefingProfileDto {
  intendedUseSlug: string;
  rawUseCase: string | null;
  targetBedrooms: number;
  rawBedroom: string | null;
  estimatedBudgetUsd: number | null;
  budgetRangeKey: string | null;
  hasLand: 'owned' | 'looking' | 'unknown';
  timeline: string | null;
  preferredStandardSlug: string | null;
  isCustomDesignRequested: boolean;
  hasInspirationLinks: boolean;
  primaryConcern: string | null;
  matchedRegionCode: string | null;
  matchedRegionLabelVi: string;
  matchedRegionLabelEn: string;
  locationText: string | null;
}

export interface QuizBriefingParcelDto {
  parcelCode: string;
  title: string;
  regionCode: string;
  addressText: string | null;
  areaM2: number;
  slopeDeg: number;
  elevationM: number;
  ndvi: number;
  distRoadM: number;
  latitude: number;
  longitude: number;
  isExactRegionMatch: boolean;
  matchReasonVi: string;
  matchReasonEn: string;
}

export interface QuizBriefingStandardDto {
  slug: string;
  name: string;
  tagline: string;
  bedrooms: number;
  bathrooms: number;
  sqftArea: number;
  areaM2: number;
  baseCostLow: number;
  baseCostHigh: number;
  exteriorImageUrl: string;
  axon3dImageUrl: string;
  matchReasonVi: string;
  matchReasonEn: string;
}

export interface QuizBriefingVnProjectDto {
  slug: string;
  title: string;
  location: string;
  regionCode: string | null;
  heroImageUrl: string;
  actualSqft: number;
  areaM2: number | null;
  standardSlug: string | null;
  standardName: string | null;
  architect: string | null;
  year: string | null;
}

export interface QuizBriefingResponseDto {
  referenceCode: string;
  status: LeadStatus;
  createdAt: string;
  locationText: string | null;
  extractedProfile: QuizBriefingProfileDto;
  isRegionFallback: boolean;
  recommendedParcels: QuizBriefingParcelDto[];
  recommendedStandards: QuizBriefingStandardDto[];
  referenceVnProjects: QuizBriefingVnProjectDto[];
}

export interface MyLeadItemDto {
  id: string;
  referenceCode: string | null;
  type: 'QUIZ' | 'CONTACT' | 'NEWSLETTER';
  status: LeadStatus;
  locationText: string | null;
  partnershipType: string | null;
  summary: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}
