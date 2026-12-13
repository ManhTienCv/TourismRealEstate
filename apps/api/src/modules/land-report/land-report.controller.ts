import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { LocaleQueryDto } from '../translation/dto/locale-query.dto';
import { LandReportFilterDto } from './dto/land-report-filter.dto';
import { LandReportNotesFilterDto } from './dto/land-report-notes-filter.dto';
import { LandReportService } from './land-report.service';

@ApiTags('Land Reports (Site Feasibility & Town Guides)')
@Controller('land-reports')
export class LandReportController {
  constructor(private readonly landReportService: LandReportService) {}

  // Declared BEFORE :slugOrId so "/land-reports/notes" is never swallowed by dynamic param
  @Get('notes')
  @ApiOperation({
    summary: 'List field research notes with attached Land Report article summaries',
    description:
      'Returns the 5 curated field engineering notes with optional filtering by articleId or articleSlug.',
  })
  @ApiResponse({ status: 200, description: 'List of Land Report field notes' })
  async getNotes(@Query() filterDto: LandReportNotesFilterDto) {
    return this.landReportService.getNotes(filterDto);
  }

  @Get()
  @ApiOperation({
    summary: 'Filterable & sortable list of Land Report dispatches and Town Guides',
    description:
      'Supports filtering by kind (LAND_REPORT | TOWN_GUIDE), region, archive keyword search (q), and sorting by latest (sortOrderLatest DESC) or top_score (topScore DESC).',
  })
  @ApiResponse({ status: 200, description: 'List of Land Report & Town Guide articles' })
  async getArticles(@Query() filterDto: LandReportFilterDto) {
    return this.landReportService.getArticles(filterDto);
  }

  @Get(':slugOrId')
  @ApiOperation({
    summary: 'Detailed view of a Land Report or Town Guide by slug or UUID',
    description:
      'Resolves an article by either natural slug (e.g. lr-2026-11-ridge, tg-06-callicoon) or database UUID, returning full keyTakeaways, sections, and attached field notes.',
  })
  @ApiParam({
    name: 'slugOrId',
    description: 'Article slug or UUID',
    example: 'lr-2026-11-ridge',
  })
  @ApiResponse({ status: 200, description: 'Land Report article detail with sections and notes' })
  @ApiResponse({ status: 404, description: 'Land Report article not found' })
  async getArticleBySlugOrId(@Param('slugOrId') slugOrId: string, @Query() query: LocaleQueryDto) {
    return this.landReportService.getArticleBySlugOrId(slugOrId, query?.locale);
  }
}
