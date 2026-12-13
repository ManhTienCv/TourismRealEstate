import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class GuidesFilterDto {
  @ApiPropertyOptional({
    description: 'Filter by guide category slug (ideas, design, construction, financing, land-guides)',
    example: 'design',
  })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  category?: string;

  @ApiPropertyOptional({
    description: 'Case-insensitive keyword search on article title and excerpt',
    example: 'forever home',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  q?: string;

  @ApiPropertyOptional({
    description: '1-based page number (defaults to 1)',
    example: 1,
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Items per page (defaults to 12, max 50)',
    example: 12,
    default: 12,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number = 12;

  @ApiPropertyOptional({
    description: 'Optional locale to overlay cached title/excerpt translations (vi | en)',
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
