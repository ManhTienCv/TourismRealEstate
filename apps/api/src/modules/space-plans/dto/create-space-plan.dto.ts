import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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

export class CreateSpacePlanDto {
  @ApiProperty({
    description: 'User-defined name for the floorplan configuration',
    example: 'Catskills Weekend Retreat — Plan A',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  name: string;

  @ApiPropertyOptional({
    description: 'Standard Plan slug (e.g. medium-bar, dogtrot, adu, village)',
    example: 'medium-bar',
  })
  @ValidateIf((o: CreateSpacePlanDto) => !o.standardPlanId)
  @IsString()
  @IsNotEmpty()
  standardPlanSlug?: string;

  @ApiPropertyOptional({
    description: 'Standard Plan UUID or slug alias',
  })
  @ValidateIf((o: CreateSpacePlanDto) => !o.standardPlanSlug)
  @IsString()
  @IsNotEmpty()
  standardPlanId?: string;

  @ApiPropertyOptional({
    description: 'Visual preview mode in Space Planner ("axon" or "cover")',
    example: 'axon',
    default: 'axon',
  })
  @IsOptional()
  @IsIn(['axon', 'cover'])
  previewMode?: string;

  @ApiPropertyOptional({
    description:
      'Selected bedroom configuration: accepts non-negative integer (0, 1, 2, 3, 4) or SpacePlanner label ("Studio / 1 Bed", "2 Beds", "3 Beds", "4+ Beds")',
    example: '2 Beds',
  })
  @IsOptional()
  @Transform(({ obj, key, value }) => {
    const raw = obj?.[key] ?? value;
    if (raw === undefined || raw === null) return undefined;
    return String(raw);
  })
  @IsString()
  @MaxLength(40)
  selectedBedrooms?: string;

  @ApiPropertyOptional({
    description:
      'Selected Space Planner addon IDs (mudroom, screened-porch, home-office-loft, sauna-deck, solar-ready)',
    example: ['mudroom', 'screened-porch'],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  selectedAddons?: string[];

  @ApiPropertyOptional({
    description: 'Optional custom layout notes for the TIE architectural team',
    example: 'Rotate screened porch toward south creek sightline.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  changeNotes?: string;

  @ApiPropertyOptional({
    description: 'Optional parcel latitude (-90..90); must be paired with longitude',
    example: 41.8144,
  })
  @Transform(({ obj, key, value }) => (obj?.[key] !== undefined ? obj[key] : value))
  @ValidateIf((_, v) => v !== undefined)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @ApiPropertyOptional({
    description: 'Optional parcel longitude (-180..180); must be paired with latitude',
    example: -74.7799,
  })
  @Transform(({ obj, key, value }) => (obj?.[key] !== undefined ? obj[key] : value))
  @ValidateIf((_, v) => v !== undefined)
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;
}
