import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export class GisOverridesDto {
  @ApiPropertyOptional({ example: 215.4 })
  @IsOptional()
  @IsNumber()
  @Min(-50)
  @Max(5000)
  elevationM?: number;

  @ApiPropertyOptional({ example: 9.2 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(65)
  slopeDeg?: number;

  @ApiPropertyOptional({ example: 165 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(360)
  aspectDeg?: number;

  @ApiPropertyOptional({ example: 0.68 })
  @IsOptional()
  @IsNumber()
  @Min(-1)
  @Max(1)
  ndvi?: number;

  @ApiPropertyOptional({ example: -0.24 })
  @IsOptional()
  @IsNumber()
  @Min(-1)
  @Max(1)
  mndwi?: number;

  @ApiPropertyOptional({ example: 65 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(20000)
  distRoadM?: number;

  @ApiPropertyOptional({ example: 85 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(20000)
  distPowerM?: number;

  @ApiPropertyOptional({ example: 280 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(50000)
  distWaterM?: number;

  @ApiPropertyOptional({ example: 0.06 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  floodRiskIndex?: number;
}

export class EvaluateLandDto {
  @ApiPropertyOptional({
    description: 'Pre-digitized parcelCode from /land-evaluations/parcels (e.g. TIE-LP-BAVI-01)',
    example: 'TIE-LP-BAVI-01',
  })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  parcelCode?: string;

  @ApiPropertyOptional({
    description: 'Selected map pin latitude (-90..90) when evaluating custom coordinates',
    example: 21.0835,
  })
  @Transform(({ obj, key, value }) => (obj?.[key] !== undefined ? obj[key] : value))
  @ValidateIf((_, v) => v !== undefined)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @ApiPropertyOptional({
    description: 'Selected map pin longitude (-180..180) when evaluating custom coordinates',
    example: 105.3672,
  })
  @Transform(({ obj, key, value }) => (obj?.[key] !== undefined ? obj[key] : value))
  @ValidateIf((_, v) => v !== undefined)
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @ApiPropertyOptional({
    description: 'Optional region override code (e.g. VN-BAVI, VN-DALAT, US-CATSKILLS)',
    example: 'VN-BAVI',
  })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  regionCode?: string;

  @ApiPropertyOptional({
    description: 'Parcel area in square meters (defaults to parcel record or 1,800 m2)',
    example: 1850,
  })
  @IsOptional()
  @IsNumber()
  @Min(100)
  @Max(500000)
  areaM2?: number;

  @ApiPropertyOptional({
    description: 'Target Housing Solution slug (e.g. second-home, micro-hospitality, starter-home)',
    example: 'second-home',
  })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  intendedUseSlug?: string;

  @ApiPropertyOptional({
    description: 'Desired bedroom count (0..8)',
    example: 2,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(8)
  targetBedrooms?: number;

  @ApiPropertyOptional({
    description: 'Desired interior finish tier ("essential", "signature", "bespoke")',
    example: 'signature',
  })
  @IsOptional()
  @IsIn(['essential', 'signature', 'bespoke'])
  finishTier?: string;

  @ApiPropertyOptional({
    description: 'Optional GIS/DEM feature overrides measured on site',
    type: GisOverridesDto,
  })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => GisOverridesDto)
  gisOverrides?: GisOverridesDto;
}
