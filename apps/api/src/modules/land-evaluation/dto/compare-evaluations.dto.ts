import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { TransformOptionalNumberQuery } from '../../../common/dto-transforms.util';

export class CompareEvaluationsDto {
  @ApiProperty({
    description:
      'Comma-separated list of 2 to 3 unique TIE-LSE reference codes to compare side-by-side',
    example: 'TIE-LSE-AAA111,TIE-LSE-BBB222',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Query parameter "refs" is required (2 to 3 reference codes).' })
  @MaxLength(160)
  refs: string;
}

export class MyEvaluationsQueryDto {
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
