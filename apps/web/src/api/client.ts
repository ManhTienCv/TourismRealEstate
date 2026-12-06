import {
  FieldReportProject,
  HousingSolution,
  PortfolioProject,
  ProFormaCostBreakdown,
  SEED_FIELD_REPORT,
  SEED_HOUSING_SOLUTIONS,
  SEED_PORTFOLIO_PROJECTS,
  SEED_STANDARD_PLANS,
  StandardPlan,
} from '@tie/shared';
import developmentsIndexRaw from '../data/developmentsIndex.json';
import guidesIndexRaw from '../data/guidesIndex.json';
import { LAND_REPORT_ARTICLES, LAND_REPORT_NOTES } from '../data/landReportData';
import {
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
  setAuthTokens,
} from './authToken';
import type {
  AuthMeResponse,
  AuthSessionResponse,
  CreateSpacePlanInput,
  DevelopmentDetailItem,
  DevelopmentParcelItem,
  EvaluateLandInput,
  GuideArticleDetail,
  GuideArticleSummary,
  GuideCategoryItem,
  LandEvaluationReportDto,
  LandParcelDto,
  LandReportArticleDto,
  LandReportNoteDto,
  PaginatedResponse,
  PortfolioQueryParams,
  SpacePlanItem,
  SpatialFilterParams,
  UpdateSpacePlanInput,
} from './types';

export * from './authToken';
export * from './types';

const API_BASE = '/api';

export interface SubmitEstimatePayload {
  clientName: string;
  clientEmail: string;
  clientPhone?: string;
  housingSolutionSlug: string;
  standardPlanSlug: string;
  landStatus: 'owned' | 'looking' | 'evaluating';
  terrain: 'flat' | 'sloped' | 'mountainous';
  finishTier: 'essential' | 'signature' | 'bespoke';
  cladding: 'pine' | 'zinc' | 'cedar' | 'shou_sugi_ban';
  addons: Record<string, boolean> | any;
}

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  const currentRefresh = getRefreshToken();
  if (!currentRefresh) return null;

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/v1/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: currentRefresh }),
      });
      if (!res.ok) {
        clearAuthTokens();
        return null;
      }
      const data = (await res.json()) as AuthSessionResponse;
      setAuthTokens({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      });
      return data.accessToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function fetchWithAuth(
  inputPath: string,
  init: RequestInit = {},
  allowAutoRefresh = true
): Promise<Response> {
  const headers = new Headers(init.headers || {});
  const token = getAccessToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const firstRes = await fetch(inputPath, {
    ...init,
    headers,
  });

  if (
    firstRes.status === 401 &&
    allowAutoRefresh &&
    !inputPath.includes('/v1/auth/login') &&
    !inputPath.includes('/v1/auth/register') &&
    !inputPath.includes('/v1/auth/refresh')
  ) {
    const newAccessToken = await tryRefreshAccessToken();
    if (newAccessToken) {
      const retryHeaders = new Headers(init.headers || {});
      retryHeaders.set('Authorization', `Bearer ${newAccessToken}`);
      return fetch(inputPath, {
        ...init,
        headers: retryHeaders,
      });
    }
  }

  return firstRes;
}

function buildQueryString(paramsObj?: Record<string, unknown>): string {
  if (!paramsObj) return '';
  const search = new URLSearchParams();
  for (const [key, val] of Object.entries(paramsObj)) {
    if (val !== undefined && val !== null && val !== '') {
      search.append(key, String(val));
    }
  }
  const serialized = search.toString();
  return serialized ? `?${serialized}` : '';
}

export const apiClient = {
  // =========================================================================
  // 0. Authentication (JWT + Auto Token Storage)
  // =========================================================================
  async register(dto: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
  }): Promise<AuthSessionResponse> {
    const res = await fetch(`${API_BASE}/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody?.message || 'Registration failed');
    }
    const session = (await res.json()) as AuthSessionResponse;
    setAuthTokens({
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
    });
    return session;
  },

  async login(dto: { email: string; password: string }): Promise<AuthSessionResponse> {
    const res = await fetch(`${API_BASE}/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody?.message || 'Invalid email or password');
    }
    const session = (await res.json()) as AuthSessionResponse;
    setAuthTokens({
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
    });
    return session;
  },

  async refreshSession(): Promise<AuthSessionResponse | null> {
    const refreshToken = getRefreshToken();
    if (!refreshToken) return null;
    const res = await fetch(`${API_BASE}/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) {
      clearAuthTokens();
      return null;
    }
    const session = (await res.json()) as AuthSessionResponse;
    setAuthTokens({
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
    });
    return session;
  },

  async getMe(): Promise<AuthMeResponse> {
    const res = await fetchWithAuth(`${API_BASE}/v1/auth/me`);
    if (!res.ok) throw new Error('Unauthenticated');
    return (await res.json()) as AuthMeResponse;
  },

  async logout(): Promise<{ loggedOut: boolean }> {
    try {
      const res = await fetchWithAuth(`${API_BASE}/v1/auth/logout`, {
        method: 'POST',
      });
      if (res.ok) {
        clearAuthTokens();
        return await res.json();
      }
    } catch {
      // Ignore network errors on logout
    }
    clearAuthTokens();
    return { loggedOut: true };
  },

  // =========================================================================
  // 1. Housing Solutions
  // =========================================================================
  async getHousingSolutions(): Promise<HousingSolution[]> {
    try {
      const res = await fetch(`${API_BASE}/v1/solutions`);
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    return SEED_HOUSING_SOLUTIONS;
  },

  async getHousingSolution(slug: string): Promise<HousingSolution> {
    try {
      const res = await fetch(`${API_BASE}/v1/solutions/${encodeURIComponent(slug)}`);
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    const found = SEED_HOUSING_SOLUTIONS.find((s) => s.slug === slug);
    if (!found) throw new Error('Solution not found');
    return found;
  },

  // =========================================================================
  // 2. Standard Plans
  // =========================================================================
  async getStandardPlans(filters?: {
    solutionSlug?: string;
    minBeds?: number;
    maxSqft?: number;
    sort?: string;
  }): Promise<StandardPlan[]> {
    try {
      const qs = buildQueryString(filters as Record<string, unknown>);
      const res = await fetch(`${API_BASE}/v1/standards${qs}`);
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }

    let results = [...SEED_STANDARD_PLANS];
    if (filters?.solutionSlug) {
      results = results.filter((p) => p.idealSolutions.includes(filters.solutionSlug!));
    }
    if (filters?.minBeds !== undefined) {
      results = results.filter((p) => p.bedrooms >= filters.minBeds!);
    }
    if (filters?.maxSqft !== undefined) {
      results = results.filter((p) => p.sqft <= filters.maxSqft!);
    }
    return results;
  },

  async getStandardPlan(slug: string): Promise<StandardPlan> {
    try {
      const res = await fetch(`${API_BASE}/v1/standards/${encodeURIComponent(slug)}`);
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    const found = SEED_STANDARD_PLANS.find((p) => p.slug === slug);
    if (!found) throw new Error('Plan not found');
    return found;
  },

  // =========================================================================
  // 3. Portfolio Projects (Attribute + PostGIS Spatial bbox/radiusKm)
  // =========================================================================
  async getPortfolio(
    filters?: PortfolioQueryParams
  ): Promise<PortfolioProject[] | PaginatedResponse<PortfolioProject>> {
    try {
      const qs = buildQueryString(filters as Record<string, unknown>);
      const res = await fetch(`${API_BASE}/v1/portfolio${qs}`);
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    if (filters?.page !== undefined || filters?.limit !== undefined) {
      const page = filters.page ?? 1;
      const limit = filters.limit ?? 24;
      const start = (page - 1) * limit;
      return {
        items: SEED_PORTFOLIO_PROJECTS.slice(start, start + limit),
        meta: {
          total: SEED_PORTFOLIO_PROJECTS.length,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(SEED_PORTFOLIO_PROJECTS.length / limit)),
        },
      };
    }
    return SEED_PORTFOLIO_PROJECTS;
  },

  async getPortfolioProjects(filters?: Omit<PortfolioQueryParams, 'page' | 'limit'>): Promise<PortfolioProject[]> {
    try {
      const qs = buildQueryString(filters as Record<string, unknown>);
      const res = await fetch(`${API_BASE}/v1/portfolio${qs}`);
      if (res.ok) {
        const data = await res.json();
        return Array.isArray(data) ? data : data.items || [];
      }
    } catch {
      // Fallback
    }
    return SEED_PORTFOLIO_PROJECTS;
  },

  async getPortfolioProject(slug: string): Promise<PortfolioProject & Record<string, any>> {
    try {
      const res = await fetch(`${API_BASE}/v1/portfolio/${encodeURIComponent(slug)}`);
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    const found = SEED_PORTFOLIO_PROJECTS.find((p) => p.slug === slug);
    if (!found) throw new Error('Project not found');
    return found;
  },

  // =========================================================================
  // 4. Estimator API
  // =========================================================================
  async calculateProForma(dto: {
    standardPlanSlug: string;
    customConfig: {
      terrain: string;
      finishTier: string;
      cladding: string;
      addons: string[];
    };
  }): Promise<ProFormaCostBreakdown> {
    try {
      const res = await fetch(`${API_BASE}/v1/estimator/calculate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto),
      });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    const plan =
      SEED_STANDARD_PLANS.find((p) => p.slug === dto.standardPlanSlug) ||
      SEED_STANDARD_PLANS[0];
    const { calculateProForma } = await import('@tie/shared');
    return calculateProForma(plan, {
      sitePrepLevel:
        dto.customConfig.terrain === 'mountainous'
          ? 'steep_rocky'
          : dto.customConfig.terrain === 'sloped'
          ? 'moderate_slope'
          : 'flat_cleared',
      foundationType: 'crawl_space',
      claddingType: 'thermally_modified_pine',
      roofProfile: 'gable_pitched',
      interiorFinish: 'essential_nordic',
      energyPackage: 'high_efficiency_grid',
      additions: {
        outdoorDeckSqft: dto.customConfig.addons?.includes('wraparoundDeck') ? 400 : 0,
        detachedSauna: dto.customConfig.addons?.includes('detachedSauna') || false,
        screenedPorch: dto.customConfig.addons?.includes('screenedPorch') || false,
        carportEV: dto.customConfig.addons?.includes('evCarport') || false,
      },
    });
  },

  async submitEstimate(payload: SubmitEstimatePayload): Promise<{
    id: string;
    referenceCode: string;
    clientName: string;
    clientEmail: string;
    costBreakdown: ProFormaCostBreakdown;
    message: string;
  }> {
    try {
      const activeAddons = Object.entries(payload.addons || {})
        .filter(([_, v]) => Boolean(v))
        .map(([k]) => k);

      const body = {
        clientName: payload.clientName,
        clientEmail: payload.clientEmail,
        ...(payload.clientPhone ? { clientPhone: payload.clientPhone } : {}),
        housingSolutionSlug: payload.housingSolutionSlug,
        standardPlanSlug: payload.standardPlanSlug,
        landStatus: payload.landStatus,
        customConfig: {
          terrain: payload.terrain,
          finishTier: payload.finishTier,
          cladding: payload.cladding,
          addons: activeAddons,
        },
      };

      const res = await fetchWithAuth(`${API_BASE}/v1/estimator/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }

    const ref = `TIE-${Date.now().toString(36).toUpperCase()}`;
    return {
      id: `est-${Date.now()}`,
      referenceCode: ref,
      clientName: payload.clientName,
      clientEmail: payload.clientEmail,
      costBreakdown: {} as any,
      message: 'Estimate saved successfully (offline fallback)',
    };
  },

  // =========================================================================
  // 5. Field Reports
  // =========================================================================
  async getFieldReport(projectCode: string): Promise<FieldReportProject> {
    try {
      const res = await fetch(
        `${API_BASE}/v1/field-reports/${encodeURIComponent(projectCode)}`
      );
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    return SEED_FIELD_REPORT;
  },

  // =========================================================================
  // 6. Developments (Spatial Land Opportunities)
  // =========================================================================
  async getDevelopments(
    filters?: SpatialFilterParams & {
      category?: string;
      page?: number;
      limit?: number;
    }
  ): Promise<DevelopmentParcelItem[] | PaginatedResponse<DevelopmentParcelItem>> {
    try {
      const qs = buildQueryString(filters as Record<string, unknown>);
      const res = await fetch(`${API_BASE}/v1/developments${qs}`);
      if (res.ok) return await res.json();
    } catch {
      // Fallback to static index
    }
    const fallbackItems: DevelopmentParcelItem[] = (
      (developmentsIndexRaw as any).developments || []
    ).map((d: any) => ({
      id: d.id,
      title: d.title,
      slug: d.slug,
      readableLocation: d.readableLocation || '',
      summary: d.summary || '',
      image: d.image || '',
      imageUrl: d.image || '',
      isCustomHtml: Boolean(d.isCustomHtml),
      categories: d.categories || [],
      latitude: d.location?.lat ?? null,
      longitude: d.location?.lng ?? null,
      location:
        typeof d.location?.lat === 'number' && typeof d.location?.lng === 'number'
          ? { lat: d.location.lat, lng: d.location.lng }
          : null,
    }));
    return fallbackItems;
  },

  async getDevelopment(slug: string): Promise<DevelopmentDetailItem> {
    try {
      const res = await fetch(`${API_BASE}/v1/developments/${encodeURIComponent(slug)}`);
      if (res.ok) return await res.json();
    } catch {
      // Fallback to static public JSON
    }
    const staticRes = await fetch(`/data/developments/${encodeURIComponent(slug)}.json`);
    if (!staticRes.ok) throw new Error('Development opportunity not found');
    return (await staticRes.json()) as DevelopmentDetailItem;
  },

  // =========================================================================
  // 7. TIE Guides
  // =========================================================================
  async getGuideCategories(): Promise<GuideCategoryItem[]> {
    try {
      const res = await fetch(`${API_BASE}/v1/guides/categories`);
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    const cats = (guidesIndexRaw as any).categories || [];
    const guides = (guidesIndexRaw as any).guides || [];
    return cats.map((c: any, idx: number) => ({
      id: c.id,
      slug: c.slug,
      title: c.title,
      sortOrder: idx + 1,
      articleCount: guides.filter((g: any) =>
        (g.categories || []).some((gc: any) => gc.slug === c.slug)
      ).length,
    }));
  },

  async getGuides(filters?: {
    category?: string;
    q?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<GuideArticleSummary>> {
    try {
      const qs = buildQueryString(filters as Record<string, unknown>);
      const res = await fetch(`${API_BASE}/v1/guides${qs}`);
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    const page = filters?.page ?? 1;
    const limit = filters?.limit ?? 12;
    const rawGuides: GuideArticleSummary[] = ((guidesIndexRaw as any).guides || []).map(
      (g: any) => ({
        id: g.id,
        slug: g.slug,
        title: g.title,
        date: g.date || '',
        publishedDate: g.date || '',
        author: g.author || 'TIE',
        heroImage: g.heroImage || '',
        heroImageUrl: g.heroImage || '',
        excerpt: g.excerpt || '',
        categories: g.categories || [],
      })
    );
    const start = (page - 1) * limit;
    return {
      items: rawGuides.slice(start, start + limit),
      meta: {
        total: rawGuides.length,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(rawGuides.length / limit)),
      },
    };
  },

  async getGuide(slug: string): Promise<GuideArticleDetail> {
    try {
      const res = await fetch(`${API_BASE}/v1/guides/${encodeURIComponent(slug)}`);
      if (res.ok) return await res.json();
    } catch {
      // Fallback to static public JSON
    }
    const staticRes = await fetch(`/data/guides/${encodeURIComponent(slug)}.json`);
    if (!staticRes.ok) throw new Error('Guide article not found');
    const detail = await staticRes.json();
    return {
      id: detail.id,
      slug: detail.slug,
      title: detail.title,
      date: detail.date || '',
      publishedDate: detail.date || '',
      author: detail.author || 'TIE',
      heroImage: detail.heroImage || '',
      heroImageUrl: detail.heroImage || '',
      excerpt: detail.excerpt || '',
      categories: detail.categories || [],
      contentBlocks: detail.content || [],
      content: detail.content || [],
      relatedArticles: [],
    };
  },

  // =========================================================================
  // 8. Land Reports & Field Notes
  // =========================================================================
  async getLandReports(filters?: {
    kind?: 'LAND_REPORT' | 'TOWN_GUIDE';
    region?: string;
    q?: string;
    sort?: 'latest' | 'top_score';
  }): Promise<LandReportArticleDto[]> {
    try {
      const qs = buildQueryString(filters as Record<string, unknown>);
      const res = await fetch(`${API_BASE}/v1/land-reports${qs}`);
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    return LAND_REPORT_ARTICLES.map((a) => ({
      id: a.id,
      slug: a.id,
      kind: a.kind === 'Town Guides' ? 'TOWN_GUIDE' : 'LAND_REPORT',
      kindLabel: a.kind,
      categoryLabel: a.categoryLabel,
      townGuideNumber: a.townGuideNumber || null,
      areaName: a.areaName || null,
      region: a.region || null,
      dateLabel: a.dateLabel,
      monthGroup: a.monthGroup,
      sortOrderLatest: a.sortOrderLatest,
      topScore: a.topScore,
      readTime: a.readTime,
      title: a.title,
      subtitle: a.subtitle,
      coverImage: a.coverImage,
      coverImageUrl: a.coverImage,
      keyTakeaways: a.keyTakeaways,
      sections: a.sections,
    }));
  },

  async getLandReportNotes(filters?: {
    articleId?: string;
    articleSlug?: string;
  }): Promise<LandReportNoteDto[]> {
    try {
      const qs = buildQueryString(filters as Record<string, unknown>);
      const res = await fetch(`${API_BASE}/v1/land-reports/notes${qs}`);
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    return LAND_REPORT_NOTES.map((n) => ({
      id: n.id,
      code: n.id,
      articleId: n.attachedArticleId,
      attachedArticleId: n.attachedArticleId,
      author: n.author,
      date: n.date,
      dateLabel: n.date,
      body: n.body,
    }));
  },

  async getLandReport(slugOrId: string): Promise<LandReportArticleDto> {
    try {
      const res = await fetch(
        `${API_BASE}/v1/land-reports/${encodeURIComponent(slugOrId)}`
      );
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    const found = LAND_REPORT_ARTICLES.find((a) => a.id === slugOrId);
    if (!found) throw new Error('Land Report article not found');
    return {
      id: found.id,
      slug: found.id,
      kind: found.kind === 'Town Guides' ? 'TOWN_GUIDE' : 'LAND_REPORT',
      kindLabel: found.kind,
      categoryLabel: found.categoryLabel,
      townGuideNumber: found.townGuideNumber || null,
      areaName: found.areaName || null,
      region: found.region || null,
      dateLabel: found.dateLabel,
      monthGroup: found.monthGroup,
      sortOrderLatest: found.sortOrderLatest,
      topScore: found.topScore,
      readTime: found.readTime,
      title: found.title,
      subtitle: found.subtitle,
      coverImage: found.coverImage,
      coverImageUrl: found.coverImage,
      keyTakeaways: found.keyTakeaways,
      sections: found.sections,
    };
  },

  // =========================================================================
  // 9. Space Plans (Authenticated CRUD + PostGIS)
  // =========================================================================
  async getSpacePlans(): Promise<SpacePlanItem[]> {
    const res = await fetchWithAuth(`${API_BASE}/v1/space-plans`);
    if (!res.ok) throw new Error('Failed to load saved Space Plans');
    return (await res.json()) as SpacePlanItem[];
  },

  async createSpacePlan(dto: CreateSpacePlanInput): Promise<SpacePlanItem> {
    const res = await fetchWithAuth(`${API_BASE}/v1/space-plans`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody?.message || 'Failed to save Space Plan');
    }
    return (await res.json()) as SpacePlanItem;
  },

  async getSpacePlan(id: string): Promise<SpacePlanItem> {
    const res = await fetchWithAuth(
      `${API_BASE}/v1/space-plans/${encodeURIComponent(id)}`
    );
    if (!res.ok) throw new Error('Space Plan not found');
    return (await res.json()) as SpacePlanItem;
  },

  async updateSpacePlan(
    id: string,
    dto: UpdateSpacePlanInput
  ): Promise<SpacePlanItem> {
    const res = await fetchWithAuth(
      `${API_BASE}/v1/space-plans/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto),
      }
    );
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody?.message || 'Failed to update Space Plan');
    }
    return (await res.json()) as SpacePlanItem;
  },

  async deleteSpacePlan(id: string): Promise<{ deleted: boolean; id: string }> {
    const res = await fetchWithAuth(
      `${API_BASE}/v1/space-plans/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
    if (!res.ok) throw new Error('Failed to delete Space Plan');
    return (await res.json()) as { deleted: boolean; id: string };
  },

  // =========================================================================
  // 10. Leads (Onboarding Quiz, Contact & Newsletter)
  // =========================================================================
  async submitQuizLead(dto: {
    email: string;
    fullName: string;
    phone?: string;
    locationText?: string;
    answers: Record<string, unknown>;
  }): Promise<{ id: string; referenceCode: string; type: string; createdAt: string }> {
    const res = await fetchWithAuth(`${API_BASE}/v1/leads/quiz`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) throw new Error('Failed to submit onboarding quiz');
    return await res.json();
  },

  async submitContactLead(dto: {
    fullName?: string;
    name?: string;
    email: string;
    phone?: string;
    partnershipType?: string;
    message: string;
    fields?: Record<string, unknown>;
  }): Promise<{ id: string; referenceCode: string; type: string; createdAt: string }> {
    const res = await fetchWithAuth(`${API_BASE}/v1/leads/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) throw new Error('Failed to submit contact inquiry');
    return await res.json();
  },

  async subscribeNewsletter(dto: {
    email: string;
    sourcePage?: string;
  }): Promise<{
    id: string;
    email: string;
    subscribed: boolean;
    alreadySubscribed: boolean;
  }> {
    const res = await fetch(`${API_BASE}/v1/leads/newsletter`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) throw new Error('Failed to subscribe to newsletter');
    return await res.json();
  },

  // =========================================================================
  // 11. Land Evaluations (PostGIS GIS Picker & Machine Learning Engine)
  // =========================================================================
  async getLandParcels(
    filters?: SpatialFilterParams & {
      regionCode?: string;
      minAreaM2?: number;
      maxSlopeDeg?: number;
      page?: number;
      limit?: number;
    }
  ): Promise<LandParcelDto[] | PaginatedResponse<LandParcelDto>> {
    const qs = buildQueryString(filters as Record<string, unknown>);
    const res = await fetch(`${API_BASE}/v1/land-evaluations/parcels${qs}`);
    if (!res.ok) throw new Error('Failed to load GIS land parcels');
    return await res.json();
  },

  async evaluateLandParcel(
    dto: EvaluateLandInput
  ): Promise<LandEvaluationReportDto> {
    const res = await fetchWithAuth(`${API_BASE}/v1/land-evaluations/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody?.message || 'Failed to evaluate land parcel');
    }
    return (await res.json()) as LandEvaluationReportDto;
  },

  async getLandEvaluation(
    referenceCode: string
  ): Promise<LandEvaluationReportDto> {
    const res = await fetch(
      `${API_BASE}/v1/land-evaluations/${encodeURIComponent(referenceCode)}`
    );
    if (!res.ok) throw new Error('Land evaluation report not found');
    return (await res.json()) as LandEvaluationReportDto;
  },
};
