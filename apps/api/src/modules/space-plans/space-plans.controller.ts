import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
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
import { CreateSpacePlanDto } from './dto/create-space-plan.dto';
import { UpdateSpacePlanDto } from './dto/update-space-plan.dto';
import { SpacePlansService } from './space-plans.service';

@ApiTags('Space Plans (Authenticated Floorplan & PostGIS Site Configurator)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('space-plans')
export class SpacePlansController {
  constructor(private readonly spacePlansService: SpacePlansService) {}

  @Get()
  @ApiOperation({
    summary: 'List all saved Space Plans owned by the authenticated user',
  })
  @ApiResponse({ status: 200, description: 'List of user-owned Space Plans' })
  @ApiResponse({ status: 401, description: 'Missing or invalid Bearer token' })
  async listMySpacePlans(@CurrentUser() user: JwtUserPayload) {
    return this.spacePlansService.listForUser(user.sub);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a new Space Plan with server-computed pricing and optional PostGIS geom',
    description:
      'Computes computedSqft, estimatedCostLow, and estimatedCostHigh server-side from StandardPlan & selectedAddons, and populates PostGIS Point(4326) geom when (latitude, longitude) are provided.',
  })
  @ApiResponse({ status: 201, description: 'Created Space Plan' })
  @ApiResponse({ status: 400, description: 'Validation error or unpaired coordinates' })
  @ApiResponse({ status: 401, description: 'Missing or invalid Bearer token' })
  async createSpacePlan(
    @CurrentUser() user: JwtUserPayload,
    @Body() dto: CreateSpacePlanDto
  ) {
    return this.spacePlansService.createForUser(user.sub, dto);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Retrieve a specific Space Plan by UUID (strictly owner-checked)',
  })
  @ApiParam({ name: 'id', description: 'Space Plan UUID' })
  @ApiResponse({ status: 200, description: 'Space Plan detail' })
  @ApiResponse({ status: 403, description: 'Forbidden — owned by another user' })
  @ApiResponse({ status: 404, description: 'Space Plan not found' })
  async getSpacePlanById(
    @CurrentUser() user: JwtUserPayload,
    @Param('id', new ParseUUIDPipe()) id: string
  ) {
    return this.spacePlansService.getByIdForUser(user.sub, id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update a Space Plan, recomputing area/cost and syncing PostGIS geom',
  })
  @ApiParam({ name: 'id', description: 'Space Plan UUID' })
  @ApiResponse({ status: 200, description: 'Updated Space Plan' })
  @ApiResponse({ status: 403, description: 'Forbidden — owned by another user' })
  @ApiResponse({ status: 404, description: 'Space Plan not found' })
  async updateSpacePlan(
    @CurrentUser() user: JwtUserPayload,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateSpacePlanDto
  ) {
    return this.spacePlansService.updateForUser(user.sub, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Delete a Space Plan owned by the authenticated user',
  })
  @ApiParam({ name: 'id', description: 'Space Plan UUID' })
  @ApiResponse({ status: 200, description: 'Deleted confirmation { deleted: true, id }' })
  @ApiResponse({ status: 403, description: 'Forbidden — owned by another user' })
  @ApiResponse({ status: 404, description: 'Space Plan not found' })
  async deleteSpacePlan(
    @CurrentUser() user: JwtUserPayload,
    @Param('id', new ParseUUIDPipe()) id: string
  ) {
    return this.spacePlansService.deleteForUser(user.sub, id);
  }
}
