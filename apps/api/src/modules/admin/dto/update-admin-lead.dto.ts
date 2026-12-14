import { ApiPropertyOptional } from '@nestjs/swagger';
import { LeadStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateAdminLeadDto {
  @ApiPropertyOptional({ enum: LeadStatus, description: 'Mini-CRM processing status' })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === ''
      ? undefined
      : typeof value === 'string'
        ? value.trim().toUpperCase()
        : value
  )
  @IsEnum(LeadStatus)
  status?: LeadStatus;

  @ApiPropertyOptional({
    description: 'Internal advisor notes (never exposed to public briefing or client endpoints)',
    maxLength: 2000,
    nullable: true,
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === null) return null;
    if (typeof value === 'string') {
      const trimmed = value.trim();
      return trimmed === '' ? null : trimmed;
    }
    return value;
  })
  @IsString()
  @MaxLength(2000)
  adminNotes?: string | null;

  @ApiPropertyOptional({
    description: 'Assigned architect or advisor name',
    maxLength: 120,
    nullable: true,
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === null) return null;
    if (typeof value === 'string') {
      const trimmed = value.trim();
      return trimmed === '' ? null : trimmed;
    }
    return value;
  })
  @IsString()
  @MaxLength(120)
  assignedTo?: string | null;
}
