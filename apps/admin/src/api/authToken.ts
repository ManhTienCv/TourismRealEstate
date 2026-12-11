const ACCESS_TOKEN_KEY = 'tie_admin_access_token';
const REFRESH_TOKEN_KEY = 'tie_admin_refresh_token';
const AUTH_USER_KEY = 'tie_admin_user';

export interface StoredAdminTokens {
  accessToken: string;
  refreshToken: string;
}

export interface StoredAdminUser {
  id: string;
  email: string;
  fullName: string;
  role: 'CLIENT' | 'ADMIN';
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

export function setAuthTokens(
  tokens: StoredAdminTokens,
  user?: StoredAdminUser
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
    window.localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
    if (user) {
      window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
    }
  } catch {
    // Ignore private mode / storage quota errors
  }
}

export function clearAuthTokens(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
    window.localStorage.removeItem(REFRESH_TOKEN_KEY);
    window.localStorage.removeItem(AUTH_USER_KEY);
  } catch {
    // Ignore storage errors
  }
}
