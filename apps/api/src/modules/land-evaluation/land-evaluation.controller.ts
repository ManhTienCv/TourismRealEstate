import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtUserPayload } from '../auth/auth.constants';
import { CurrentUser } from '../auth/current-user.decorator';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';
import { EvaluateLandDto } from './dto/evaluate-land.dto';
import { LandParcelsFilterDto } from './dto/land-parcels-filter.dto';
import { LandEvaluationService } from './land-evaluation.service';

@ApiTags('Land Evaluations (PostGIS GIS Picker & Machine Learning Engine)')
@Controller('land-evaluations')
export class LandEvaluationController {
  constructor(private readonly landEvaluationService: LandEvaluationService) {}

  // Declared BEFORE :referenceCode so "/land-evaluations/parcels" is never swallowed
  @Get('parcels')
  @ApiOperation({
    summary: 'List digitized rural GIS Land Parcels with PostGIS bbox/radius & GeoJSON boundaries',
    description:
      'Supports filtering by regionCode (VN-BAVI, VN-DALAT, US-CATSKILLS...), minAreaM2, maxSlopeDeg, optional pagination, and PostGIS spatial queries (bbox, lat/lng/radiusKm) returning boundaryGeoJson polygons.',
  })
  @ApiResponse({ status: 200, description: 'List or paginated payload of GIS land parcels' })
  @ApiResponse({ status: 400, description: 'Invalid spatial bbox or radius query parameters' })
  async getParcels(@Query() filterDto: LandParcelsFilterDto) {
    return this.landEvaluationService.getParcels(filterDto);
  }

  @Post('evaluate')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Evaluate a rural parcel via PostGIS + Random Forest / GBR ML Engine',
    description:
      'Extracts DEM/Sentinel-2/OSM spatial features via PostGIS, scores suitability (0-100), ranks Top-3 StandardPlans, computes <5% variance Pro-Forma build cost, and saves a shareable TIE-LSE-XXXXXX report.',
  })
  @ApiResponse({ status: 201, description: 'Saved ML land suitability evaluation & cost pro-forma' })
  @ApiResponse({ status: 400, description: 'Missing both parcelCode and valid (latitude, longitude)' })
  @ApiResponse({ status: 404, description: 'Specified parcelCode not found' })
  async evaluateLand(
    @Body() dto: EvaluateLandDto,
    @CurrentUser() user?: JwtUserPayload | null
  ) {
    return this.landEvaluationService.evaluateLand(dto, user?.sub);
  }

  @Get(':referenceCode')
  @ApiOperation({
    summary: 'Retrieve a saved Land Suitability Evaluation report by referenceCode',
  })
  @ApiParam({
    name: 'referenceCode',
    description: 'Evaluation reference code (e.g. TIE-LSE-A1B2C3)',
    example: 'TIE-LSE-A1B2C3',
  })
  @ApiResponse({ status: 200, description: 'Full land evaluation report with GeoJSON parcel boundary' })
  @ApiResponse({ status: 404, description: 'Evaluation referenceCode not found' })
  async getByReferenceCode(@Param('referenceCode') referenceCode: string) {
    return this.landEvaluationService.getEvaluationByReferenceCode(referenceCode);
  }
}
