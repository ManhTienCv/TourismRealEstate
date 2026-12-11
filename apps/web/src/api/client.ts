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
  setStoredAuthUser,
} from './authToken';
import { normalizeEstimatorAddonKey } from './normalizers';
import type {
  AdminEstimateItem,
  AdminEvaluationItem,
  AdminLeadItem,
  AdminOverviewDto,
  AdminParcelItem,
  AuthMeResponse,
  AuthSessionResponse,
  CreateAdminParcelInput,
  CreateSpacePlanInput,
  DevelopmentDetailItem,
  DevelopmentParcelItem,
  EvaluateLandInput,
  GuideArticleDetail,
  GuideArticleSummary,
  GuideCategoryItem,
  LandEvaluationReportDto,
  LandComparisonResponseDto,
  LandParcelDto,
  LandReportArticleDto,
  LandReportNoteDto,
  MyEstimateItemDto,
  PaginatedResponse,
  PortfolioQueryParams,
  SpacePlanItem,
  SpatialFilterParams,
  UpdateAdminParcelInput,
  UpdateSpacePlanInput,
} from './types';

export * from './authToken';
export * from './normalizers';
export * from './types';

function resolveApiBase(): string {
  const envUrl = (
    import.meta as unknown as { env?: Record<string, string | undefined> }
  )?.env?.VITE_API_URL;
  const raw = (envUrl || '/api').trim().replace(/\/+$/, '');
  if (!raw) return '/api';
  if (raw.endsWith('/api/v1')) return raw.slice(0, -3);
  if (raw.endsWith('/api')) return raw;
  return `${raw}/api`;
}

const API_BASE = resolveApiBase();

export class ApiHttpError extends Error {
  public readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiHttpError';
    this.status = status;
  }
}

async function extractErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const errBody = await res.json();
    if (Array.isArray(errBody?.message)) {
      return errBody.message.join('; ');
    }
    if (typeof errBody?.message === 'string' && errBody.message.trim()) {
      return errBody.message;
    }
  } catch {
    // Non-JSON error body
  }
  return fallback;
}

function isGatewayUnavailable(status: number): boolean {
  return status === 502 || status === 503 || status === 504;
}

async function assertOkOrThrowIfNotGatewayError(
  res: Response,
  fallbackMsg: string
): Promise<boolean> {
  if (res.ok) return true;
  if (isGatewayUnavailable(res.status)) return false;
  throw new ApiHttpError(res.status, await extractErrorMessage(res, fallbackMsg));
}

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
  addons: Record<string, boolean> | string[] | any;
}

let refreshSessionPromise: Promise<AuthSessionResponse | null> | null = null;

async function runSingleFlightRefresh(): Promise<AuthSessionResponse | null> {
  if (refreshSessionPromise) return refreshSessionPromise;
  const currentRefresh = getRefreshToken();
  if (!currentRefresh) return null;

  refreshSessionPromise = (async () => {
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
      setAuthTokens(
        {
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        },
        data.user
      );
      return data;
    } catch {
      return null;
    } finally {
      refreshSessionPromise = null;
    }
  })();

  return refreshSessionPromise;
}

async function tryRefreshAccessToken(): Promise<string | null> {
  const session = await runSingleFlightRefresh();
  return session?.accessToken ?? null;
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

async function downloadCsvWithAuth(
  url: string,
  fallbackFilename: string,
  fallbackErrorMsg: string
): Promise<{ blob: Blob; filename: string }> {
  const res = await fetchWithAuth(url, { method: 'GET' });
  if (!res.ok) {
    throw new ApiHttpError(res.status, await extractErrorMessage(res, fallbackErrorMsg));
  }
  const disposition = res.headers.get('content-disposition') || '';
  const filenameMatch = disposition.match(/filename="?([^"]+)"?/i);
  const filename = filenameMatch?.[1]?.trim() || fallbackFilename;
  const blob = await res.blob();
  return { blob, filename };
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
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Registration failed')
      );
    }
    const session = (await res.json()) as AuthSessionResponse;
    setAuthTokens(
      {
        accessToken: session.accessToken,
        refreshToken: session.refreshToken,
      },
      session.user
    );
    return session;
  },

  async login(dto: { email: string; password: string }): Promise<AuthSessionResponse> {
    const res = await fetch(`${API_BASE}/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Invalid email or password')
      );
    }
    const session = (await res.json()) as AuthSessionResponse;
    setAuthTokens(
      {
        accessToken: session.accessToken,
        refreshToken: session.refreshToken,
      },
      session.user
    );
    return session;
  },

  async refreshSession(): Promise<AuthSessionResponse | null> {
    return runSingleFlightRefresh();
  },

  async getMe(): Promise<AuthMeResponse> {
    const res = await fetchWithAuth(`${API_BASE}/v1/auth/me`);
    if (!res.ok) {
      if (res.status === 401) {
        clearAuthTokens();
      }
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Unauthenticated')
      );
    }
    const data = (await res.json()) as AuthMeResponse;
    if (data?.user) {
      setStoredAuthUser(data.user);
    }
    return data;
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
      if (await assertOkOrThrowIfNotGatewayError(res, 'Failed to load housing solutions')) {
        return await res.json();
      }
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
    }
    return SEED_HOUSING_SOLUTIONS;
  },

  async getHousingSolution(slug: string): Promise<HousingSolution> {
    try {
      const res = await fetch(`${API_BASE}/v1/solutions/${encodeURIComponent(slug)}`);
      if (await assertOkOrThrowIfNotGatewayError(res, 'Housing solution not found')) {
        return await res.json();
      }
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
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
      if (await assertOkOrThrowIfNotGatewayError(res, 'Failed to load standard plans')) {
        return await res.json();
      }
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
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
      if (await assertOkOrThrowIfNotGatewayError(res, 'Standard plan not found')) {
        return await res.json();
      }
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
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
      if (await assertOkOrThrowIfNotGatewayError(res, 'Failed to load portfolio projects')) {
        return await res.json();
      }
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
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
      if (await assertOkOrThrowIfNotGatewayError(res, 'Failed to load portfolio projects')) {
        const data = await res.json();
        return Array.isArray(data) ? data : data.items || [];
      }
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
    }
    return SEED_PORTFOLIO_PROJECTS;
  },

  async getPortfolioProject(slug: string): Promise<PortfolioProject & Record<string, any>> {
    try {
      const res = await fetch(`${API_BASE}/v1/portfolio/${encodeURIComponent(slug)}`);
      if (await assertOkOrThrowIfNotGatewayError(res, 'Portfolio project not found')) {
        return await res.json();
      }
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
    }
    try {
      const staticRes = await fetch(`/data/portfolio/${encodeURIComponent(slug)}.json`);
      if (staticRes.ok) {
        return await staticRes.json();
      }
    } catch {
      // Fall back to SEED_PORTFOLIO_PROJECTS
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
    const normalizedDto = {
      ...dto,
      customConfig: {
        ...dto.customConfig,
        addons: (dto.customConfig.addons || []).map(normalizeEstimatorAddonKey),
      },
    };
    try {
      const res = await fetch(`${API_BASE}/v1/estimator/calculate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(normalizedDto),
      });
      if (await assertOkOrThrowIfNotGatewayError(res, 'Failed to calculate pro-forma estimate')) {
        return await res.json();
      }
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
    }
    const plan =
      SEED_STANDARD_PLANS.find((p) => p.slug === normalizedDto.standardPlanSlug) ||
      SEED_STANDARD_PLANS[0];
    const { calculateProForma } = await import('@tie/shared');
    return calculateProForma(plan, {
      sitePrepLevel:
        normalizedDto.customConfig.terrain === 'mountainous'
          ? 'steep_rocky'
          : normalizedDto.customConfig.terrain === 'sloped'
          ? 'moderate_slope'
          : 'flat_cleared',
      foundationType: 'crawl_space',
      claddingType: 'thermally_modified_pine',
      roofProfile: 'gable_pitched',
      interiorFinish: 'essential_nordic',
      energyPackage: 'high_efficiency_grid',
      additions: {
        outdoorDeckSqft: normalizedDto.customConfig.addons?.includes('wraparoundDeck') ? 400 : 0,
        detachedSauna: normalizedDto.customConfig.addons?.includes('detachedSauna') || false,
        screenedPorch: normalizedDto.customConfig.addons?.includes('screenedPorch') || false,
        carportEV: normalizedDto.customConfig.addons?.includes('evCarport') || false,
      },
    });
  },

  async submitEstimate(payload: SubmitEstimatePayload): Promise<{
    id: string;
    referenceCode: string;
    clientName: string;
    clientEmail: string;
    userId?: string | null;
    costBreakdown: ProFormaCostBreakdown;
    brief?: Record<string, any>;
    message: string;
  }> {
    try {
      const activeAddons = (
        Array.isArray(payload.addons)
          ? payload.addons.filter(
              (item: unknown): item is string =>
                typeof item === 'string' && item.trim().length > 0
            )
          : Object.entries(payload.addons || {})
              .filter(([_, v]) => Boolean(v))
              .map(([k]) => k)
      ).map(normalizeEstimatorAddonKey);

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

      if (await assertOkOrThrowIfNotGatewayError(res, 'Failed to submit project estimate')) {
        return await res.json();
      }
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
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
      if (await assertOkOrThrowIfNotGatewayError(res, 'Field report not found')) {
        return await res.json();
      }
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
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
      if (await assertOkOrThrowIfNotGatewayError(res, 'Failed to load development opportunities')) {
        return await res.json();
      }
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
    }
    let fallbackItems: DevelopmentParcelItem[] = (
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

    if (filters?.category?.trim()) {
      const target = filters.category.trim().toLowerCase();
      fallbackItems = fallbackItems.filter((item) =>
        item.categories.some((c) => {
          const title = (c.title || '').trim().toLowerCase();
          const slug = (c.slug || '').trim().toLowerCase();
          return title === target || slug === target || title.replace(/\s+/g, '-') === target;
        })
      );
    }

    if (filters?.page !== undefined || filters?.limit !== undefined) {
      const page = filters.page ?? 1;
      const limit = filters.limit ?? 14;
      const start = (page - 1) * limit;
      return {
        items: fallbackItems.slice(start, start + limit),
        meta: {
          total: fallbackItems.length,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(fallbackItems.length / limit)),
        },
      };
    }

    return fallbackItems;
  },

  async getDevelopment(slug: string): Promise<DevelopmentDetailItem> {
    try {
      const res = await fetch(`${API_BASE}/v1/developments/${encodeURIComponent(slug)}`);
      if (await assertOkOrThrowIfNotGatewayError(res, 'Development opportunity not found')) {
        return await res.json();
      }
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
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
      if (await assertOkOrThrowIfNotGatewayError(res, 'Failed to load guide categories')) {
        return await res.json();
      }
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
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
      if (await assertOkOrThrowIfNotGatewayError(res, 'Failed to load guide articles')) {
        return await res.json();
      }
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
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
      if (await assertOkOrThrowIfNotGatewayError(res, 'Guide article not found')) {
        return await res.json();
      }
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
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
      if (await assertOkOrThrowIfNotGatewayError(res, 'Failed to load land reports')) {
        return await res.json();
      }
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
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
      if (await assertOkOrThrowIfNotGatewayError(res, 'Failed to load land report notes')) {
        return await res.json();
      }
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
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
      if (await assertOkOrThrowIfNotGatewayError(res, 'Land Report article not found')) {
        return await res.json();
      }
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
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
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to load saved Space Plans')
      );
    }
    return (await res.json()) as SpacePlanItem[];
  },

  async createSpacePlan(dto: CreateSpacePlanInput): Promise<SpacePlanItem> {
    const res = await fetchWithAuth(`${API_BASE}/v1/space-plans`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to save Space Plan')
      );
    }
    return (await res.json()) as SpacePlanItem;
  },

  async getSpacePlan(id: string): Promise<SpacePlanItem> {
    const res = await fetchWithAuth(
      `${API_BASE}/v1/space-plans/${encodeURIComponent(id)}`
    );
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Space Plan not found')
      );
    }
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
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to update Space Plan')
      );
    }
    return (await res.json()) as SpacePlanItem;
  },

  async deleteSpacePlan(id: string): Promise<{ deleted: boolean; id: string }> {
    const res = await fetchWithAuth(
      `${API_BASE}/v1/space-plans/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to delete Space Plan')
      );
    }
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
  }): Promise<{
    id: string;
    referenceCode: string;
    type: string;
    email: string;
    fullName: string;
    userId: string | null;
    createdAt: string;
  }> {
    const res = await fetchWithAuth(`${API_BASE}/v1/leads/quiz`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to submit onboarding quiz')
      );
    }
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
  }): Promise<{
    id: string;
    referenceCode: string;
    type: string;
    email: string;
    fullName: string;
    partnershipType: string | null;
    userId: string | null;
    createdAt: string;
  }> {
    const res = await fetchWithAuth(`${API_BASE}/v1/leads/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to submit contact inquiry')
      );
    }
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
    createdAt?: string;
  }> {
    const res = await fetch(`${API_BASE}/v1/leads/newsletter`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to subscribe to newsletter')
      );
    }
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
      includeCustom?: boolean;
      page?: number;
      limit?: number;
    }
  ): Promise<LandParcelDto[] | PaginatedResponse<LandParcelDto>> {
    const qs = buildQueryString(filters as Record<string, unknown>);
    const res = await fetch(`${API_BASE}/v1/land-evaluations/parcels${qs}`);
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to load GIS land parcels')
      );
    }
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
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to evaluate land parcel')
      );
    }
    return (await res.json()) as LandEvaluationReportDto;
  },

  async getLandEvaluation(
    referenceCode: string
  ): Promise<LandEvaluationReportDto> {
    const res = await fetch(
      `${API_BASE}/v1/land-evaluations/${encodeURIComponent(referenceCode)}`
    );
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Land evaluation report not found')
      );
    }
    return (await res.json()) as LandEvaluationReportDto;
  },

  async getMyLandEvaluations(filters?: {
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<LandEvaluationReportDto>> {
    const qs = buildQueryString(filters as Record<string, unknown>);
    const res = await fetchWithAuth(`${API_BASE}/v1/land-evaluations/mine${qs}`, {
      method: 'GET',
    });
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to load your saved land evaluations')
      );
    }
    return (await res.json()) as PaginatedResponse<LandEvaluationReportDto>;
  },

  async compareLandEvaluations(refs: string[]): Promise<LandComparisonResponseDto> {
    const normalized = refs.map((r) => r.trim().toUpperCase()).filter(Boolean);
    const qs = buildQueryString({ refs: normalized.join(',') });
    const res = await fetch(`${API_BASE}/v1/land-evaluations/compare${qs}`);
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to compare land evaluation reports')
      );
    }
    return (await res.json()) as LandComparisonResponseDto;
  },

  async getMyEstimates(filters?: {
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<MyEstimateItemDto>> {
    const qs = buildQueryString(filters as Record<string, unknown>);
    const res = await fetchWithAuth(`${API_BASE}/v1/estimator/mine${qs}`, {
      method: 'GET',
    });
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to load your saved project estimates')
      );
    }
    return (await res.json()) as PaginatedResponse<MyEstimateItemDto>;
  },

  // =========================================================================
  // 12. Admin Portal (Protected by JwtAuthGuard + RolesGuard [ADMIN])
  // =========================================================================
  async getAdminOverview(): Promise<AdminOverviewDto> {
    const res = await fetchWithAuth(`${API_BASE}/v1/admin/overview`, {
      method: 'GET',
    });
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to load admin overview')
      );
    }
    return (await res.json()) as AdminOverviewDto;
  },

  async getAdminLeads(filters?: {
    type?: 'QUIZ' | 'CONTACT' | 'NEWSLETTER';
    q?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<AdminLeadItem>> {
    const qs = buildQueryString(filters as Record<string, unknown>);
    const res = await fetchWithAuth(`${API_BASE}/v1/admin/leads${qs}`, {
      method: 'GET',
    });
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to load leads')
      );
    }
    return (await res.json()) as PaginatedResponse<AdminLeadItem>;
  },

  async downloadAdminLeadsCsv(filters?: {
    type?: 'QUIZ' | 'CONTACT' | 'NEWSLETTER';
    q?: string;
  }): Promise<{ blob: Blob; filename: string }> {
    const qs = buildQueryString(filters as Record<string, unknown>);
    return downloadCsvWithAuth(
      `${API_BASE}/v1/admin/leads/export${qs}`,
      'tie-leads.csv',
      'Failed to export leads CSV'
    );
  },

  async getAdminEstimates(filters?: {
    q?: string;
    standardPlanSlug?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<AdminEstimateItem>> {
    const qs = buildQueryString(filters as Record<string, unknown>);
    const res = await fetchWithAuth(`${API_BASE}/v1/admin/estimates${qs}`, {
      method: 'GET',
    });
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to load project estimates')
      );
    }
    return (await res.json()) as PaginatedResponse<AdminEstimateItem>;
  },

  async downloadAdminEstimatesCsv(filters?: {
    q?: string;
    standardPlanSlug?: string;
  }): Promise<{ blob: Blob; filename: string }> {
    const qs = buildQueryString(filters as Record<string, unknown>);
    return downloadCsvWithAuth(
      `${API_BASE}/v1/admin/estimates/export${qs}`,
      'tie-estimates.csv',
      'Failed to export estimates CSV'
    );
  },

  async getAdminEvaluations(filters?: {
    regionCode?: string;
    engineMode?: 'ml-random-forest' | 'deterministic-fallback';
    grade?: string;
    q?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<AdminEvaluationItem>> {
    const qs = buildQueryString(filters as Record<string, unknown>);
    const res = await fetchWithAuth(`${API_BASE}/v1/admin/evaluations${qs}`, {
      method: 'GET',
    });
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to load land evaluations')
      );
    }
    return (await res.json()) as PaginatedResponse<AdminEvaluationItem>;
  },

  async getAdminParcels(filters?: {
    regionCode?: string;
    q?: string;
    includeCustom?: boolean;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<AdminParcelItem>> {
    const qs = buildQueryString(filters as Record<string, unknown>);
    const res = await fetchWithAuth(`${API_BASE}/v1/admin/parcels${qs}`, {
      method: 'GET',
    });
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to load GIS land parcels')
      );
    }
    return (await res.json()) as PaginatedResponse<AdminParcelItem>;
  },

  async createAdminParcel(dto: CreateAdminParcelInput): Promise<AdminParcelItem> {
    const res = await fetchWithAuth(`${API_BASE}/v1/admin/parcels`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to create land parcel')
      );
    }
    return (await res.json()) as AdminParcelItem;
  },

  async updateAdminParcel(
    id: string,
    dto: UpdateAdminParcelInput
  ): Promise<AdminParcelItem> {
    const res = await fetchWithAuth(
      `${API_BASE}/v1/admin/parcels/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto),
      }
    );
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to update land parcel')
      );
    }
    return (await res.json()) as AdminParcelItem;
  },

  async deleteAdminParcel(id: string): Promise<{ deleted: boolean; id: string }> {
    const res = await fetchWithAuth(
      `${API_BASE}/v1/admin/parcels/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to delete land parcel')
      );
    }
    return (await res.json()) as { deleted: boolean; id: string };
  },
};
