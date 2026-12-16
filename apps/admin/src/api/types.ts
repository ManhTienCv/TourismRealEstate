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
  pendingBadges?: {
    newLeads: number;
    unverifiedTranslations: number;
    customParcels: number;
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

export type LeadStatus = 'NEW' | 'CONTACTED' | 'EVALUATING' | 'PROPOSAL_SENT' | 'CLOSED';

export interface AdminLeadItem {
  id: string;
  type: 'QUIZ' | 'CONTACT' | 'NEWSLETTER';
  status: LeadStatus;
  adminNotes: string | null;
  assignedTo: string | null;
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
  updatedAt: string;
}

export interface UpdateAdminLeadInput {
  status?: LeadStatus;
  adminNotes?: string | null;
  assignedTo?: string | null;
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
  engineMode: 'ml-lightgbm' | 'ml-random-forest' | 'deterministic-fallback' | string;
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

export interface AdminParcelItem {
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

export interface AdminTranslationItem {
  id: string;
  entityType: string;
  entitySlug: string;
  locale: 'vi' | 'en';
  sourceLocale: 'vi' | 'en';
  sourceHash: string;
  provider: string;
  modelName: string | null;
  isVerified: boolean;
  title: string;
  readableLocation: string;
  projectCountry: string;
  payloadMode: 'pageModules' | 'strings';
  stringCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminTranslationsSummary {
  total: number;
  verifiedCount: number;
  aiCachedCount: number;
  manualCount: number;
  missingUsViCount: number;
  visibleUsTotal: number;
  activeProvider: 'none' | 'gemini';
  configured: boolean;
  primaryModel: string | null;
  fallbackModel: string | null;
}

export interface AdminTranslationsListResponse extends PaginatedResponse<AdminTranslationItem> {
  summary: AdminTranslationsSummary;
}

export interface AdminTranslationCandidate {
  slug: string;
  title: string;
  location: string;
  country: string;
  sourceLocale: 'vi' | 'en';
  hasVi: boolean;
  viVerified: boolean;
  viTranslationId: string | null;
  hasEn: boolean;
  enVerified: boolean;
  enTranslationId: string | null;
}

export interface AdminTranslationEntryPair {
  key: string;
  sourceText: string;
  translatedText: string;
}

export interface AdminTranslationDetail {
  id: string;
  entityType: string;
  entitySlug: string;
  locale: 'vi' | 'en';
  sourceLocale: 'vi' | 'en';
  sourceHash: string;
  provider: string;
  modelName: string | null;
  isVerified: boolean;
  title: string;
  readableLocation: string;
  projectTitle: string;
  projectLocation: string;
  projectCountry: string;
  payloadMode: 'pageModules' | 'strings';
  entries: AdminTranslationEntryPair[];
  createdAt: string;
  updatedAt: string;
}

export type AdminTabId =
  | 'overview'
  | 'leads'
  | 'estimates'
  | 'evaluations'
  | 'parcels'
  | 'translations';

export interface AdminTabDef {
  id: AdminTabId;
  path: string;
  label: string;
  title: string;
  subtitle: string;
}

export const ADMIN_TABS: AdminTabDef[] = [
  {
    id: 'overview',
    path: '/',
    label: 'Overview',
    title: 'Operations Overview',
    subtitle: 'Live platform KPIs, PostGIS telemetry, and Python ML engine health.',
  },
  {
    id: 'leads',
    path: '/leads',
    label: 'Leads & Inquiries',
    title: 'Leads & Inquiries',
    subtitle: 'Review onboarding quizzes, partner contacts, and newsletter subscribers.',
  },
  {
    id: 'estimates',
    path: '/estimates',
    label: 'Pro-Forma Estimates',
    title: 'Pro-Forma Estimates',
    subtitle: 'Inspect client configurator budgets and export formula-safe CSV sheets.',
  },
  {
    id: 'evaluations',
    path: '/evaluations',
    label: 'AI Evaluations',
    title: 'AI & GIS Land Evaluations',
    subtitle: 'Audit Random Forest suitability scores and launch shareable WebGIS reports.',
  },
  {
    id: 'parcels',
    path: '/parcels',
    label: 'Land Parcels GIS',
    title: 'Curated Land Parcels (PostGIS)',
    subtitle: 'Manage rural catalog parcels synchronized with WGS84 Point & Polygon geometry.',
  },
  {
    id: 'translations',
    path: '/translations',
    label: 'Translations',
    title: 'Content Translations (VI / EN)',
    subtitle: 'Manage PostgreSQL translation cache, trigger 2-way Gemini translation, and verify copy.',
  },
];

export const ADMIN_REGION_OPTIONS: Array<{
  code: string;
  label: string;
  center: [number, number];
  zoom: number;
}> = [
  { code: 'VN-BAVI', label: 'Ba Vì (VN-BAVI)', center: [105.382, 21.078], zoom: 12.2 },
  { code: 'VN-SOCSON', label: 'Sóc Sơn (VN-SOCSON)', center: [105.818, 21.292], zoom: 12.2 },
  { code: 'VN-LUONGSON', label: 'Lương Sơn (VN-LUONGSON)', center: [105.518, 20.862], zoom: 12.2 },
  { code: 'VN-DALAT', label: 'Đà Lạt (VN-DALAT)', center: [108.458, 11.918], zoom: 11.8 },
  { code: 'VN-BAOLOC', label: 'Bảo Lộc (VN-BAOLOC)', center: [107.805, 11.552], zoom: 12.0 },
  { code: 'US-CATSKILLS', label: 'Catskills (US-CATSKILLS)', center: [-74.65, 41.92], zoom: 9.2 },
  { code: 'US-HUDSON', label: 'Hudson Valley (US-HUDSON)', center: [-73.92, 41.98], zoom: 9.5 },
];

export const STANDARD_PLAN_SLUGS: Array<{ slug: string; label: string }> = [
  { slug: 'adu', label: 'ADU' },
  { slug: 'small-bar', label: 'Small Bar' },
  { slug: 'medium-bar', label: 'Medium Bar' },
  { slug: 'big-bar', label: 'Big Bar' },
  { slug: 'small-l', label: 'Small L' },
  { slug: 'big-l', label: 'Big L' },
  { slug: 'dogtrot', label: 'Dogtrot' },
  { slug: 'village', label: 'Village' },
];

export const GRADE_BADGES: Record<string, { label: string; className: string }> = {
  A_EXCELLENT: {
    label: 'Grade A',
    className: 'bg-[#E5F2C6] text-[#0C310A] border-[#57772E]/35',
  },
  B_GOOD: {
    label: 'Grade B',
    className: 'bg-[#EEF6DA] text-[#183B16] border-[#57772E]/25',
  },
  C_MODERATE_PREP: {
    label: 'Grade C',
    className: 'bg-[#FEF3C7] text-[#92400E] border-[#D97706]/35',
  },
  D_HIGH_RISK: {
    label: 'Grade D',
    className: 'bg-[#FDE8E4] text-[#9B2C1B] border-[#B4432C]/35',
  },
};

export function resolveAdminTab(pathname: string): AdminTabId | null {
  const clean = pathname.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  if (clean === '/') return 'overview';
  if (clean === '/leads') return 'leads';
  if (clean === '/estimates') return 'estimates';
  if (clean === '/evaluations') return 'evaluations';
  if (clean === '/parcels') return 'parcels';
  if (clean === '/translations') return 'translations';
  return null;
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatUsd(val: unknown): string {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return '—';
  return `$${Math.round(num).toLocaleString('en-US')}`;
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
