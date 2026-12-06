import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LandStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { CustomConfigDto } from './custom-config.dto';

export class SubmitEstimateDto {
  @ApiProperty({
    description: 'Prospective client full name',
    example: 'Elena Vance',
  })
  @IsString()
  @IsNotEmpty()
  clientName: string;

  @ApiProperty({
    description: 'Prospective client contact email',
    example: 'elena.vance@example.com',
  })
  @IsEmail()
  @IsNotEmpty()
  clientEmail: string;

  @ApiPropertyOptional({
    description: 'Optional client phone number',
    example: '+15551234567',
  })
  @IsOptional()
  @IsString()
  clientPhone?: string;

  @ApiPropertyOptional({
    description: 'Housing Solution slug sent by @tie/web (e.g. second-home)',
    example: 'second-home',
  })
  @ValidateIf((o: SubmitEstimateDto) => !o.housingSolutionId)
  @IsString()
  @IsNotEmpty()
  housingSolutionSlug?: string;

  @ApiPropertyOptional({
    description: 'UUID or slug of the Housing Solution (legacy alias)',
    example: 'second-home',
  })
  @ValidateIf((o: SubmitEstimateDto) => !o.housingSolutionSlug)
  @IsString()
  @IsNotEmpty()
  housingSolutionId?: string;

  @ApiPropertyOptional({
    description: 'Standard Plan slug sent by @tie/web (e.g. medium-bar, dogtrot)',
    example: 'medium-bar',
  })
  @ValidateIf((o: SubmitEstimateDto) => !o.standardPlanId)
  @IsString()
  @IsNotEmpty()
  standardPlanSlug?: string;

  @ApiPropertyOptional({
    description: 'UUID or slug of the Standard Plan (legacy alias)',
    example: 'dogtrot',
  })
  @ValidateIf((o: SubmitEstimateDto) => !o.standardPlanSlug)
  @IsString()
  @IsNotEmpty()
  standardPlanId?: string;

  @ApiProperty({
    description: 'Client property land acquisition status',
    enum: LandStatus,
    example: LandStatus.owned,
  })
  @IsEnum(LandStatus)
  @IsNotEmpty()
  landStatus: LandStatus;

  @ApiProperty({
    description: 'Custom architectural configuration parameters',
    type: CustomConfigDto,
  })
  @IsObject()
  @ValidateNested()
  @Type(() => CustomConfigDto)
  customConfig: CustomConfigDto;
}
