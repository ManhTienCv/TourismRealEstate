import { ApiPropertyOptional } from '@nestjs/swagger';
import { LeadStatus, LeadSubmissionType } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  TransformOptionalNumberQuery,
  TransformStrictBooleanQuery,
} from '../../../common/dto-transforms.util';

export class AdminLeadsQueryDto {
  @ApiPropertyOptional({ enum: LeadSubmissionType })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === ''
      ? undefined
      : typeof value === 'string'
        ? value.trim().toUpperCase()
        : value
  )
  @IsEnum(LeadSubmissionType)
  type?: LeadSubmissionType;

  @ApiPropertyOptional({ enum: LeadStatus })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === ''
      ? undefined
      : typeof value === 'string'
        ? value.trim().toUpperCase()
        : value
  )
  @IsEnum(LeadStatus)
  status?: LeadStatus;

  @ApiPropertyOptional({ description: 'Search by email, fullName, or locationText' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(160)
  q?: string;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @TransformOptionalNumberQuery()
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @TransformOptionalNumberQuery()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class AdminLeadsExportQueryDto {
  @ApiPropertyOptional({ enum: LeadSubmissionType })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === ''
      ? undefined
      : typeof value === 'string'
        ? value.trim().toUpperCase()
        : value
  )
  @IsEnum(LeadSubmissionType)
  type?: LeadSubmissionType;

  @ApiPropertyOptional({ enum: LeadStatus })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === ''
      ? undefined
      : typeof value === 'string'
        ? value.trim().toUpperCase()
        : value
  )
  @IsEnum(LeadStatus)
  status?: LeadStatus;

  @ApiPropertyOptional({ description: 'Search by email, fullName, or locationText' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(160)
  q?: string;
}

export class AdminEstimatesQueryDto {
  @ApiPropertyOptional({ description: 'Search by referenceCode, clientName, or clientEmail' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(160)
  q?: string;

  @ApiPropertyOptional({ description: 'Filter by StandardPlan slug (e.g. medium-bar, dogtrot)' })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === ''
      ? undefined
      : typeof value === 'string'
        ? value.trim().toLowerCase()
        : value
  )
  @IsString()
  @MaxLength(80)
  standardPlanSlug?: string;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @TransformOptionalNumberQuery()
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @TransformOptionalNumberQuery()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class AdminEstimatesExportQueryDto {
  @ApiPropertyOptional({ description: 'Search by referenceCode, clientName, or clientEmail' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(160)
  q?: string;

  @ApiPropertyOptional({ description: 'Filter by StandardPlan slug' })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === ''
      ? undefined
      : typeof value === 'string'
        ? value.trim().toLowerCase()
        : value
  )
  @IsString()
  @MaxLength(80)
  standardPlanSlug?: string;
}

export class AdminEvaluationsQueryDto {
  @ApiPropertyOptional({ description: 'Filter by regionCode (e.g. VN-BAVI, VN-DALAT)' })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === ''
      ? undefined
      : typeof value === 'string'
        ? value.trim().toUpperCase()
        : value
  )
  @IsString()
  @MaxLength(40)
  regionCode?: string;

  @ApiPropertyOptional({
    enum: ['ml-lightgbm', 'ml-random-forest', 'deterministic-fallback'],
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === ''
      ? undefined
      : typeof value === 'string'
        ? value.trim()
        : value
  )
  @IsIn(['ml-lightgbm', 'ml-random-forest', 'deterministic-fallback'])
  engineMode?: 'ml-lightgbm' | 'ml-random-forest' | 'deterministic-fallback';

  @ApiPropertyOptional({
    enum: ['A_EXCELLENT', 'B_GOOD', 'C_MODERATE_PREP', 'D_HIGH_RISK'],
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === ''
      ? undefined
      : typeof value === 'string'
        ? value.trim().toUpperCase()
        : value
  )
  @IsIn(['A_EXCELLENT', 'B_GOOD', 'C_MODERATE_PREP', 'D_HIGH_RISK'])
  grade?: string;

  @ApiPropertyOptional({ description: 'Search by referenceCode, parcelCode, or parcel title' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(160)
  q?: string;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @TransformOptionalNumberQuery()
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @TransformOptionalNumberQuery()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class AdminParcelsQueryDto {
  @ApiPropertyOptional({ description: 'Filter by regionCode (e.g. VN-BAVI)' })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === ''
      ? undefined
      : typeof value === 'string'
        ? value.trim().toUpperCase()
        : value
  )
  @IsString()
  @MaxLength(40)
  regionCode?: string;

  @ApiPropertyOptional({ description: 'Search by parcelCode, title, or addressText' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(160)
  q?: string;

  @ApiPropertyOptional({
    description: 'Include ad-hoc TIE-CUSTOM-* parcels (defaults to false)',
    default: false,
  })
  @TransformStrictBooleanQuery()
  @IsOptional()
  @IsBoolean()
  includeCustom?: boolean;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @TransformOptionalNumberQuery()
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 25, minimum: 1, maximum: 100 })
  @TransformOptionalNumberQuery()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
