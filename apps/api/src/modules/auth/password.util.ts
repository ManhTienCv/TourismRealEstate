import * as crypto from 'crypto';
import { promisify } from 'util';

const scryptAsync = promisify(crypto.scrypt);

/**
 * Hashes a plaintext password using scrypt in the exact format seeded in Phase 1:
 * `scrypt$<32CharSaltHex>$<128CharDerivedHex>`
 */
export async function hashPassword(plainPassword: string): Promise<string> {
  const saltHex = crypto.randomBytes(16).toString('hex');
  const derived = (await scryptAsync(plainPassword, saltHex, 64)) as Buffer;
  return `scrypt$${saltHex}$${derived.toString('hex')}`;
}

/**
 * Constant-time verification of plaintext password against `scrypt$<saltHex>$<hashHex>`.
 */
export async function verifyPassword(
  plainPassword: string,
  storedHash: string | null | undefined
): Promise<boolean> {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;

  const [, saltHex, expectedHex] = parts;
  if (!saltHex || !expectedHex || expectedHex.length % 2 !== 0) return false;

  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (expectedBuf.length === 0) return false;

  const actualBuf = (await scryptAsync(
    plainPassword,
    saltHex,
    expectedBuf.length
  )) as Buffer;

  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

/**
 * Hashes arbitrary-length JWT refresh tokens with SHA-256 (avoids bcrypt 72-byte truncation).
 */
export function hashRefreshToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

/**
 * Constant-time comparison of incoming refresh token against stored SHA-256 hex digest.
 */
export function verifyRefreshTokenHash(
  rawToken: string,
  storedHashHex: string | null | undefined
): boolean {
  if (!rawToken || !storedHashHex || storedHashHex.length !== 64) {
    return false;
  }
  const actualBuf = crypto.createHash('sha256').update(rawToken, 'utf8').digest();
  const expectedBuf = Buffer.from(storedHashHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}
