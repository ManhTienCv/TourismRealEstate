import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { LocaleQueryDto } from '../translation/dto/locale-query.dto';
import { DevelopmentsService } from './developments.service';
import { DevelopmentsFilterDto } from './dto/developments-filter.dto';

@ApiTags('Developments (Spatial Land Opportunities)')
@Controller('developments')
export class DevelopmentsController {
  constructor(private readonly developmentsService: DevelopmentsService) {}

  @Get()
  @ApiOperation({
    summary: 'List pre-vetted rural Development Opportunities with PostGIS spatial filters',
    description:
      'Returns the 14 curated rural development parcels with coordinates, category filter, optional pagination (page, limit), and PostGIS spatial queries via bbox=minLng,minLat,maxLng,maxLat or lat,lng,radiusKm (ST_DWithin geography with distanceKm). Heavy fields (pageModules, customHtml) are excluded from the list response.',
  })
  @ApiResponse({ status: 200, description: 'List or paginated payload of development parcels' })
  @ApiResponse({ status: 400, description: 'Invalid spatial bbox or radius query parameters' })
  async getDevelopments(@Query() filterDto: DevelopmentsFilterDto) {
    return this.developmentsService.getDevelopments(filterDto);
  }

  @Get(':slug')
  @ApiOperation({
    summary: 'Detailed view of a Development Opportunity by slug with PostGIS nearest parcels',
    description:
      'Returns full development parcel details including tabbedNav, pageModules, isCustomHtml/customHtml, linked StandardPlan & HousingSolution, and up to 3 nearest development parcels computed via PostGIS ST_Distance.',
  })
  @ApiParam({
    name: 'slug',
    description: 'Development parcel slug (e.g. barbara-drive, canoe-hill, apple-tree-close)',
    example: 'barbara-drive',
  })
  @ApiResponse({ status: 200, description: 'Development opportunity detail with nearbyDevelopments' })
  @ApiResponse({ status: 404, description: 'Development opportunity not found' })
  async getDevelopmentBySlug(@Param('slug') slug: string, @Query() query: LocaleQueryDto) {
    return this.developmentsService.getDevelopmentBySlug(slug, query?.locale);
  }
}
