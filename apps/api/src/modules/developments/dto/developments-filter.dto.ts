import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import {
  TransformOptionalNumberQuery,
  TransformSpatialNumberQuery,
} from '../../../common/dto-transforms.util';

export class DevelopmentsFilterDto {
  @ApiPropertyOptional({
    description: 'Filter by category title or slug (e.g. "Second Home", "Investment Property", "ADU")',
    example: 'Second Home',
  })
  @IsOptional()
  @IsString()
  category?: string;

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
    description: 'Items per page (1..100). When page or limit is passed, returns { items, meta }',
    example: 12,
  })
  @IsOptional()
  @TransformOptionalNumberQuery()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional({
    description: 'PostGIS bounding box filter formatted as minLng,minLat,maxLng,maxLat (SRID 4326)',
    example: '-75.5,41.5,-73.5,42.8',
  })
  @IsOptional()
  @IsString()
  bbox?: string;

  @ApiPropertyOptional({
    description: 'Center latitude for PostGIS ST_DWithin radius search (-90..90)',
    example: 41.7672,
  })
  @IsOptional()
  @TransformSpatialNumberQuery()
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat?: number;

  @ApiPropertyOptional({
    description: 'Center longitude for PostGIS ST_DWithin radius search (-180..180)',
    example: -75.0562,
  })
  @IsOptional()
  @TransformSpatialNumberQuery()
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng?: number;

  @ApiPropertyOptional({
    description: 'Search radius in kilometers (> 0) for PostGIS ST_DWithin geography search',
    example: 80,
  })
  @IsOptional()
  @TransformSpatialNumberQuery()
  @IsNumber()
  @Min(0.1)
  @Max(20000)
  radiusKm?: number;

  @ApiPropertyOptional({
    description: 'Optional locale to overlay cached title/location/summary translations (vi | en)',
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
