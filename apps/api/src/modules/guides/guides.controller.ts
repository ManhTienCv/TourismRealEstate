import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { LocaleQueryDto } from '../translation/dto/locale-query.dto';
import { GuidesFilterDto } from './dto/guides-filter.dto';
import { GuidesService } from './guides.service';

@ApiTags('Guides (Editorial Design & Construction Library)')
@Controller('guides')
export class GuidesController {
  constructor(private readonly guidesService: GuidesService) {}

  // Declared BEFORE :slug so "/guides/categories" is never swallowed by dynamic param
  @Get('categories')
  @ApiOperation({
    summary: 'List all 5 TIE Guide categories with article counts',
    description:
      'Returns Ideas, Design, Construction, Financing, and Land Guides ordered by sortOrder ASC along with articleCount.',
  })
  @ApiResponse({ status: 200, description: 'List of guide categories with article counts' })
  async getCategories() {
    return this.guidesService.getCategories();
  }

  @Get()
  @ApiOperation({
    summary: 'Paginated & searchable list of TIE Guide articles (lightweight without contentBlocks)',
    description:
      'Supports category slug filter, case-insensitive keyword search (q) across title and excerpt, and pagination (page, limit). Excludes Portable Text contentBlocks to minimize payload size.',
  })
  @ApiResponse({ status: 200, description: 'Paginated list of guide articles' })
  async getGuides(@Query() filterDto: GuidesFilterDto) {
    return this.guidesService.getGuides(filterDto);
  }

  @Get(':slug')
  @ApiOperation({
    summary: 'Detailed view of a TIE Guide article with Portable Text contentBlocks and related articles',
  })
  @ApiParam({
    name: 'slug',
    description: 'Guide article slug (e.g. designing-forever-homes-for-forever)',
    example: 'designing-forever-homes-for-forever',
  })
  @ApiResponse({ status: 200, description: 'Full guide article with contentBlocks and relatedArticles' })
  @ApiResponse({ status: 404, description: 'Guide article not found' })
  async getGuideBySlug(@Param('slug') slug: string, @Query() query: LocaleQueryDto) {
    return this.guidesService.getGuideBySlug(slug, query?.locale);
  }
}
