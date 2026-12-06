import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsObject,
  IsString,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { CustomConfigDto } from './custom-config.dto';

export class CalculateEstimateDto {
  @ApiPropertyOptional({
    description: 'Unique slug of the Standard Plan used by @tie/web (e.g. dogtrot, medium-bar)',
    example: 'medium-bar',
  })
  @ValidateIf((o: CalculateEstimateDto) => !o.standardPlanId)
  @IsString()
  @IsNotEmpty()
  standardPlanSlug?: string;

  @ApiPropertyOptional({
    description: 'UUID or slug of the Standard Plan (legacy alias)',
    example: 'dogtrot',
  })
  @ValidateIf((o: CalculateEstimateDto) => !o.standardPlanSlug)
  @IsString()
  @IsNotEmpty()
  standardPlanId?: string;

  @ApiProperty({
    description: 'Custom architectural configuration parameters',
    type: CustomConfigDto,
  })
  @IsObject()
  @ValidateNested()
  @Type(() => CustomConfigDto)
  customConfig: CustomConfigDto;
}
