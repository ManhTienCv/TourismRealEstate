import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { TransformOptionalNumberQuery } from '../../../common/dto-transforms.util';
import type { SupportedLocale } from '../../translation/translation.types';

export class AdminTranslationsQueryDto {
  @ApiPropertyOptional({ enum: ['portfolio', 'guide', 'development', 'standard', 'solution'] })
  @IsOptional()
  @IsIn(['portfolio', 'guide', 'development', 'standard', 'solution'])
  entityType?: string;

  @ApiPropertyOptional({ enum: ['vi', 'en'] })
  @IsOptional()
  @IsIn(['vi', 'en'])
  locale?: SupportedLocale;

  @ApiPropertyOptional({ enum: ['manual', 'gemini', 'none'] })
  @IsOptional()
  @IsIn(['manual', 'gemini', 'none'])
  provider?: string;

  @ApiPropertyOptional({ enum: ['true', 'false'] })
  @IsOptional()
  @IsIn(['true', 'false'])
  isVerified?: 'true' | 'false';

  @ApiPropertyOptional({ description: 'Search by entitySlug or modelName' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  q?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @TransformOptionalNumberQuery()
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional()
  @TransformOptionalNumberQuery()
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}

export class TriggerAdminTranslationDto {
  @ApiProperty({ example: 'dalewood-road' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  entitySlug: string;

  @ApiProperty({ enum: ['vi', 'en'], example: 'vi' })
  @IsIn(['vi', 'en'])
  targetLocale: SupportedLocale;

  @ApiPropertyOptional({
    default: false,
    description: 'Set true to allow overwriting an already verified translation (isVerified=true).',
  })
  @IsOptional()
  @IsBoolean()
  force?: boolean;
}

export class UpdateAdminTranslationDto {
  @ApiPropertyOptional({ description: 'Optional localized title override' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional({ description: 'Optional localized location override' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  readableLocation?: string;

  @ApiPropertyOptional({
    description: 'Key-value map of original string -> edited localized string',
    type: 'object',
    additionalProperties: { type: 'string' },
  })
  @IsOptional()
  @IsObject()
  strings?: Record<string, string>;

  @ApiPropertyOptional({
    description: 'Lock or unlock verified flag (defaults to true when admin edits strings/fields)',
  })
  @IsOptional()
  @IsBoolean()
  isVerified?: boolean;
}
