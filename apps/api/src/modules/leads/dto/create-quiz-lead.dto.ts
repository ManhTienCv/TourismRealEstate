import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateQuizLeadDto {
  @ApiProperty({
    description: 'Prospective client email address (automatically trimmed & lowercased)',
    example: 'client.quiz@tie.vn',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value
  )
  @IsEmail()
  @IsNotEmpty()
  @MaxLength(254)
  email: string;

  @ApiProperty({
    description: 'Prospective client full name',
    example: 'Minh Nguyen',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  fullName: string;

  @ApiPropertyOptional({
    description: 'Optional contact phone number',
    example: '+84901234567',
  })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;

  @ApiPropertyOptional({
    description: 'Target build location or region shared in the quiz',
    example: 'Callicoon, NY',
  })
  @IsOptional()
  @IsString()
  @MaxLength(250)
  locationText?: string;

  @ApiProperty({
    description: 'Key-value map of the 21 Onboarding Quiz question answers',
    example: {
      intended_use: 'Second Home',
      land_status: 'evaluating',
      target_budget: '$450K-$650K',
    },
  })
  @IsObject()
  @IsNotEmpty()
  answers: Record<string, unknown>;
}
