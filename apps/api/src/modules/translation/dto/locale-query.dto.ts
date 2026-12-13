import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional } from 'class-validator';

export class LocaleQueryDto {
  @ApiPropertyOptional({
    description: 'Optional target locale for on-demand 2-way translation (vi | en)',
    enum: ['vi', 'en'],
    example: 'vi',
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() ? value.trim().toLowerCase() : undefined
  )
  @IsIn(['vi', 'en'])
  locale?: 'vi' | 'en';
}
