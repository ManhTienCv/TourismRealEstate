import { Injectable, Optional, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../prisma/prisma.service';
import { getAuthConfig, JwtUserPayload } from './auth.constants';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(@Optional() private readonly prisma?: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKeyProvider: (
        _req: unknown,
        _rawJwtToken: unknown,
        done: (err: any, secret?: string) => void
      ) => {
        done(null, getAuthConfig().accessSecret);
      },
    });
  }

  async validate(payload: JwtUserPayload): Promise<JwtUserPayload> {
    if (!payload?.sub || payload.type === 'refresh') {
      throw new UnauthorizedException('Invalid access token.');
    }

    if (this.prisma?.isConnected) {
      const dbUser = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, email: true, role: true },
      });

      if (!dbUser) {
        throw new UnauthorizedException('User account no longer exists.');
      }

      return {
        sub: dbUser.id,
        email: dbUser.email,
        role: dbUser.role,
        jti: payload.jti,
        type: 'access',
      };
    }

    return {
      sub: payload.sub,
      email: payload.email,
      role: payload.role,
      jti: payload.jti,
      type: 'access',
    };
  }
}
