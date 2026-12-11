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
import { AdminService } from './admin.service';
import {
  AdminEstimatesExportQueryDto,
  AdminEstimatesQueryDto,
  AdminEvaluationsQueryDto,
  AdminLeadsExportQueryDto,
  AdminLeadsQueryDto,
  AdminParcelsQueryDto,
} from './dto/admin-query.dto';
import { CreateAdminParcelDto } from './dto/create-admin-parcel.dto';
import { UpdateAdminParcelDto } from './dto/update-admin-parcel.dto';

@ApiTags('Admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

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
}
