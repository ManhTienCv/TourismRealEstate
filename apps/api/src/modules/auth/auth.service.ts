import * as crypto from 'crypto';
import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma, UserRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { getAuthConfig, JwtUserPayload, sanitizeUser } from './auth.constants';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterDto } from './dto/register.dto';
import {
  hashPassword,
  hashRefreshToken,
  verifyPassword,
  verifyRefreshTokenHash,
} from './password.util';

interface OfflineUserRecord {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  refreshTokenHash: string | null;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class AuthService {
  private readonly offlineUsers = new Map<string, OfflineUserRecord>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService
  ) {}

  private async issueTokenPair(user: {
    id: string;
    email: string;
    role: string;
  }): Promise<{ accessToken: string; refreshToken: string; refreshTokenHash: string }> {
    const cfg = getAuthConfig();
    const accessPayload: JwtUserPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      jti: crypto.randomUUID(),
      type: 'access',
    };
    const refreshPayload: JwtUserPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      jti: crypto.randomUUID(),
      type: 'refresh',
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload, {
        secret: cfg.accessSecret,
        expiresIn: cfg.accessExpiresIn as any,
      }),
      this.jwtService.signAsync(refreshPayload, {
        secret: cfg.refreshSecret,
        expiresIn: cfg.refreshExpiresIn as any,
      }),
    ]);

    return {
      accessToken,
      refreshToken,
      refreshTokenHash: hashRefreshToken(refreshToken),
    };
  }

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const fullName = dto.fullName.trim();
    const phone = dto.phone?.trim() || null;
    const passwordHash = await hashPassword(dto.password);

    if (this.prisma.isConnected) {
      const existing = await this.prisma.user.findUnique({
        where: { email },
      });
      if (existing) {
        throw new ConflictException('An account with this email already exists.');
      }

      try {
        const result = await this.prisma.$transaction(async (tx) => {
          const created = await tx.user.create({
            data: {
              email,
              passwordHash,
              fullName,
              phone,
              role: UserRole.CLIENT,
            },
          });

          // Automatically link any prior anonymous lead submissions sharing this email
          await tx.leadSubmission.updateMany({
            where: {
              email,
              userId: null,
            },
            data: {
              userId: created.id,
            },
          });

          const tokens = await this.issueTokenPair(created);
          const updated = await tx.user.update({
            where: { id: created.id },
            data: { refreshTokenHash: tokens.refreshTokenHash },
          });

          return {
            user: sanitizeUser(updated),
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
          };
        });

        return result;
      } catch (err) {
        if (
          err instanceof Prisma.PrismaClientKnownRequestError &&
          err.code === 'P2002'
        ) {
          throw new ConflictException('An account with this email already exists.');
        }
        throw err;
      }
    }

    for (const u of this.offlineUsers.values()) {
      if (u.email === email) {
        throw new ConflictException('An account with this email already exists.');
      }
    }

    const now = new Date();
    const id = crypto.randomUUID();
    const offlineRecord: OfflineUserRecord = {
      id,
      email,
      passwordHash,
      fullName,
      phone,
      role: UserRole.CLIENT,
      refreshTokenHash: null,
      createdAt: now,
      updatedAt: now,
    };

    const tokens = await this.issueTokenPair(offlineRecord);
    offlineRecord.refreshTokenHash = tokens.refreshTokenHash;
    this.offlineUsers.set(id, offlineRecord);

    return {
      user: sanitizeUser(offlineRecord),
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();

    if (this.prisma.isConnected) {
      const found = await this.prisma.user.findUnique({
        where: { email },
      });
      if (!found) {
        throw new UnauthorizedException('Invalid email or password.');
      }

      const validPassword = await verifyPassword(dto.password, found.passwordHash);
      if (!validPassword) {
        throw new UnauthorizedException('Invalid email or password.');
      }

      const tokens = await this.issueTokenPair(found);
      const updated = await this.prisma.user.update({
        where: { id: found.id },
        data: { refreshTokenHash: tokens.refreshTokenHash },
      });

      return {
        user: sanitizeUser(updated),
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      };
    }

    let foundOffline: OfflineUserRecord | undefined;
    for (const u of this.offlineUsers.values()) {
      if (u.email === email) {
        foundOffline = u;
        break;
      }
    }
    if (!foundOffline) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const valid = await verifyPassword(dto.password, foundOffline.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const tokens = await this.issueTokenPair(foundOffline);
    foundOffline.refreshTokenHash = tokens.refreshTokenHash;
    foundOffline.updatedAt = new Date();

    return {
      user: sanitizeUser(foundOffline),
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  async refresh(dto: RefreshTokenDto) {
    const cfg = getAuthConfig();
    let payload: JwtUserPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtUserPayload>(
        dto.refreshToken,
        { secret: cfg.refreshSecret }
      );
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token.');
    }

    if (!payload?.sub || payload.type !== 'refresh') {
      throw new UnauthorizedException('Invalid refresh token payload.');
    }

    if (this.prisma.isConnected) {
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
      });
      if (
        !user ||
        !user.refreshTokenHash ||
        !verifyRefreshTokenHash(dto.refreshToken, user.refreshTokenHash)
      ) {
        throw new UnauthorizedException('Refresh token has been revoked or rotated.');
      }

      // Token rotation: immediately replace stored hash so previous refreshToken cannot be reused
      const tokens = await this.issueTokenPair(user);
      const updated = await this.prisma.user.update({
        where: { id: user.id },
        data: { refreshTokenHash: tokens.refreshTokenHash },
      });

      return {
        user: sanitizeUser(updated),
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      };
    }

    const offlineUser = this.offlineUsers.get(payload.sub);
    if (
      !offlineUser ||
      !offlineUser.refreshTokenHash ||
      !verifyRefreshTokenHash(dto.refreshToken, offlineUser.refreshTokenHash)
    ) {
      throw new UnauthorizedException('Refresh token has been revoked or rotated.');
    }

    const tokens = await this.issueTokenPair(offlineUser);
    offlineUser.refreshTokenHash = tokens.refreshTokenHash;
    offlineUser.updatedAt = new Date();

    return {
      user: sanitizeUser(offlineUser),
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  async getMe(userId: string) {
    if (this.prisma.isConnected) {
      const found = await this.prisma.user.findUnique({
        where: { id: userId },
        include: {
          _count: {
            select: {
              spacePlans: true,
              projectEstimates: true,
              leadSubmissions: true,
              landEvaluations: true,
            },
          },
        },
      });

      if (!found) {
        throw new NotFoundException('User account not found.');
      }

      return {
        user: sanitizeUser(found),
        stats: {
          spacePlansCount: found._count.spacePlans,
          estimatesCount: found._count.projectEstimates,
          leadsCount: found._count.leadSubmissions,
          landEvaluationsCount: found._count.landEvaluations,
        },
      };
    }

    const offlineUser = this.offlineUsers.get(userId);
    if (!offlineUser) {
      throw new NotFoundException('User account not found.');
    }

    return {
      user: sanitizeUser(offlineUser),
      stats: {
        spacePlansCount: 0,
        estimatesCount: 0,
        leadsCount: 0,
        landEvaluationsCount: 0,
      },
    };
  }

  async logout(userId: string) {
    if (this.prisma.isConnected) {
      await this.prisma.user.updateMany({
        where: { id: userId },
        data: { refreshTokenHash: null },
      });
      return { loggedOut: true };
    }

    const offlineUser = this.offlineUsers.get(userId);
    if (offlineUser) {
      offlineUser.refreshTokenHash = null;
      offlineUser.updatedAt = new Date();
    }
    return { loggedOut: true };
  }
}
