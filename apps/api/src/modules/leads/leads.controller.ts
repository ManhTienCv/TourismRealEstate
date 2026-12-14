import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtUserPayload } from '../auth/auth.constants';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';
import { LocaleQueryDto } from '../translation/dto/locale-query.dto';
import { CreateContactLeadDto } from './dto/create-contact-lead.dto';
import { CreateNewsletterLeadDto } from './dto/create-newsletter-lead.dto';
import { CreateQuizLeadDto } from './dto/create-quiz-lead.dto';
import { MyLeadsQueryDto } from './dto/my-leads-query.dto';
import { LeadsService } from './leads.service';

@ApiTags('Leads (Onboarding Quiz, Contact & Newsletter)')
@Controller('leads')
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  @Get('mine')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'List authenticated client quiz & contact inquiries with synced CRM status',
    description:
      'Matches submissions by userId OR case-insensitive email so guests who registered after completing /get-started immediately see their profile. Excludes internal adminNotes.',
  })
  @ApiResponse({ status: 200, description: 'Paginated client lead submissions' })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  async getMyLeads(
    @CurrentUser() user: JwtUserPayload,
    @Query() query: MyLeadsQueryDto
  ) {
    return this.leadsService.getMyLeads(user, query);
  }

  @Get('quiz/:referenceCode/briefing')
  @ApiOperation({
    summary: 'Get personalized AI/GIS Smart Briefing for a submitted Onboarding Quiz',
    description:
      'Returns non-PII structured preferences, top 2-3 matching PostGIS land parcels (with Vietnam fallback), top 2 recommended StandardPlans, and 2 real Vietnamese reference projects. Never returns email, phone, fullName, or adminNotes.',
  })
  @ApiResponse({ status: 200, description: 'Personalized Smart Briefing payload' })
  @ApiResponse({ status: 404, description: 'Quiz reference code not found' })
  async getQuizBriefing(
    @Param('referenceCode') referenceCode: string,
    @Query() query: LocaleQueryDto
  ) {
    return this.leadsService.getQuizBriefing(referenceCode, query.locale);
  }

  @Post('quiz')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Submit Onboarding Quiz answers into lead_submissions',
    description:
      'Stores the 21-question Onboarding Quiz payload as LeadSubmissionType.QUIZ and issues a TIE-QUIZ-XXXXXX reference code. Automatically links userId when Bearer token is provided.',
  })
  @ApiResponse({ status: 201, description: 'Quiz submission recorded with referenceCode' })
  @ApiResponse({ status: 400, description: 'Validation error on email, name, or answers payload' })
  async submitQuiz(
    @Body() dto: CreateQuizLeadDto,
    @CurrentUser() user?: JwtUserPayload | null
  ) {
    return this.leadsService.submitQuizLead(dto, user?.sub);
  }

  @Post('contact')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Submit Contact & Partnership inquiry into lead_submissions',
    description:
      'Accepts both fullName and name fields along with partnershipType (Realtor, Contractor, Landowner, Developer) and message. Automatically links userId when Bearer token is provided.',
  })
  @ApiResponse({ status: 201, description: 'Contact inquiry recorded with referenceCode' })
  @ApiResponse({ status: 400, description: 'Validation error on contact payload' })
  async submitContact(
    @Body() dto: CreateContactLeadDto,
    @CurrentUser() user?: JwtUserPayload | null
  ) {
    return this.leadsService.submitContactLead(dto, user?.sub);
  }

  @Post('newsletter')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Idempotent newsletter subscription for Land Report & TIE Guides',
    description:
      'Normalizes email to lowercase and prevents duplicate rows: returns alreadySubscribed=false on first subscription and alreadySubscribed=true on repeat calls.',
  })
  @ApiResponse({ status: 200, description: 'Subscription confirmed (idempotent)' })
  @ApiResponse({ status: 400, description: 'Invalid email or non-whitelisted fields' })
  async subscribeNewsletter(@Body() dto: CreateNewsletterLeadDto) {
    return this.leadsService.subscribeNewsletter(dto);
  }
}
