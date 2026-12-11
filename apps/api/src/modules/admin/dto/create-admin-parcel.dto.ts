import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { TransformStrictNumberBody } from '../../../common/dto-transforms.util';

export class CreateAdminParcelDto {
  @ApiProperty({ example: 'TIE-LP-BAVI-99' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value
  )
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(64)
  @Matches(/^[A-Z0-9_-]+$/, {
    message: 'parcelCode may only contain uppercase letters, numbers, hyphens, and underscores.',
  })
  parcelCode: string;

  @ApiProperty({ example: 'Đồi thông Yên Bài — Lô mở rộng 99' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(200)
  title: string;

  @ApiProperty({ example: 'VN-BAVI' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value
  )
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(40)
  regionCode: string;

  @ApiPropertyOptional({ example: 'Yên Bài, Ba Vì, Hà Nội' })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() || null : value
  )
  @ValidateIf((_, v) => v !== null && v !== undefined)
  @IsString()
  @MaxLength(300)
  addressText?: string | null;

  @ApiProperty({ example: 1950 })
  @TransformStrictNumberBody()
  @IsNumber()
  @Min(100)
  @Max(500000)
  areaM2: number;

  @ApiProperty({ example: 218 })
  @TransformStrictNumberBody()
  @IsNumber()
  @Min(-50)
  @Max(5000)
  elevationM: number;

  @ApiProperty({ example: 8.5 })
  @TransformStrictNumberBody()
  @IsNumber()
  @Min(0)
  @Max(65)
  slopeDeg: number;

  @ApiPropertyOptional({ example: 165, default: 165 })
  @TransformStrictNumberBody()
  @ValidateIf((_, v) => v !== undefined)
  @IsNumber()
  @Min(0)
  @Max(360)
  aspectDeg?: number;

  @ApiProperty({ example: 0.72 })
  @TransformStrictNumberBody()
  @IsNumber()
  @Min(-1)
  @Max(1)
  ndvi: number;

  @ApiProperty({ example: -0.24 })
  @TransformStrictNumberBody()
  @IsNumber()
  @Min(-1)
  @Max(1)
  mndwi: number;

  @ApiProperty({ example: 65 })
  @TransformStrictNumberBody()
  @IsNumber()
  @Min(0)
  @Max(20000)
  distRoadM: number;

  @ApiProperty({ example: 80 })
  @TransformStrictNumberBody()
  @IsNumber()
  @Min(0)
  @Max(20000)
  distPowerM: number;

  @ApiPropertyOptional({ example: 260, default: 300 })
  @TransformStrictNumberBody()
  @ValidateIf((_, v) => v !== undefined)
  @IsNumber()
  @Min(0)
  @Max(50000)
  distWaterM?: number;

  @ApiProperty({ example: 0.06 })
  @TransformStrictNumberBody()
  @IsNumber()
  @Min(0)
  @Max(1)
  floodRiskIndex: number;

  @ApiProperty({ example: 21.0842 })
  @TransformStrictNumberBody()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @ApiProperty({ example: 105.3691 })
  @TransformStrictNumberBody()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number;

  @ApiPropertyOptional({
    description: 'Optional GeoJSON Polygon boundary in WGS84 (SRID 4326)',
    example: {
      type: 'Polygon',
      coordinates: [
        [
          [105.3688, 21.084],
          [105.3694, 21.084],
          [105.3694, 21.0844],
          [105.3688, 21.0844],
          [105.3688, 21.084],
        ],
      ],
    },
  })
  @IsOptional()
  @IsObject()
  boundaryGeoJson?: Record<string, unknown>;
}
