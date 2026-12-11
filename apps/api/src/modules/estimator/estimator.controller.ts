import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiPropertyOptional,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { TransformOptionalNumberQuery } from '../../common/dto-transforms.util';
import { JwtUserPayload } from '../auth/auth.constants';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';
import { EstimatorService } from './estimator.service';
import { CalculateEstimateDto } from './dto/calculate-estimate.dto';
import { SubmitEstimateDto } from './dto/submit-estimate.dto';

export class MyEstimatesQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @TransformOptionalNumberQuery()
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 50 })
  @IsOptional()
  @TransformOptionalNumberQuery()
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}

@ApiTags('Estimator (Pro-Forma Calculation & Configuration Engine)')
@Controller('estimator')
export class EstimatorController {
  constructor(private readonly estimatorService: EstimatorService) {}

  @Get('mine')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'List saved Pro-Forma project estimates owned by the authenticated user',
  })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of user-owned project estimates',
  })
  @ApiResponse({ status: 401, description: 'Missing or invalid Bearer token' })
  async getMyEstimates(
    @CurrentUser() user: JwtUserPayload,
    @Query() query: MyEstimatesQueryDto
  ) {
    return this.estimatorService.getMyEstimates(user.sub, query);
  }

  @Post('calculate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Stateless real-time Pro-Forma cost calculation',
    description:
      'Calculates an itemized construction pro-forma (Hard Cost, Site Civil Cost, Soft Cost, 5% Contingency Buffer, and Total Cost per sqft) based on standardPlanId, terrain, finish tier, cladding choice, and structural addons.',
  })
  @ApiResponse({
    status: 200,
    description: 'Computed itemized pro-forma cost breakdown and estimated timeline weeks',
  })
  async calculate(@Body() dto: CalculateEstimateDto) {
    return this.estimatorService.calculateProForma(dto);
  }

  @Post('submit')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Save configuration to PostgreSQL JSONB and generate structured project brief',
    description:
      'Persists custom configuration specs and itemized pro-forma breakdown into the project_estimates table (utilizing PostgreSQL JSONB fields), issuing a unique reference code and optionally attaching authenticated userId.',
  })
  @ApiResponse({
    status: 201,
    description: 'Estimate successfully saved with generated reference code and project brief',
  })
  async submit(
    @Body() dto: SubmitEstimateDto,
    @CurrentUser() user?: JwtUserPayload | null
  ) {
    return this.estimatorService.submitEstimate(dto, user?.sub);
  }
}
