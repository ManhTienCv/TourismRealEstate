import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CatalogService } from './catalog.service';
import { PortfolioDetailQueryDto } from './dto/portfolio-detail-query.dto';
import { PortfolioFilterDto } from './dto/portfolio-filter.dto';
import { StandardsFilterDto } from './dto/standards-filter.dto';

@ApiTags('Catalog (Solutions, Standards & Spatial Portfolio)')
@Controller()
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get('solutions')
  @ApiOperation({
    summary: 'List all 8 Housing Solutions with linked Standard Plans',
    description:
      'Retrieves the 8 foundational buyer use-case solutions (Starter, Forever, Second, Hybrid, ADU, Investment, Micro-Hospitality, Multi-Gen Compound) normalized to @tie/shared HousingSolution shape.',
  })
  @ApiResponse({ status: 200, description: 'List of housing solutions' })
  async getSolutions() {
    return this.catalogService.getSolutions();
  }

  @Get('solutions/:slug')
  @ApiOperation({
    summary: 'Detailed view of a Housing Solution by slug',
    description:
      'Retrieves a single Housing Solution along with its compatible Standard Plans.',
  })
  @ApiParam({
    name: 'slug',
    description: 'Housing solution slug (e.g. starter-home, second-home, adu)',
    example: 'starter-home',
  })
  @ApiResponse({ status: 200, description: 'Housing Solution detail' })
  @ApiResponse({ status: 404, description: 'Housing Solution not found' })
  async getSolutionBySlug(@Param('slug') slug: string) {
    return this.catalogService.getSolutionBySlug(slug);
  }

  @Get('standards')
  @ApiOperation({
    summary: 'Filterable list of Standard Plans (TIE Standards)',
    description:
      'Returns the 8 modular base architectural designs (ADU, Small Bar, Medium Bar, Big Bar, Dogtrot, Small L, Big L, Village) normalized to @tie/shared StandardPlan shape.',
  })
  @ApiResponse({ status: 200, description: 'Filtered list of architectural standard plans' })
  async getStandards(@Query() filterDto: StandardsFilterDto) {
    return this.catalogService.getStandards(filterDto);
  }

  @Get('standards/:slug')
  @ApiOperation({
    summary: 'Detailed view of a Standard Plan by slug',
    description:
      'Fetches complete architectural specs, compatible Housing Solutions, and realized Portfolio Projects built from this standard.',
  })
  @ApiParam({
    name: 'slug',
    description: 'Plan slug (e.g. adu, small-bar, medium-bar, dogtrot, big-l)',
    example: 'medium-bar',
  })
  @ApiResponse({ status: 200, description: 'Standard Plan detail' })
  @ApiResponse({ status: 404, description: 'Standard Plan not found' })
  async getStandardBySlug(@Param('slug') slug: string) {
    return this.catalogService.getStandardBySlug(slug);
  }

  @Get('portfolio')
  @ApiOperation({
    summary: 'Filterable & Geo-Spatial list of Portfolio Projects (PostGIS)',
    description:
      'Supports attribute filters (country=VN|US|ALL, regionCode, solution, standard, bedrooms, bathrooms, area, status, includeHidden), default priority ordering (sortOrder ASC, createdAt DESC so Vietnam projects appear first), optional pagination (page, limit -> { items, meta }), and PostGIS spatial queries via bbox=minLng,minLat,maxLng,maxLat (ST_MakeEnvelope + ST_Intersects) or lat,lng,radiusKm (ST_DWithin geography with distanceKm). When page and limit are omitted, returns a flat array compatible with @tie/web apiClient.',
  })
  @ApiResponse({ status: 200, description: 'List or paginated payload of portfolio projects' })
  @ApiResponse({ status: 400, description: 'Invalid spatial bbox or radius query parameters' })
  async getPortfolio(@Query() filterDto: PortfolioFilterDto) {
    return this.catalogService.getPortfolio(filterDto);
  }

  @Get('portfolio/:slug')
  @ApiOperation({
    summary: 'Detailed view of a Portfolio Project by slug with PostGIS nearest neighbors & optional locale',
    description:
      'Returns full project metadata, Sanity/TIE pageModules content blocks (optionally localized via ?locale=vi|en through PostgreSQL content_translations cache and TranslationModule), coordinates, and up to 3 nearest portfolio builds computed via PostGIS ST_Distance.',
  })
  @ApiParam({
    name: 'slug',
    description: 'Portfolio project slug (e.g. dalewood-road, medicine-bow-road)',
    example: 'dalewood-road',
  })
  @ApiResponse({ status: 200, description: 'Portfolio project detail with nearbyProjects' })
  @ApiResponse({ status: 400, description: 'Invalid locale query parameter' })
  @ApiResponse({ status: 404, description: 'Portfolio project not found' })
  async getPortfolioBySlug(
    @Param('slug') slug: string,
    @Query() query?: PortfolioDetailQueryDto
  ) {
    return this.catalogService.getPortfolioBySlug(slug, query?.locale);
  }
}
