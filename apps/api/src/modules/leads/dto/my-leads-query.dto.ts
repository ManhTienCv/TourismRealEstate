import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { TransformOptionalNumberQuery } from '../../../common/dto-transforms.util';

export class MyLeadsQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @TransformOptionalNumberQuery()
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 50 })
  @TransformOptionalNumberQuery()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}
