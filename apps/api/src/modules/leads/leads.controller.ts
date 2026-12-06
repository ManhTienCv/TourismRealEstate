import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CreateContactLeadDto } from './dto/create-contact-lead.dto';
import { CreateNewsletterLeadDto } from './dto/create-newsletter-lead.dto';
import { CreateQuizLeadDto } from './dto/create-quiz-lead.dto';
import { LeadsService } from './leads.service';

@ApiTags('Leads (Onboarding Quiz, Contact & Newsletter)')
@Controller('leads')
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  @Post('quiz')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Submit Onboarding Quiz answers into lead_submissions',
    description:
      'Stores the 21-question Onboarding Quiz payload as LeadSubmissionType.QUIZ and issues a TIE-QUIZ-XXXXXX reference code.',
  })
  @ApiResponse({ status: 201, description: 'Quiz submission recorded with referenceCode' })
  @ApiResponse({ status: 400, description: 'Validation error on email, name, or answers payload' })
  async submitQuiz(@Body() dto: CreateQuizLeadDto) {
    return this.leadsService.submitQuizLead(dto);
  }

  @Post('contact')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Submit Contact & Partnership inquiry into lead_submissions',
    description:
      'Accepts both fullName and name fields along with partnershipType (Realtor, Contractor, Landowner, Developer) and message.',
  })
  @ApiResponse({ status: 201, description: 'Contact inquiry recorded with referenceCode' })
  @ApiResponse({ status: 400, description: 'Validation error on contact payload' })
  async submitContact(@Body() dto: CreateContactLeadDto) {
    return this.leadsService.submitContactLead(dto);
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
