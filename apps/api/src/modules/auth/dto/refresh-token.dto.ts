import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class RefreshTokenDto {
  @ApiProperty({
    description: 'Valid JWT refresh token issued at login, register, or previous refresh',
  })
  @IsString()
  @IsNotEmpty()
  refreshToken: string;
}
