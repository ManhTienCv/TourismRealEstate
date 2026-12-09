import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { TransformOptionalNumberQuery } from '../../../common/dto-transforms.util';

export enum StandardSortOption {
  SQFT_ASC = 'sqft_asc',
  SQFT_DESC = 'sqft_desc',
  PRICE_ASC = 'price_asc',
  PRICE_DESC = 'price_desc',
  NAME_ASC = 'name_asc',
}

export class StandardsFilterDto {
  @ApiPropertyOptional({
    description: 'Filter by housing solution slug (e.g. starter-home, second-home, adu)',
    example: 'second-home',
  })
  @IsOptional()
  @IsString()
  solutionSlug?: string;

  @ApiPropertyOptional({
    description: 'Minimum number of bedrooms (>= 0)',
    example: 2,
  })
  @IsOptional()
  @TransformOptionalNumberQuery()
  @IsNumber()
  @Min(0)
  minBeds?: number;

  @ApiPropertyOptional({
    description: 'Maximum square footage area (>= 0)',
    example: 2000,
  })
  @IsOptional()
  @TransformOptionalNumberQuery()
  @IsNumber()
  @Min(0)
  maxSqft?: number;

  @ApiPropertyOptional({
    description: 'Sort ordering option',
    enum: StandardSortOption,
    example: StandardSortOption.SQFT_ASC,
  })
  @IsOptional()
  @IsEnum(StandardSortOption)
  sort?: StandardSortOption;
}
