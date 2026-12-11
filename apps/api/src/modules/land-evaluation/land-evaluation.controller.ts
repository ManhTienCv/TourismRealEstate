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
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';
import { CompareEvaluationsDto, MyEvaluationsQueryDto } from './dto/compare-evaluations.dto';
import { EvaluateLandDto } from './dto/evaluate-land.dto';
import { ExtractSpatialFeaturesDto } from './dto/extract-spatial-features.dto';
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

  // Declared BEFORE :referenceCode so "/land-evaluations/model-benchmark" is never swallowed
  @Get('model-benchmark')
  @ApiOperation({
    summary: 'Retrieve 4-algorithm Spatial GroupKFold ML benchmark, GIS ablation & Top-3 scenario validation metrics',
    description:
      'Proxies GET /internal/v1/ml/metrics from FastAPI tie-ml-v2.0.0 with local artifact-cache fallback.',
  })
  @ApiResponse({ status: 200, description: 'Empirical ML benchmark metrics payload' })
  async getModelBenchmark() {
    return this.landEvaluationService.getModelBenchmark();
  }

  // Declared BEFORE :referenceCode so "/land-evaluations/mine" is never swallowed
  @Get('mine')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'List saved Land Suitability Evaluations owned by the authenticated user',
  })
  @ApiResponse({ status: 200, description: 'Paginated list of user-owned land evaluations' })
  @ApiResponse({ status: 401, description: 'Missing or invalid Bearer token' })
  async getMyEvaluations(
    @CurrentUser() user: JwtUserPayload,
    @Query() query: MyEvaluationsQueryDto
  ) {
    return this.landEvaluationService.getMyEvaluations(user.sub, query);
  }

  // Declared BEFORE :referenceCode so "/land-evaluations/compare" is never swallowed
  @Get('compare')
  @ApiOperation({
    summary: 'Compare 2 to 3 saved Land Suitability Evaluation reports side-by-side',
    description:
      'Accepts comma-separated reference codes in ?refs=REF1,REF2[,REF3], returns reports in requested order alongside computed best-in-category highlights.',
  })
  @ApiResponse({ status: 200, description: 'Ordered comparison reports and computed highlights' })
  @ApiResponse({ status: 400, description: 'Fewer than 2 or more than 3 unique reference codes' })
  @ApiResponse({ status: 404, description: 'One or more reference codes were not found' })
  async compareEvaluations(@Query() query: CompareEvaluationsDto) {
    return this.landEvaluationService.compareEvaluations(query.refs);
  }

  @Post('extract-spatial-features')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Extract GIS & spatial features directly via PostGIS (ST_IsValid, ST_Area, KNN <->, ST_DWithin Buffer, ST_Intersects)',
    description:
      'Accepts a GeoJSON Polygon boundary or a Point (latitude, longitude) and executes PostGIS spatial queries against gis_reference_features (GiST indexed) returning morphology, nearest road/water/tourism, 1km/3km amenity buffers, terrain zone interpolation, and postgisQueryMs.',
  })
  @ApiResponse({ status: 200, description: 'Extracted PostGIS spatial feature vector and neighbor details' })
  @ApiResponse({ status: 400, description: 'Invalid or self-intersecting GeoJSON polygon or missing coordinates' })
  async extractSpatialFeatures(@Body() dto: ExtractSpatialFeaturesDto) {
    return this.landEvaluationService.extractSpatialFeatures(dto);
  }

  @Post('evaluate')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Evaluate a rural parcel via PostGIS + tie-ml-v2.0.0 (LightGBM/XGBoost/RF + SHAP TreeExplainer)',
    description:
      'Accepts parcelCode, custom (latitude, longitude), or drawn boundaryGeoJson Polygon; runs PostGIS spatial extraction, scores suitability (0-100), computes signed Vietnamese SHAP explanations, recommends optimal Housing Solution + Top-3 StandardPlans, computes <5% variance Pro-Forma cost, and persists a shareable TIE-LSE-XXXXXX report.',
  })
  @ApiResponse({ status: 201, description: 'Saved ML land suitability evaluation, SHAP explanations & cost pro-forma' })
  @ApiResponse({ status: 400, description: 'Missing parcelCode/coordinates/boundaryGeoJson or invalid polygon geometry' })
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
  @ApiResponse({ status: 200, description: 'Full land evaluation report with GeoJSON parcel boundary and SHAP explanations' })
  @ApiResponse({ status: 404, description: 'Evaluation referenceCode not found' })
  async getByReferenceCode(@Param('referenceCode') referenceCode: string) {
    return this.landEvaluationService.getEvaluationByReferenceCode(referenceCode);
  }
}
