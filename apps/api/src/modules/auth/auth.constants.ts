import { Logger } from '@nestjs/common';

const logger = new Logger('AuthConfig');
let warnedMissingProdSecrets = false;

export interface JwtUserPayload {
  sub: string;
  email: string;
  role: string;
  jti?: string;
  type?: 'access' | 'refresh';
}

export function getAuthConfig() {
  const isProd = process.env.NODE_ENV === 'production';
  const envAccess = process.env.JWT_SECRET?.trim();
  const envRefresh = process.env.JWT_REFRESH_SECRET?.trim();

  if (isProd && (!envAccess || !envRefresh) && !warnedMissingProdSecrets) {
    warnedMissingProdSecrets = true;
    logger.warn(
      'JWT_SECRET or JWT_REFRESH_SECRET is not set while NODE_ENV=production! Configure strong secrets immediately.'
    );
  }

  return {
    accessSecret:
      envAccess || 'tie-dev-fallback-access-secret-key-2026-safe-ci',
    refreshSecret:
      envRefresh || 'tie-dev-fallback-refresh-secret-key-2026-safe-ci',
    accessExpiresIn: process.env.JWT_EXPIRES_IN?.trim() || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN?.trim() || '7d',
  };
}

export function sanitizeUser(user: Record<string, any>) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone ?? null,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
