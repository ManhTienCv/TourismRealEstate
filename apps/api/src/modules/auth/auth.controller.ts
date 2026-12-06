import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtUserPayload } from './auth.constants';
import { AuthService } from './auth.service';
import { CurrentUser } from './current-user.decorator';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtAuthGuard } from './jwt-auth.guard';

@ApiTags('Auth (JWT Authentication & Session Rotation)')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Register a new client account and auto-link prior LeadSubmissions',
    description:
      'Normalizes email, hashes password with scrypt, links prior anonymous quiz/contact leads matching the email, and issues access + refresh tokens.',
  })
  @ApiResponse({ status: 201, description: 'User registered with accessToken and refreshToken' })
  @ApiResponse({ status: 409, description: 'Account email already exists' })
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Authenticate user with email & password and issue JWT pair',
  })
  @ApiResponse({ status: 200, description: 'Authenticated user with accessToken and refreshToken' })
  @ApiResponse({ status: 401, description: 'Invalid email or password' })
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Rotate JWT refresh token and issue a fresh token pair',
    description:
      'Verifies refreshToken signature and SHA-256 hash against database, rotates refreshTokenHash immediately (invalidating previous token), and returns new tokens.',
  })
  @ApiResponse({ status: 200, description: 'Rotated accessToken and refreshToken' })
  @ApiResponse({ status: 401, description: 'Invalid, expired, or already-rotated refreshToken' })
  async refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Retrieve current authenticated user profile and saved item counts',
  })
  @ApiResponse({ status: 200, description: 'Current user profile and activity stats' })
  @ApiResponse({ status: 401, description: 'Missing or invalid Bearer accessToken' })
  async getMe(@CurrentUser() user: JwtUserPayload) {
    return this.authService.getMe(user.sub);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Revoke active refresh token session for current user',
  })
  @ApiResponse({ status: 200, description: 'Session logged out and refreshTokenHash cleared' })
  @ApiResponse({ status: 401, description: 'Missing or invalid Bearer accessToken' })
  async logout(@CurrentUser() user: JwtUserPayload) {
    return this.authService.logout(user.sub);
  }
}
