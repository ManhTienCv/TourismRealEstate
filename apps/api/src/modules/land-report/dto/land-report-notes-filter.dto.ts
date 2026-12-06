import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class LandReportNotesFilterDto {
  @ApiPropertyOptional({
    description: 'Filter field notes by attached LandReportArticle UUID',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  articleId?: string;

  @ApiPropertyOptional({
    description: 'Filter field notes by attached LandReportArticle slug (e.g. lr-2026-11-ridge)',
    example: 'lr-2026-11-ridge',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  articleSlug?: string;
}
