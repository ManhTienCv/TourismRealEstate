import { ApiPropertyOptional } from '@nestjs/swagger';
import { LandReportKind } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export enum LandReportSortOption {
  LATEST = 'latest',
  TOP_SCORE = 'top_score',
}

export class LandReportFilterDto {
  @ApiPropertyOptional({
    description: 'Filter by publication kind (LAND_REPORT or TOWN_GUIDE)',
    enum: LandReportKind,
    example: LandReportKind.TOWN_GUIDE,
  })
  @IsOptional()
  @Transform(({ obj, key, value }) => {
    const raw = String(obj?.[key] ?? value ?? '').trim();
    if (!raw) return undefined;
    const upper = raw.toUpperCase().replace(/\s+/g, '_');
    if (upper === 'LAND_REPORT') return LandReportKind.LAND_REPORT;
    if (upper === 'TOWN_GUIDE' || upper === 'TOWN_GUIDES') return LandReportKind.TOWN_GUIDE;
    return raw;
  })
  @IsEnum(LandReportKind)
  kind?: LandReportKind;

  @ApiPropertyOptional({
    description: 'Case-insensitive region filter (e.g. Catskills, Berkshires)',
    example: 'Catskills',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  region?: string;

  @ApiPropertyOptional({
    description: 'Case-insensitive search query across title, subtitle, areaName, and region',
    example: 'Callicoon',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  q?: string;

  @ApiPropertyOptional({
    description: 'Sort order: "latest" (default, newest dispatch first) or "top_score" (topScore DESC)',
    enum: LandReportSortOption,
    default: LandReportSortOption.LATEST,
    example: LandReportSortOption.LATEST,
  })
  @IsOptional()
  @IsEnum(LandReportSortOption)
  sort?: LandReportSortOption = LandReportSortOption.LATEST;

  @ApiPropertyOptional({
    description: 'Optional locale to overlay cached title/subtitle/category translations (vi | en)',
    enum: ['vi', 'en'],
    example: 'vi',
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() ? value.trim().toLowerCase() : undefined
  )
  @IsIn(['vi', 'en'])
  locale?: 'vi' | 'en';
}
