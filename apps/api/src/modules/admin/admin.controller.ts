import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { AdminTranslationsService } from './admin-translations.service';
import { AdminService } from './admin.service';
import {
  AdminEstimatesExportQueryDto,
  AdminEstimatesQueryDto,
  AdminEvaluationsQueryDto,
  AdminLeadsExportQueryDto,
  AdminLeadsQueryDto,
  AdminParcelsQueryDto,
} from './dto/admin-query.dto';
import {
  AdminTranslationsQueryDto,
  TriggerAdminTranslationDto,
  UpdateAdminTranslationDto,
} from './dto/admin-translation.dto';
import { CreateAdminParcelDto } from './dto/create-admin-parcel.dto';
import { UpdateAdminLeadDto } from './dto/update-admin-lead.dto';
import { UpdateAdminParcelDto } from './dto/update-admin-parcel.dto';

@ApiTags('Admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly adminTranslationsService: AdminTranslationsService
  ) {}

  @Get('overview')
  @ApiOperation({
    summary: 'Get admin KPI overview, regional suitability stats, recent activity, and live healthchecks',
  })
  async getOverview() {
    return this.adminService.getOverview();
  }

  @Get('leads')
  @ApiOperation({ summary: 'List lead submissions with filtering and pagination' })
  async getLeads(@Query() query: AdminLeadsQueryDto) {
    return this.adminService.getLeads(query);
  }

  @Get('leads/export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="tie-leads.csv"')
  @ApiOperation({ summary: 'Export filtered lead submissions as formula-safe UTF-8 CSV' })
  async exportLeads(@Query() query: AdminLeadsExportQueryDto): Promise<StreamableFile> {
    const buffer = await this.adminService.exportLeadsCsv(query);
    return new StreamableFile(buffer);
  }

  @Patch('leads/:id')
  @ApiOperation({ summary: 'Update lead CRM processing status, advisor notes, and assignee' })
  async updateLead(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAdminLeadDto
  ) {
    return this.adminService.updateLead(id, dto);
  }

  @Get('estimates')
  @ApiOperation({ summary: 'List project cost estimates with filtering and pagination' })
  async getEstimates(@Query() query: AdminEstimatesQueryDto) {
    return this.adminService.getEstimates(query);
  }

  @Get('estimates/export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="tie-estimates.csv"')
  @ApiOperation({ summary: 'Export filtered project estimates as formula-safe UTF-8 CSV' })
  async exportEstimates(
    @Query() query: AdminEstimatesExportQueryDto
  ): Promise<StreamableFile> {
    const buffer = await this.adminService.exportEstimatesCsv(query);
    return new StreamableFile(buffer);
  }

  @Get('evaluations')
  @ApiOperation({ summary: 'List AI & GIS land suitability evaluation history' })
  async getEvaluations(@Query() query: AdminEvaluationsQueryDto) {
    return this.adminService.getEvaluations(query);
  }

  @Get('parcels')
  @ApiOperation({ summary: 'List land parcels with PostGIS Polygon boundaries and evaluation counts' })
  async getParcels(@Query() query: AdminParcelsQueryDto) {
    return this.adminService.getParcels(query);
  }

  @Post('parcels')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new curated land parcel with PostGIS Point & Polygon sync' })
  async createParcel(@Body() dto: CreateAdminParcelDto) {
    return this.adminService.createParcel(dto);
  }

  @Patch('parcels/:id')
  @ApiOperation({ summary: 'Update an existing land parcel and resync PostGIS geometry atomically' })
  async updateParcel(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAdminParcelDto
  ) {
    return this.adminService.updateParcel(id, dto);
  }

  @Delete('parcels/:id')
  @ApiOperation({ summary: 'Delete an unreferenced land parcel inside a transaction' })
  async deleteParcel(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.deleteParcel(id);
  }

  @Get('translations')
  @ApiOperation({
    summary: 'List content translations with lean metadata, summary counts, and pagination',
  })
  async getTranslations(@Query() query: AdminTranslationsQueryDto) {
    return this.adminTranslationsService.listTranslations(query);
  }

  @Get('translations/candidates')
  @ApiOperation({
    summary: 'List portfolio projects with current VI/EN translation coverage for admin selector',
  })
  async getTranslationCandidates() {
    return this.adminTranslationsService.listCandidates();
  }

  @Get('translations/:id')
  @ApiOperation({
    summary: 'Get a single translation record paired 1-to-1 with source strings for manual editing',
  })
  async getTranslationById(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminTranslationsService.getTranslationById(id);
  }

  @Post('translations/translate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Trigger 2-way VI <-> EN auto translation for a portfolio project via TranslationModule',
  })
  async triggerTranslation(@Body() dto: TriggerAdminTranslationDto) {
    return this.adminTranslationsService.triggerTranslation(dto);
  }

  @Patch('translations/:id')
  @ApiOperation({
    summary: 'Manually edit translated strings/metadata (preserving media & links) and toggle isVerified',
  })
  async updateTranslation(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAdminTranslationDto
  ) {
    return this.adminTranslationsService.updateTranslation(id, dto);
  }

  @Delete('translations/:id')
  @ApiOperation({ summary: 'Delete a cached translation record inside a transaction' })
  async deleteTranslation(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminTranslationsService.deleteTranslation(id);
  }
}
