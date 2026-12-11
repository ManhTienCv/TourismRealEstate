import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsObject, IsOptional, Max, Min, ValidateIf } from 'class-validator';
import { TransformStrictNumberBody } from '../../../common/dto-transforms.util';

export class ExtractSpatialFeaturesDto {
  @ApiPropertyOptional({
    description: 'GeoJSON Polygon representing a user-drawn parcel boundary in WGS84 (EPSG:4326)',
    example: {
      type: 'Polygon',
      coordinates: [
        [
          [105.3668, 21.0832],
          [105.3676, 21.0832],
          [105.3676, 21.0838],
          [105.3668, 21.0838],
          [105.3668, 21.0832],
        ],
      ],
    },
  })
  @IsOptional()
  @IsObject()
  boundaryGeoJson?: Record<string, unknown>;

  @ApiPropertyOptional({
    description: 'Point latitude (-90..90) when extracting features from a map pin',
    example: 21.0835,
  })
  @TransformStrictNumberBody()
  @ValidateIf((_, v) => v !== undefined)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @ApiPropertyOptional({
    description: 'Point longitude (-180..180) when extracting features from a map pin',
    example: 105.3672,
  })
  @TransformStrictNumberBody()
  @ValidateIf((_, v) => v !== undefined)
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @ApiPropertyOptional({
    description: 'Optional area in m2 when extracting from a Point coordinate (defaults to 1,800 m2)',
    example: 1850,
  })
  @TransformStrictNumberBody()
  @ValidateIf((_, v) => v !== undefined)
  @IsNumber()
  @Min(50)
  @Max(500000)
  areaM2?: number;
}
