import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateIf,
} from 'class-validator';

export enum TerrainType {
  FLAT = 'flat',
  SLOPED = 'sloped',
  MOUNTAINOUS = 'mountainous',
}

export enum FinishTier {
  ESSENTIAL = 'essential',
  SIGNATURE = 'signature',
  BESPOKE = 'bespoke',
}

export enum CladdingChoice {
  PINE = 'pine',
  ZINC = 'zinc',
  CEDAR = 'cedar',
  SHOU_SUGI_BAN = 'shou_sugi_ban',
}

export class CustomConfigDto {
  @ApiProperty({
    description: 'Site terrain topography classification',
    enum: TerrainType,
    example: TerrainType.SLOPED,
  })
  @IsEnum(TerrainType)
  @IsNotEmpty()
  terrain: TerrainType;

  @ApiPropertyOptional({
    description: 'Interior architectural craft and finish tier (camelCase used by @tie/web)',
    enum: FinishTier,
    example: FinishTier.SIGNATURE,
  })
  @ValidateIf((o: CustomConfigDto) => !o.finish_tier)
  @IsEnum(FinishTier)
  @IsNotEmpty()
  finishTier?: FinishTier;

  @ApiPropertyOptional({
    description: 'Interior architectural craft and finish tier (legacy snake_case alias)',
    enum: FinishTier,
    example: FinishTier.SIGNATURE,
  })
  @ValidateIf((o: CustomConfigDto) => !o.finishTier)
  @IsEnum(FinishTier)
  @IsNotEmpty()
  finish_tier?: FinishTier;

  @ApiProperty({
    description: 'Exterior architectural rainscreen cladding material',
    enum: CladdingChoice,
    example: CladdingChoice.PINE,
  })
  @IsEnum(CladdingChoice)
  @IsNotEmpty()
  cladding: CladdingChoice;

  @ApiPropertyOptional({
    description: 'Array of selected lifestyle and exterior structural additions',
    example: ['wraparoundDeck', 'detachedSauna', 'screenedPorch'],
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  addons?: string[];
}
