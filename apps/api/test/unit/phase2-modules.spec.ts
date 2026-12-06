import 'reflect-metadata';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { LandReportKind } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { DevelopmentsService } from '../../src/modules/developments/developments.service';
import { GuidesFilterDto } from '../../src/modules/guides/dto/guides-filter.dto';
import { GuidesService } from '../../src/modules/guides/guides.service';
import {
  LandReportFilterDto,
  LandReportSortOption,
} from '../../src/modules/land-report/dto/land-report-filter.dto';
import { LandReportService } from '../../src/modules/land-report/land-report.service';
import { CreateContactLeadDto } from '../../src/modules/leads/dto/create-contact-lead.dto';
import { CreateQuizLeadDto } from '../../src/modules/leads/dto/create-quiz-lead.dto';
import { LeadsService } from '../../src/modules/leads/leads.service';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('TIE Backend Phase 2 Unit Suite (Offline / CI-Safe)', () => {
  let developmentsService: DevelopmentsService;
  let guidesService: GuidesService;
  let landReportService: LandReportService;
  let leadsService: LeadsService;

  beforeEach(() => {
    const offlinePrisma = {
      isConnected: false,
    } as unknown as PrismaService;

    developmentsService = new DevelopmentsService(offlinePrisma);
    guidesService = new GuidesService(offlinePrisma);
    landReportService = new LandReportService(offlinePrisma);
    leadsService = new LeadsService(offlinePrisma);
  });

  describe('DTO Validation & Whitelisting', () => {
    it('validates CreateQuizLeadDto, normalizes email, and rejects non-whitelisted fields', async () => {
      const valid = plainToInstance(CreateQuizLeadDto, {
        email: '  NewBuyer@TIE.vn  ',
        fullName: '  Minh Tran  ',
        answers: { intended_use: 'Second Home' },
      });
      const validErrors = await validate(valid, {
        whitelist: true,
        forbidNonWhitelisted: true,
      });
      expect(validErrors).toHaveLength(0);
      expect(valid.email).toBe('newbuyer@tie.vn');
      expect(valid.fullName).toBe('Minh Tran');

      const withRogueProp = plainToInstance(CreateQuizLeadDto, {
        email: 'valid@tie.vn',
        fullName: 'Minh Tran',
        answers: { q1: 'yes' },
        rogueField: 'not-allowed',
      });
      const rogueErrors = await validate(withRogueProp, {
        whitelist: true,
        forbidNonWhitelisted: true,
      });
      expect(rogueErrors.length).toBeGreaterThan(0);
    });

    it('accepts either name or fullName in CreateContactLeadDto and rejects when both missing', async () => {
      const withNameAlias = plainToInstance(CreateContactLeadDto, {
        name: 'Contact Alias User',
        email: 'ALIAS@TIE.VN',
        partnershipType: 'Landowner',
        message: 'Interested in joint venture.',
      });
      const aliasErrors = await validate(withNameAlias, {
        whitelist: true,
        forbidNonWhitelisted: true,
      });
      expect(aliasErrors).toHaveLength(0);
      expect(withNameAlias.email).toBe('alias@tie.vn');

      const missingBoth = plainToInstance(CreateContactLeadDto, {
        email: 'alias@tie.vn',
        message: 'Missing sender name',
      });
      const missingErrors = await validate(missingBoth, {
        whitelist: true,
        forbidNonWhitelisted: true,
      });
      expect(missingErrors.length).toBeGreaterThan(0);
    });

    it('enforces limit bounds on GuidesFilterDto and enum mapping on LandReportFilterDto', async () => {
      const overLimit = plainToInstance(GuidesFilterDto, { page: 1, limit: 99 });
      const guideErrors = await validate(overLimit);
      expect(guideErrors.length).toBeGreaterThan(0);

      const mappedKind = plainToInstance(LandReportFilterDto, {
        kind: 'Town Guides',
      });
      const lrErrors = await validate(mappedKind);
      expect(lrErrors).toHaveLength(0);
      expect(mappedKind.kind).toBe(LandReportKind.TOWN_GUIDE);
    });
  });

  describe('DevelopmentsService', () => {
    it('filters by category, paginates when requested, and rejects invalid bbox/radius', async () => {
      const filtered = await developmentsService.getDevelopments({
        category: 'Investment Property',
      });
      expect(Array.isArray(filtered)).toBe(true);
      expect((filtered as any[]).length).toBe(1);
      expect((filtered as any[])[0].slug).toBe('canoe-hill');
      expect((filtered as any[])[0].pageModules).toBeUndefined();

      const paged = (await developmentsService.getDevelopments({
        page: 1,
        limit: 1,
      })) as any;
      expect(paged.items).toHaveLength(1);
      expect(paged.meta).toEqual({ total: 2, page: 1, limit: 1, totalPages: 2 });

      await expect(
        developmentsService.getDevelopments({ bbox: 'invalid' })
      ).rejects.toThrow(BadRequestException);

      await expect(
        developmentsService.getDevelopments({ lat: 42.1, lng: -74.5 })
      ).rejects.toThrow(BadRequestException);

      await expect(
        developmentsService.getDevelopmentBySlug('missing-dev')
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('GuidesService & LandReportService', () => {
    it('lists guide categories, paginates guides without contentBlocks, and resolves detail', async () => {
      const cats = await guidesService.getCategories();
      expect(cats).toHaveLength(5);
      expect(cats.every((c) => c.articleCount > 0)).toBe(true);

      const list = await guidesService.getGuides({ category: 'design', page: 1, limit: 10 });
      expect(list.items).toHaveLength(1);
      expect((list.items[0] as any).contentBlocks).toBeUndefined();

      const detail = await guidesService.getGuideBySlug('designing-forever-homes-for-forever');
      expect(detail.contentBlocks.length).toBeGreaterThan(0);
    });

    it('sorts LandReport articles by sortOrderLatest DESC for latest and resolves notes', async () => {
      const latest = await landReportService.getArticles({
        sort: LandReportSortOption.LATEST,
      });
      expect(latest.length).toBe(2);
      expect(latest[0].sortOrderLatest).toBeGreaterThan(latest[1].sortOrderLatest);

      const notes = await landReportService.getNotes({
        articleSlug: 'lr-2026-11-ridge',
      });
      expect(notes).toHaveLength(1);
      expect(notes[0].article?.slug).toBe('lr-2026-11-ridge');
    });
  });

  describe('LeadsService', () => {
    it('issues quiz/contact reference codes and handles idempotent newsletter subscriptions', async () => {
      const quiz = await leadsService.submitQuizLead({
        email: '  QUIZ@TIE.VN ',
        fullName: 'Quiz Tester',
        answers: { step1: 'Forever Home' },
      });
      expect(quiz.referenceCode).toMatch(/^TIE-QUIZ-/);
      expect(quiz.email).toBe('quiz@tie.vn');

      const contact = await leadsService.submitContactLead({
        name: 'Partner Tester',
        email: 'PARTNER@TIE.VN',
        partnershipType: 'Developer',
        message: 'Hello TIE team',
      });
      expect(contact.referenceCode).toMatch(/^TIE-CON-/);
      expect(contact.fullName).toBe('Partner Tester');

      const firstSub = await leadsService.subscribeNewsletter({
        email: '  SubUser@TIE.vn ',
        sourcePage: '/land-report',
      });
      expect(firstSub.alreadySubscribed).toBe(false);
      expect(firstSub.email).toBe('subuser@tie.vn');

      const secondSub = await leadsService.subscribeNewsletter({
        email: 'subuser@tie.vn',
        sourcePage: '/footer',
      });
      expect(secondSub.alreadySubscribed).toBe(true);
      expect(secondSub.id).toBe(firstSub.id);
    });
  });
});
