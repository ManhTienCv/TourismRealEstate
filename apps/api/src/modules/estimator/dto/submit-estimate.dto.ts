import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LandStatus } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { CustomConfigDto } from './custom-config.dto';

export class SubmitEstimateDto {
  @ApiProperty({
    description: 'Prospective client full name',
    example: 'Elena Vance',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  clientName: string;

  @ApiProperty({
    description: 'Prospective client contact email',
    example: 'elena.vance@example.com',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value
  )
  @IsEmail()
  @IsNotEmpty()
  @MaxLength(254)
  clientEmail: string;

  @ApiPropertyOptional({
    description: 'Optional client phone number',
    example: '+15551234567',
  })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(40)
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
