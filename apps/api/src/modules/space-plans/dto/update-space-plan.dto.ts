import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

import {
  IsValidSpacePlanBedrooms,
  TransformSpacePlanBedrooms,
  TransformStrictNumberBody,
} from '../../../common/dto-transforms.util';

export class UpdateSpacePlanDto {
  @ApiPropertyOptional({
    description: 'Updated floorplan configuration name',
    example: 'Catskills Retreat — Revised Deck',
  })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  name?: string;

  @ApiPropertyOptional({
    description: 'Updated Standard Plan slug',
    example: 'dogtrot',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  standardPlanSlug?: string;

  @ApiPropertyOptional({
    description: 'Updated Standard Plan UUID or slug alias',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  standardPlanId?: string;

  @ApiPropertyOptional({
    description: 'Updated preview mode ("axon" or "cover")',
    example: 'cover',
  })
  @IsOptional()
  @IsIn(['axon', 'cover'])
  previewMode?: string;

  @ApiPropertyOptional({
    description: 'Updated bedroom count (int 0..12) or label ("Studio / 1 Bed", "2 Beds", "3 Beds", "4+ Beds")',
    example: '3 Beds',
  })
  @IsOptional()
  @TransformSpacePlanBedrooms()
  @IsString()
  @MaxLength(40)
  @IsValidSpacePlanBedrooms()
  selectedBedrooms?: string;

  @ApiPropertyOptional({
    description: 'Updated list of Space Planner addon IDs',
    example: ['mudroom', 'sauna-deck', 'solar-ready'],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  selectedAddons?: string[];

  @ApiPropertyOptional({
    description: 'Updated architectural change notes',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  changeNotes?: string;

  @ApiPropertyOptional({
    description: 'Updated parcel latitude (-90..90), or null (paired with longitude=null) to clear coordinates',
    example: 42.0776,
    nullable: true,
  })
  @TransformStrictNumberBody({ allowNull: true })
  @ValidateIf((_, v) => v !== undefined && v !== null)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number | null;

  @ApiPropertyOptional({
    description: 'Updated parcel longitude (-180..180), or null (paired with latitude=null) to clear coordinates',
    example: -73.9529,
    nullable: true,
  })
  @TransformStrictNumberBody({ allowNull: true })
  @ValidateIf((_, v) => v !== undefined && v !== null)
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number | null;
}
