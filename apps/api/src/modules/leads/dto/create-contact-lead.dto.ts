import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class CreateContactLeadDto {
  @ApiPropertyOptional({
    description: 'Sender full name (preferred field)',
    example: 'Alex Rivera',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @ValidateIf((o: CreateContactLeadDto) => !o.name)
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  fullName?: string;

  @ApiPropertyOptional({
    description: 'Sender name alias (compatible with ContactPage form payload)',
    example: 'Alex Rivera',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @ValidateIf((o: CreateContactLeadDto) => !o.fullName)
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  name?: string;

  @ApiProperty({
    description: 'Sender email address (trimmed & lowercased)',
    example: 'alex.partner@tie.vn',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value
  )
  @IsEmail()
  @IsNotEmpty()
  @MaxLength(254)
  email: string;

  @ApiPropertyOptional({
    description: 'Optional sender phone number',
    example: '+15559876543',
  })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;

  @ApiPropertyOptional({
    description: 'Optional partnership category (Realtor, Contractor, Landowner, Developer)',
    example: 'Landowner',
  })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  partnershipType?: string;

  @ApiProperty({
    description: 'Inquiry or partnership message body',
    example: 'We own a 12-acre parcel in Sullivan County and would like to discuss a TIE development partnership.',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  message: string;

  @ApiPropertyOptional({
    description: 'Optional additional dynamic form fields from ContactPage',
    example: { company: 'Catskills Acreage Co.' },
  })
  @IsOptional()
  @IsObject()
  fields?: Record<string, unknown>;
}
