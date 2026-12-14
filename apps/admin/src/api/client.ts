import {
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
  setAuthTokens,
} from './authToken';
import type {
  AdminEstimateItem,
  AdminEvaluationItem,
  AdminLeadItem,
  AdminOverviewDto,
  AdminParcelItem,
  AdminTranslationCandidate,
  AdminTranslationDetail,
  AdminTranslationsListResponse,
  AuthMeResponse,
  AuthSessionResponse,
  CreateAdminParcelInput,
  LeadStatus,
  PaginatedResponse,
  UpdateAdminLeadInput,
  UpdateAdminParcelInput,
} from './types';

function resolveApiBase(): string {
  const envUrl = import.meta.env.VITE_API_URL;
  const raw = (typeof envUrl === 'string' ? envUrl : '/api').trim().replace(/\/+$/, '');
  if (!raw) return '/api';
  if (raw.endsWith('/api/v1')) return raw.slice(0, -3);
  if (raw.endsWith('/api')) return raw;
  return `${raw}/api`;
}

export function getWebAppUrl(): string {
  const envUrl = import.meta.env.VITE_WEB_URL;
  return (typeof envUrl === 'string' && envUrl.trim() ? envUrl : 'http://localhost:3000')
    .trim()
    .replace(/\/+$/, '');
}

const API_BASE = resolveApiBase();
const AUTH_TIMEOUT_MS = 45000;

async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit = {},
  timeoutMs = AUTH_TIMEOUT_MS
): Promise<Response> {
  if (typeof AbortController === 'undefined') {
    return fetch(input, init);
  }
  const controller = new AbortController();
  const timerId = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    globalThis.clearTimeout(timerId);
  }
}

export class ApiHttpError extends Error {
  public readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiHttpError';
    this.status = status;
  }
}

async function extractErrorMessage(res: Response, fallback: string): Promise<string> {
  if (res.status === 502 || res.status === 503 || res.status === 504) {
    return 'The TIE API server is starting up (cold start). Please wait a few seconds and try again.';
  }
  try {
    const errBody = await res.json();
    if (Array.isArray(errBody?.message)) {
      return errBody.message.join('; ');
    }
    if (typeof errBody?.message === 'string' && errBody.message.trim()) {
      return errBody.message;
    }
  } catch {
    // Non-JSON body
  }
  return fallback;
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
        { accessToken: data.accessToken, refreshToken: data.refreshToken },
        {
          id: data.user.id,
          email: data.user.email,
          fullName: data.user.fullName,
          role: data.user.role,
        }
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

  const firstRes = await fetch(inputPath, { ...init, headers });

  if (
    firstRes.status === 401 &&
    allowAutoRefresh &&
    !inputPath.includes('/v1/auth/login') &&
    !inputPath.includes('/v1/auth/refresh')
  ) {
    const refreshed = await runSingleFlightRefresh();
    if (refreshed?.accessToken) {
      const retryHeaders = new Headers(init.headers || {});
      retryHeaders.set('Authorization', `Bearer ${refreshed.accessToken}`);
      return fetch(inputPath, { ...init, headers: retryHeaders });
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

export const adminApi = {
  async login(dto: { email: string; password: string }): Promise<AuthSessionResponse> {
    const res = await fetchWithTimeout(`${API_BASE}/v1/auth/login`, {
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
      { accessToken: session.accessToken, refreshToken: session.refreshToken },
      {
        id: session.user.id,
        email: session.user.email,
        fullName: session.user.fullName,
        role: session.user.role,
      }
    );
    return session;
  },

  async getMe(): Promise<AuthMeResponse> {
    const res = await fetchWithAuth(`${API_BASE}/v1/auth/me`, { method: 'GET' });
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Session expired')
      );
    }
    return (await res.json()) as AuthMeResponse;
  },

  async logout(): Promise<void> {
    try {
      if (getAccessToken()) {
        await fetchWithAuth(`${API_BASE}/v1/auth/logout`, { method: 'POST' }, false);
      }
    } catch {
      // Ignore network errors during logout
    } finally {
      clearAuthTokens();
    }
  },

  async getOverview(): Promise<AdminOverviewDto> {
    const res = await fetchWithAuth(`${API_BASE}/v1/admin/overview`, { method: 'GET' });
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to load admin overview')
      );
    }
    return (await res.json()) as AdminOverviewDto;
  },

  async getLeads(filters?: {
    type?: 'QUIZ' | 'CONTACT' | 'NEWSLETTER';
    status?: LeadStatus;
    q?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<AdminLeadItem>> {
    const qs = buildQueryString(filters as Record<string, unknown>);
    const res = await fetchWithAuth(`${API_BASE}/v1/admin/leads${qs}`, { method: 'GET' });
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to load leads')
      );
    }
    return (await res.json()) as PaginatedResponse<AdminLeadItem>;
  },

  async updateLead(id: string, dto: UpdateAdminLeadInput): Promise<AdminLeadItem> {
    const res = await fetchWithAuth(`${API_BASE}/v1/admin/leads/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to update lead CRM status')
      );
    }
    return (await res.json()) as AdminLeadItem;
  },

  async downloadLeadsCsv(filters?: {
    type?: 'QUIZ' | 'CONTACT' | 'NEWSLETTER';
    status?: LeadStatus;
    q?: string;
  }): Promise<{ blob: Blob; filename: string }> {
    const qs = buildQueryString(filters as Record<string, unknown>);
    return downloadCsvWithAuth(
      `${API_BASE}/v1/admin/leads/export${qs}`,
      'tie-leads.csv',
      'Failed to export leads CSV'
    );
  },

  async getEstimates(filters?: {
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

  async downloadEstimatesCsv(filters?: {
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

  async getEvaluations(filters?: {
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

  async getParcels(filters?: {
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

  async createParcel(dto: CreateAdminParcelInput): Promise<AdminParcelItem> {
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

  async updateParcel(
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

  async deleteParcel(id: string): Promise<{ deleted: boolean; id: string }> {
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

  async getTranslations(filters?: {
    entityType?: string;
    locale?: 'vi' | 'en';
    provider?: 'manual' | 'gemini' | 'none';
    isVerified?: 'true' | 'false';
    q?: string;
    page?: number;
    limit?: number;
  }): Promise<AdminTranslationsListResponse> {
    const qs = buildQueryString(filters as Record<string, unknown>);
    const res = await fetchWithAuth(`${API_BASE}/v1/admin/translations${qs}`, {
      method: 'GET',
    });
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to load content translations')
      );
    }
    return (await res.json()) as AdminTranslationsListResponse;
  },

  async getTranslationCandidates(): Promise<{ items: AdminTranslationCandidate[] }> {
    const res = await fetchWithAuth(`${API_BASE}/v1/admin/translations/candidates`, {
      method: 'GET',
    });
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to load translation candidates')
      );
    }
    return (await res.json()) as { items: AdminTranslationCandidate[] };
  },

  async getTranslationDetail(id: string): Promise<AdminTranslationDetail> {
    const res = await fetchWithAuth(
      `${API_BASE}/v1/admin/translations/${encodeURIComponent(id)}`,
      { method: 'GET' }
    );
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to load translation detail')
      );
    }
    return (await res.json()) as AdminTranslationDetail;
  },

  async triggerTranslation(dto: {
    entitySlug: string;
    targetLocale: 'vi' | 'en';
    force?: boolean;
  }): Promise<{
    id: string;
    entitySlug: string;
    locale: 'vi' | 'en';
    provider: string;
    modelName: string | null;
    isVerified: boolean;
    stringCount: number;
  }> {
    const res = await fetchWithAuth(`${API_BASE}/v1/admin/translations/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to run auto translation')
      );
    }
    return await res.json();
  },

  async updateTranslation(
    id: string,
    dto: {
      title?: string;
      readableLocation?: string;
      strings?: Record<string, string>;
      isVerified?: boolean;
    }
  ): Promise<AdminTranslationDetail> {
    const res = await fetchWithAuth(
      `${API_BASE}/v1/admin/translations/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto),
      }
    );
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to save translation changes')
      );
    }
    return (await res.json()) as AdminTranslationDetail;
  },

  async deleteTranslation(
    id: string
  ): Promise<{ deleted: boolean; id: string; entitySlug: string; locale: string }> {
    const res = await fetchWithAuth(
      `${API_BASE}/v1/admin/translations/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
    if (!res.ok) {
      throw new ApiHttpError(
        res.status,
        await extractErrorMessage(res, 'Failed to delete translation record')
      );
    }
    return await res.json();
  },
};
