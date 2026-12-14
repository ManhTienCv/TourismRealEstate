import { NotFoundException } from '@nestjs/common';
import { LeadStatus, LeadSubmissionType } from '@prisma/client';
import { AdminService } from '../../src/modules/admin/admin.service';
import { LeadsService } from '../../src/modules/leads/leads.service';
import {
  extractStructuredQuizProfile,
  matchVietnamRegionCode,
  rankStandardSlugsForProfile,
} from '../../src/modules/leads/quiz-profile.util';

describe('Phase D — Smart Briefing, Client Lead Sync & Admin Mini-CRM (Unit)', () => {
  it('normalizes Vietnamese diacritics (NFD + đ/Đ) to match all 5 VN clusters and returns null for unmapped provinces', () => {
    expect(matchVietnamRegionCode('Xã Yên Bài, Ba Vì, Hà Nội').code).toBe('VN-BAVI');
    expect(matchVietnamRegionCode('Minh Phú, Sóc Sơn').code).toBe('VN-SOCSON');
    expect(matchVietnamRegionCode('Lương Sơn, Hòa Bình').code).toBe('VN-LUONGSON');
    expect(matchVietnamRegionCode('Thành phố Đà Lạt, Lâm Đồng').code).toBe('VN-DALAT');
    expect(matchVietnamRegionCode('Đồi chè Đambri, Bảo Lộc').code).toBe('VN-BAOLOC');
    expect(matchVietnamRegionCode('Ninh Thuận').code).toBeNull();
  });

  it('extractStructuredQuizProfile extracts non-PII architectural fields and strips personal contact info', () => {
    const profile = extractStructuredQuizProfile(
      {
        first_name: 'Minh',
        last_name: 'Quan',
        user_email: 'secret@example.com',
        phone_number: '0912345678',
        location: 'Ba Vì, Hà Nội',
        'own-land': 'yes',
        use_case: 'microhospitality',
        budget: '750k_1mm',
        bedroom: 'three_bedrooms',
        timing: 'next_couple_months',
        standard_base: 'im_looking_for_something_more_custom',
        inspiration: 'https://pinterest.com/tie/cabin-wood',
        concerns: ['project_finances', 'project_timeline'],
      },
      'Ba Vì, Hà Nội'
    );

    expect(profile.matchedRegionCode).toBe('VN-BAVI');
    expect(profile.intendedUseSlug).toBe('micro-hospitality');
    expect(profile.targetBedrooms).toBe(3);
    expect(profile.estimatedBudgetUsd).toBe(875000);
    expect(profile.hasLand).toBe('owned');
    expect(profile.isCustomDesignRequested).toBe(true);
    expect(profile.hasInspirationLinks).toBe(true);
    expect(profile.primaryConcern).toBe('project_finances');

    const serialized = JSON.stringify(profile);
    expect(serialized).not.toContain('secret@example.com');
    expect(serialized).not.toContain('0912345678');
    expect(serialized).not.toContain('Minh');
  });

  it('rankStandardSlugsForProfile prioritizes explicit base choice and falls back cleanly by use case & bedrooms', () => {
    const explicitProfile = extractStructuredQuizProfile({
      use_case: 'second_home',
      bedroom: 'two_bedrooms',
      standard_base: 'dogtrot',
    });
    expect(rankStandardSlugsForProfile(explicitProfile)[0]).toBe('dogtrot');

    const aduProfile = extractStructuredQuizProfile({
      use_case: 'adu',
      bedroom: 'studio',
    });
    expect(rankStandardSlugsForProfile(aduProfile).slice(0, 2)).toEqual(['adu', 'small-bar']);
  });

  it('LeadsService.getMyLeads queries by userId OR case-insensitive email and omits internal adminNotes/assignedTo', async () => {
    const findManyMock = jest.fn().mockResolvedValue([
      {
        id: 'lead-1',
        type: LeadSubmissionType.QUIZ,
        status: LeadStatus.EVALUATING,
        locationText: 'Đà Lạt',
        partnershipType: null,
        payload: {
          referenceCode: 'TIE-QUIZ-ABC123',
          answers: { use_case: 'second_home', bedroom: 'two_bedrooms', budget: '500k_750k' },
        },
        createdAt: new Date('2026-12-14T00:00:00Z'),
        updatedAt: new Date('2026-12-14T01:00:00Z'),
      },
    ]);
    const countMock = jest.fn().mockResolvedValue(1);
    const prismaMock = {
      isConnected: true,
      $transaction: jest.fn(async (ops: Array<Promise<unknown>>) => Promise.all(ops)),
      leadSubmission: {
        count: countMock,
        findMany: findManyMock,
      },
    };

    const service = new LeadsService(prismaMock as any);
    const res = await service.getMyLeads(
      { sub: 'user-99', email: 'Client.Test@TIE.vn', role: 'CLIENT' } as any,
      { page: 1, limit: 10 }
    );

    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: [
            { userId: 'user-99' },
            { email: { equals: 'client.test@tie.vn', mode: 'insensitive' } },
          ],
        }),
      })
    );
    expect(res.items).toHaveLength(1);
    expect(res.items[0].status).toBe(LeadStatus.EVALUATING);
    expect(res.items[0].referenceCode).toBe('TIE-QUIZ-ABC123');
    expect((res.items[0] as Record<string, unknown>).adminNotes).toBeUndefined();
    expect((res.items[0] as Record<string, unknown>).assignedTo).toBeUndefined();
  });

  it('LeadsService.getQuizBriefing falls back to 3 representative Vietnam parcels for unmapped provinces and omits all PII', async () => {
    const prismaMock = {
      isConnected: true,
      leadSubmission: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'lead-2',
          status: LeadStatus.NEW,
          locationText: 'Phú Yên',
          payload: {
            referenceCode: 'TIE-QUIZ-AA11BB',
            answers: {
              first_name: 'An',
              user_email: 'an.private@tie.vn',
              phone_number: '0988777666',
              location: 'Phú Yên',
              use_case: 'hybrid_home',
              bedroom: 'two_bedrooms',
              budget: '500k_750k',
            },
          },
          createdAt: new Date('2026-12-14T00:00:00Z'),
        }),
      },
      landParcel: {
        findMany: jest.fn().mockResolvedValue([
          {
            parcelCode: 'TIE-VN-BV01',
            title: 'Đồi chè Ba Trại',
            regionCode: 'VN-BAVI',
            addressText: 'Ba Vì, Hà Nội',
            areaM2: 1800,
            slopeDeg: 7.5,
            elevationM: 120,
            ndvi: 0.65,
            distRoadM: 90,
            latitude: 21.08,
            longitude: 105.38,
          },
          {
            parcelCode: 'TIE-VN-DL01',
            title: 'Đồi thông Xuân Thọ',
            regionCode: 'VN-DALAT',
            addressText: 'Đà Lạt, Lâm Đồng',
            areaM2: 2100,
            slopeDeg: 9.2,
            elevationM: 1450,
            ndvi: 0.72,
            distRoadM: 110,
            latitude: 11.93,
            longitude: 108.48,
          },
          {
            parcelCode: 'TIE-VN-LS01',
            title: 'Thung lũng Lâm Sơn',
            regionCode: 'VN-LUONGSON',
            addressText: 'Lương Sơn, Hòa Bình',
            areaM2: 2400,
            slopeDeg: 8.1,
            elevationM: 180,
            ndvi: 0.68,
            distRoadM: 140,
            latitude: 20.86,
            longitude: 105.52,
          },
        ]),
      },
      standardPlan: {
        findMany: jest.fn().mockResolvedValue([
          {
            slug: 'dogtrot',
            name: 'Dogtrot',
            tagline: 'Breezeway cabin',
            bedrooms: 2,
            bathrooms: 1.5,
            sqftArea: 1520,
            baseCostPerSqft: 380,
            baseHardCost: 580000,
            exteriorImageUrl: '/standards/covers/dogtrot.png',
            axon3dImageUrl: '/standards/axonometric/dogtrot.jpg',
          },
          {
            slug: 'medium-bar',
            name: 'Medium Bar',
            tagline: 'Balanced retreat',
            bedrooms: 2,
            bathrooms: 1.5,
            sqftArea: 1240,
            baseCostPerSqft: 375,
            baseHardCost: 470000,
            exteriorImageUrl: '/standards/covers/medium-bar.jpg',
            axon3dImageUrl: '/standards/axonometric/medium-bar.jpg',
          },
        ]),
      },
      portfolioProject: {
        findMany: jest.fn().mockResolvedValue([
          {
            slug: 'vn-quin-pavilion-ba-vi',
            title: 'Quin Pavilion',
            location: 'Ba Vì, Hà Nội',
            regionCode: 'VN-BAVI',
            heroImageUrl: '/vn-portfolio/vn-quin-pavilion-ba-vi/cover.jpg',
            actualSqft: 1615,
            isFeatured: true,
            sortOrder: 1,
            metadataJson: { architect: 'KTS Studio', year: 2023 },
            standardPlan: { slug: 'dogtrot', name: 'Dogtrot' },
          },
        ]),
      },
    };

    const service = new LeadsService(prismaMock as any);
    const briefing = await service.getQuizBriefing('tie-quiz-aa11bb', 'vi');

    expect(briefing.isRegionFallback).toBe(true);
    expect(briefing.recommendedParcels).toHaveLength(3);
    expect(briefing.recommendedStandards).toHaveLength(2);
    expect(briefing.referenceVnProjects).toHaveLength(1);

    const raw = JSON.stringify(briefing);
    expect(raw).not.toContain('an.private@tie.vn');
    expect(raw).not.toContain('0988777666');
    expect((briefing as Record<string, unknown>).email).toBeUndefined();
    expect((briefing as Record<string, unknown>).phone).toBeUndefined();
    expect((briefing as Record<string, unknown>).fullName).toBeUndefined();
    expect((briefing as Record<string, unknown>).adminNotes).toBeUndefined();
  });

  it('AdminService.updateLead validates existence, updates CRM fields, and exportLeadsCsv sanitizes formula payloads', async () => {
    const prismaMock = {
      isConnected: true,
      leadSubmission: {
        findUnique: jest
          .fn()
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce({ id: 'lead-uuid-1' }),
        update: jest.fn().mockResolvedValue({
          id: 'lead-uuid-1',
          type: LeadSubmissionType.QUIZ,
          status: LeadStatus.PROPOSAL_SENT,
          adminNotes: '=cmd|calc',
          assignedTo: 'KTS. Minh Khoa',
          email: 'client@tie.vn',
          fullName: 'Nguyen Van A',
          phone: '0909000111',
          locationText: 'Ba Vì',
          partnershipType: null,
          payload: { referenceCode: 'TIE-QUIZ-FF00AA' },
          userId: null,
          user: null,
          createdAt: new Date('2026-12-14T00:00:00Z'),
          updatedAt: new Date('2026-12-14T02:00:00Z'),
        }),
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'lead-uuid-1',
            type: LeadSubmissionType.QUIZ,
            status: LeadStatus.PROPOSAL_SENT,
            adminNotes: '=cmd|calc',
            assignedTo: 'KTS. Minh Khoa',
            email: 'client@tie.vn',
            fullName: 'Nguyen Van A',
            phone: '0909000111',
            locationText: 'Ba Vì',
            partnershipType: null,
            payload: { referenceCode: 'TIE-QUIZ-FF00AA' },
            userId: null,
            createdAt: new Date('2026-12-14T00:00:00Z'),
          },
        ]),
      },
    };

    const adminService = new AdminService(prismaMock as any);

    await expect(
      adminService.updateLead('missing-id', { status: LeadStatus.CONTACTED })
    ).rejects.toThrow(NotFoundException);

    const updated = await adminService.updateLead('lead-uuid-1', {
      status: LeadStatus.PROPOSAL_SENT,
      assignedTo: 'KTS. Minh Khoa',
      adminNotes: '=cmd|calc',
    });
    expect(updated.status).toBe(LeadStatus.PROPOSAL_SENT);
    expect(updated.assignedTo).toBe('KTS. Minh Khoa');

    const csvText = (
      await adminService.exportLeadsCsv({ status: LeadStatus.PROPOSAL_SENT })
    ).toString('utf8');
    expect(csvText).toContain('Status');
    expect(csvText).toContain('Assigned To');
    expect(csvText).toContain('Admin Notes');
    expect(csvText).toContain("'=cmd|calc");
  });
});
