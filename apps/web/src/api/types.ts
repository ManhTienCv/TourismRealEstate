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

export interface EvaluateLandInput {
  parcelCode?: string;
  latitude?: number;
  longitude?: number;
  regionCode?: string;
  areaM2?: number;
  intendedUseSlug?: string;
  targetBedrooms?: number;
  finishTier?: 'essential' | 'signature' | 'bespoke';
  gisOverrides?: Partial<{
    elevationM: number;
    slopeDeg: number;
    aspectDeg: number;
    ndvi: number;
    mndwi: number;
    distRoadM: number;
    distPowerM: number;
    distWaterM: number;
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
  floodRiskIndex: number;
}

export interface LandEvaluationReportDto {
  id: string;
  referenceCode: string;
  engineMode: 'ml-random-forest' | 'deterministic-fallback';
  modelVersion: string;
  userId: string | null;
  parcel: LandParcelDto;
  appliedGisFeatures?: AppliedGisFeaturesDto;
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
  };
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
// Phase 6 — Admin Portal & RBAC Types
// =========================================================================
export interface AdminOverviewDto {
  counts: {
    users: number;
    clients: number;
    admins: number;
    portfolioProjects: number;
    developmentOpportunities: number;
    standardPlans: number;
    catalogLandParcels: number;
    spacePlans: number;
    projectEstimates: number;
    landEvaluations: number;
    leadsTotal: number;
  };
  leadsByType: {
    QUIZ: number;
    CONTACT: number;
    NEWSLETTER: number;
  };
  evaluationsByEngine: Record<string, number>;
  averageSuitabilityByRegion: Array<{
    regionCode: string;
    count: number;
    avgScore: number;
  }>;
  recentActivity: {
    leads: Array<{
      id: string;
      type: 'QUIZ' | 'CONTACT' | 'NEWSLETTER';
      email: string;
      fullName: string | null;
      locationText: string | null;
      partnershipType: string | null;
      createdAt: string;
    }>;
    evaluations: Array<{
      id: string;
      referenceCode: string;
      parcelCode: string;
      parcelTitle: string;
      regionCode: string;
      suitabilityScore: number;
      grade: string;
      engineMode: string;
      recommendedPlanName: string;
      createdAt: string;
    }>;
  };
  systemHealth: {
    database: 'ok' | 'degraded';
    postgisVersion: string | null;
    mlService: {
      status: 'online' | 'offline';
      modelVersion: string | null;
      latencyMs: number | null;
    };
  };
}

export interface AdminLeadItem {
  id: string;
  type: 'QUIZ' | 'CONTACT' | 'NEWSLETTER';
  referenceCode: string | null;
  email: string;
  fullName: string | null;
  phone: string | null;
  locationText: string | null;
  partnershipType: string | null;
  payload: Record<string, unknown>;
  userId: string | null;
  user: {
    id: string;
    email: string;
    fullName: string;
    role: 'CLIENT' | 'ADMIN';
  } | null;
  createdAt: string;
}

export interface AdminEstimateItem {
  id: string;
  referenceCode: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string | null;
  landStatus: string;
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
  user: {
    id: string;
    email: string;
    fullName: string;
  } | null;
  customConfig: Record<string, unknown>;
  costBreakdown: Record<string, unknown>;
  createdAt: string;
}

export interface AdminEvaluationItem {
  id: string;
  referenceCode: string;
  suitabilityScore: number;
  grade: string;
  engineMode: 'ml-random-forest' | 'deterministic-fallback' | string;
  modelVersion: string;
  parcel: {
    id: string;
    parcelCode: string;
    title: string | null;
    regionCode: string;
    areaM2: number;
    slopeDeg: number;
    latitude: number;
    longitude: number;
  };
  recommendedPlan: {
    id: string;
    slug: string;
    name: string;
    sqftArea: number;
  } | null;
  user: {
    id: string;
    email: string;
    fullName: string;
  } | null;
  costEstimate: Record<string, unknown>;
  subScores: Record<string, unknown>;
  createdAt: string;
}

export interface AdminParcelItem extends LandParcelDto {
  evaluationsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAdminParcelInput {
  parcelCode: string;
  title: string;
  regionCode: string;
  addressText?: string | null;
  areaM2: number;
  elevationM: number;
  slopeDeg: number;
  aspectDeg?: number;
  ndvi: number;
  mndwi: number;
  distRoadM: number;
  distPowerM: number;
  distWaterM?: number;
  floodRiskIndex: number;
  latitude: number;
  longitude: number;
  boundaryGeoJson?: Record<string, unknown>;
}

export type UpdateAdminParcelInput = Partial<CreateAdminParcelInput>;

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
