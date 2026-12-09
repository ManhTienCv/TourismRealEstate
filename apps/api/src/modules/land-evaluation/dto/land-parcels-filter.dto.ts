import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  TransformOptionalNumberQuery,
  TransformSpatialNumberQuery,
  TransformStrictBooleanQuery,
} from '../../../common/dto-transforms.util';

export class LandParcelsFilterDto {
  @ApiPropertyOptional({
    description:
      'Filter by regional corridor code (VN-BAVI, VN-SOCSON, VN-LUONGSON, VN-DALAT, VN-BAOLOC, US-CATSKILLS, US-HUDSON)',
    example: 'VN-BAVI',
  })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  regionCode?: string;

  @ApiPropertyOptional({
    description: 'Minimum parcel area in square meters',
    example: 1200,
  })
  @IsOptional()
  @TransformOptionalNumberQuery()
  @IsNumber()
  @Min(0)
  minAreaM2?: number;

  @ApiPropertyOptional({
    description: 'Maximum terrain slope in degrees',
    example: 15,
  })
  @IsOptional()
  @TransformOptionalNumberQuery()
  @IsNumber()
  @Min(0)
  @Max(90)
  maxSlopeDeg?: number;

  @ApiPropertyOptional({
    description: 'Include ad-hoc custom evaluated parcels (TIE-CUSTOM-*). Defaults to false.',
    example: false,
  })
  @IsOptional()
  @TransformStrictBooleanQuery()
  @IsBoolean()
  includeCustom?: boolean;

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
    description: 'PostGIS bounding box filter minLng,minLat,maxLng,maxLat (SRID 4326)',
    example: '105.30,21.04,105.45,21.15',
  })
  @IsOptional()
  @IsString()
  bbox?: string;

  @ApiPropertyOptional({
    description: 'Center latitude for PostGIS ST_DWithin radius search (-90..90)',
    example: 21.0835,
  })
  @IsOptional()
  @TransformSpatialNumberQuery()
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat?: number;

  @ApiPropertyOptional({
    description: 'Center longitude for PostGIS ST_DWithin radius search (-180..180)',
    example: 105.3672,
  })
  @IsOptional()
  @TransformSpatialNumberQuery()
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng?: number;

  @ApiPropertyOptional({
    description: 'Search radius in kilometers (> 0) for PostGIS ST_DWithin search',
    example: 25,
  })
  @IsOptional()
  @TransformSpatialNumberQuery()
  @IsNumber()
  @Min(0.1)
  @Max(20000)
  radiusKm?: number;
}
