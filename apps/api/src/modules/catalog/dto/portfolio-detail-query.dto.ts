import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import type { SupportedLocale } from '../../translation/translation.types';

export class PortfolioDetailQueryDto {
  @ApiPropertyOptional({
    description:
      'Optional content locale (vi or en). When specified, resolves verified/cached PostgreSQL translations or translates once via TranslationModule.',
    enum: ['vi', 'en'],
    example: 'vi',
  })
  @IsOptional()
  @IsIn(['vi', 'en'])
  locale?: SupportedLocale;
}
