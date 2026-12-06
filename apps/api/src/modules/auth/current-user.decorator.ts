import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { JwtUserPayload } from './auth.constants';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): JwtUserPayload | null => {
    const request = ctx.switchToHttp().getRequest();
    return request?.user ?? null;
  }
);
