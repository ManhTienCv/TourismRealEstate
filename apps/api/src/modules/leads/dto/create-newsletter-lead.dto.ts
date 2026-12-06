import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateNewsletterLeadDto {
  @ApiProperty({
    description: 'Subscriber email address (trimmed & lowercased)',
    example: 'reader@tie.vn',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value
  )
  @IsEmail()
  @IsNotEmpty()
  @MaxLength(254)
  email: string;

  @ApiPropertyOptional({
    description: 'Originating page path where subscription occurred (e.g. /land-report, /footer)',
    example: '/land-report',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  sourcePage?: string;
}
