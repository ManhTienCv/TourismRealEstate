const ACCESS_TOKEN_KEY = 'tie_access_token';
const REFRESH_TOKEN_KEY = 'tie_refresh_token';
const AUTH_USER_KEY = 'tie_auth_user';
const AUTH_CHANGE_EVENT = 'tie-auth-change';

export interface StoredAuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface StoredAuthUser {
  id?: string;
  email: string;
  fullName: string;
  phone?: string | null;
  role?: string;
  plan?: string;
  loggedInAt?: string;
}

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function hasAuthTokens(): boolean {
  return Boolean(getAccessToken() || getRefreshToken());
}

export function getStoredAuthUser(): StoredAuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AUTH_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAuthUser;
    return parsed && typeof parsed.email === 'string' && parsed.email.trim()
      ? parsed
      : null;
  } catch {
    return null;
  }
}

export function setStoredAuthUser(user: StoredAuthUser): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: StoredAuthUser = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone ?? null,
      role: user.role,
      plan: user.plan || (user.role === 'ADMIN' ? 'Admin' : 'TIE Member'),
      loggedInAt: user.loggedInAt || new Date().toISOString(),
    };
    window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(payload));
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function setAuthTokens(tokens: StoredAuthTokens, user?: StoredAuthUser): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
    window.localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
    if (user) {
      const payload: StoredAuthUser = {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone ?? null,
        role: user.role,
        plan: user.plan || (user.role === 'ADMIN' ? 'Admin' : 'TIE Member'),
        loggedInAt: user.loggedInAt || new Date().toISOString(),
      };
      window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(payload));
    }
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function clearAuthTokens(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
    window.localStorage.removeItem(REFRESH_TOKEN_KEY);
    window.localStorage.removeItem(AUTH_USER_KEY);
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  } catch {
    // Ignore storage errors
  }
}
