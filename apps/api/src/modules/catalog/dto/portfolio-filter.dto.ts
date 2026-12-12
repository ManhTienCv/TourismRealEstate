import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import {
  TransformOptionalNumberQuery,
  TransformSpatialNumberQuery,
  TransformStrictBooleanQuery,
} from '../../../common/dto-transforms.util';

export class PortfolioFilterDto {
  @ApiPropertyOptional({
    description: 'Filter by country code: VN, US, or ALL (defaults to ALL with Vietnam prioritized first)',
    example: 'VN',
    enum: ['VN', 'US', 'ALL'],
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim().toUpperCase();
    return trimmed === '' ? undefined : trimmed;
  })
  @IsIn(['VN', 'US', 'ALL'])
  country?: 'VN' | 'US' | 'ALL';

  @ApiPropertyOptional({
    description: 'Filter by region code (e.g. VN-BAVI, VN-SOCSON, VN-LUONGSON, VN-DALAT, VN-BAOLOC, VN-OTHER, US-OTHER)',
    example: 'VN-BAVI',
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim().toUpperCase();
    return trimmed === '' ? undefined : trimmed;
  })
  @IsString()
  regionCode?: string;

  @ApiPropertyOptional({
    description: 'Filter by housing solution slug or label (e.g. second-home, hybrid-home, adu)',
    example: 'second-home',
  })
  @IsOptional()
  @IsString()
  solution?: string;

  @ApiPropertyOptional({
    description: 'Filter by standard plan slug or label (e.g. dogtrot, medium-bar, custom)',
    example: 'dogtrot',
  })
  @IsOptional()
  @IsString()
  standard?: string;

  @ApiPropertyOptional({
    description: 'Filter by bedrooms count or label (e.g. 2, "2 Bed", "Studio", "6+ Bed")',
    example: '2',
  })
  @IsOptional()
  @IsString()
  bedrooms?: string;

  @ApiPropertyOptional({
    description: 'Filter by bathrooms count or label (e.g. 2, "2 Bath", "2.5 Bath")',
    example: '2',
  })
  @IsOptional()
  @IsString()
  bathrooms?: string;

  @ApiPropertyOptional({
    description:
      'Filter by area bucket (e.g. "<500 Sqft", "500 - 1,000 Sqft", "1,000-1,500 Sqft", "1,500-2,000 Sqft", "2,000-3,000 Sqft", "3,000+ Sqft")',
    example: '2,000-3,000 Sqft',
  })
  @IsOptional()
  @IsString()
  area?: string;

  @ApiPropertyOptional({
    description: 'Filter by project lifecycle status (e.g. Completed, Design & Permitting)',
    example: 'Design & Permitting',
  })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({
    description: 'Whether to include map-only projects with hidePage=true (defaults to true)',
    example: true,
  })
  @IsOptional()
  @TransformStrictBooleanQuery()
  @IsBoolean()
  includeHidden?: boolean;

  @ApiPropertyOptional({
    description: '1-based page index. When page or limit is passed, returns { items, meta }',
    example: 1,
  })
  @IsOptional()
  @TransformOptionalNumberQuery()
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({
    description: 'Items per page (1..200). When page or limit is passed, returns { items, meta }',
    example: 12,
  })
  @IsOptional()
  @TransformOptionalNumberQuery()
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number;

  @ApiPropertyOptional({
    description:
      'PostGIS bounding box filter formatted as minLng,minLat,maxLng,maxLat (WGS84 SRID 4326)',
    example: '-75.5,41.5,-73.0,43.5',
  })
  @IsOptional()
  @IsString()
  bbox?: string;

  @ApiPropertyOptional({
    description: 'Center latitude for PostGIS ST_DWithin radius search (-90..90)',
    example: 42.0,
  })
  @IsOptional()
  @TransformSpatialNumberQuery()
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat?: number;

  @ApiPropertyOptional({
    description: 'Center longitude for PostGIS ST_DWithin radius search (-180..180)',
    example: -74.2,
  })
  @IsOptional()
  @TransformSpatialNumberQuery()
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng?: number;

  @ApiPropertyOptional({
    description: 'Search radius in kilometers (> 0) for PostGIS ST_DWithin geography search',
    example: 100,
  })
  @IsOptional()
  @TransformSpatialNumberQuery()
  @IsNumber()
  @Min(0.1)
  @Max(20000)
  radiusKm?: number;
}
