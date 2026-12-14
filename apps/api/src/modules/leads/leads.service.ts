import * as crypto from 'crypto';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { LeadStatus, LeadSubmissionType, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import type { JwtUserPayload } from '../auth/auth.constants';
import { CreateContactLeadDto } from './dto/create-contact-lead.dto';
import { CreateNewsletterLeadDto } from './dto/create-newsletter-lead.dto';
import { CreateQuizLeadDto } from './dto/create-quiz-lead.dto';
import { MyLeadsQueryDto } from './dto/my-leads-query.dto';
import {
  extractStructuredQuizProfile,
  rankStandardSlugsForProfile,
} from './quiz-profile.util';

const QUIZ_REF_PATTERN = /^TIE-QUIZ-[A-F0-9]{6}$/;
const SQFT_TO_M2 = 0.092903;

@Injectable()
export class LeadsService {
  private readonly offlineNewsletterStore = new Map<
    string,
    { id: string; email: string; createdAt: Date; sourcePage?: string }
  >();

  constructor(private readonly prisma: PrismaService) {}

  private normalizeEmail(rawEmail: string): string {
    return String(rawEmail || '').trim().toLowerCase();
  }

  private generateRefCode(prefix: 'QUIZ' | 'CON'): string {
    const token = crypto.randomBytes(3).toString('hex').toUpperCase();
    return `TIE-${prefix}-${token}`;
  }

  private async resolveValidUserId(userId?: string | null): Promise<string | null> {
    if (!userId) return null;
    if (!this.prisma.isConnected) return userId;
    const found = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    return found ? found.id : null;
  }

  async submitQuizLead(dto: CreateQuizLeadDto, userId?: string | null) {
    const email = this.normalizeEmail(dto.email);
    const fullName = dto.fullName.trim();
    const referenceCode = this.generateRefCode('QUIZ');
    const safeUserId = await this.resolveValidUserId(userId);

    const payloadJson: Prisma.InputJsonValue = {
      referenceCode,
      answers: dto.answers as Prisma.InputJsonValue,
    };

    if (this.prisma.isConnected) {
      const created = await this.prisma.leadSubmission.create({
        data: {
          type: LeadSubmissionType.QUIZ,
          email,
          fullName,
          phone: dto.phone?.trim() || null,
          locationText: dto.locationText?.trim() || null,
          userId: safeUserId,
          payload: payloadJson,
        },
      });

      return {
        id: created.id,
        referenceCode,
        type: created.type,
        email: created.email,
        fullName: created.fullName,
        userId: created.userId,
        createdAt: created.createdAt,
      };
    }

    return {
      id: crypto.randomUUID(),
      referenceCode,
      type: LeadSubmissionType.QUIZ,
      email,
      fullName,
      userId: safeUserId,
      createdAt: new Date(),
    };
  }

  async submitContactLead(dto: CreateContactLeadDto, userId?: string | null) {
    const email = this.normalizeEmail(dto.email);
    const resolvedName = (dto.fullName || dto.name || '').trim();
    if (!resolvedName) {
      throw new BadRequestException('Either fullName or name is required.');
    }

    const referenceCode = this.generateRefCode('CON');
    const partnershipType = dto.partnershipType?.trim() || null;
    const safeUserId = await this.resolveValidUserId(userId);

    const payloadJson: Prisma.InputJsonValue = {
      referenceCode,
      message: dto.message.trim(),
      fields: (dto.fields || {}) as Prisma.InputJsonValue,
    };

    if (this.prisma.isConnected) {
      const created = await this.prisma.leadSubmission.create({
        data: {
          type: LeadSubmissionType.CONTACT,
          email,
          fullName: resolvedName,
          phone: dto.phone?.trim() || null,
          partnershipType,
          userId: safeUserId,
          payload: payloadJson,
        },
      });

      return {
        id: created.id,
        referenceCode,
        type: created.type,
        email: created.email,
        fullName: created.fullName,
        partnershipType: created.partnershipType,
        userId: created.userId,
        createdAt: created.createdAt,
      };
    }

    return {
      id: crypto.randomUUID(),
      referenceCode,
      type: LeadSubmissionType.CONTACT,
      email,
      fullName: resolvedName,
      partnershipType,
      userId: safeUserId,
      createdAt: new Date(),
    };
  }

  async subscribeNewsletter(dto: CreateNewsletterLeadDto) {
    const email = this.normalizeEmail(dto.email);
    const sourcePage = dto.sourcePage?.trim() || '/footer';

    if (this.prisma.isConnected) {
      const existing = await this.prisma.leadSubmission.findFirst({
        where: {
          type: LeadSubmissionType.NEWSLETTER,
          email,
        },
      });

      if (existing) {
        const prevPayload =
          existing.payload && typeof existing.payload === 'object'
            ? (existing.payload as Record<string, unknown>)
            : {};

        await this.prisma.leadSubmission.update({
          where: { id: existing.id },
          data: {
            payload: {
              ...prevPayload,
              lastSourcePage: sourcePage,
              lastConfirmedAt: new Date().toISOString(),
            } as Prisma.InputJsonValue,
          },
        });

        return {
          id: existing.id,
          email: existing.email,
          subscribed: true,
          alreadySubscribed: true,
          createdAt: existing.createdAt,
        };
      }

      const created = await this.prisma.leadSubmission.create({
        data: {
          type: LeadSubmissionType.NEWSLETTER,
          email,
          payload: {
            sourcePage,
            subscribedAt: new Date().toISOString(),
          } as Prisma.InputJsonValue,
        },
      });

      return {
        id: created.id,
        email: created.email,
        subscribed: true,
        alreadySubscribed: false,
        createdAt: created.createdAt,
      };
    }

    const offlineExisting = this.offlineNewsletterStore.get(email);
    if (offlineExisting) {
      offlineExisting.sourcePage = sourcePage;
      return {
        id: offlineExisting.id,
        email,
        subscribed: true,
        alreadySubscribed: true,
        createdAt: offlineExisting.createdAt,
      };
    }

    const offlineCreated = {
      id: crypto.randomUUID(),
      email,
      sourcePage,
      createdAt: new Date(),
    };
    this.offlineNewsletterStore.set(email, offlineCreated);

    return {
      id: offlineCreated.id,
      email,
      subscribed: true,
      alreadySubscribed: false,
      createdAt: offlineCreated.createdAt,
    };
  }

  async getMyLeads(user: JwtUserPayload, query: MyLeadsQueryDto = {}) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    if (!this.prisma.isConnected) {
      return {
        items: [],
        meta: { total: 0, page, limit, totalPages: 1 },
      };
    }

    const orConditions: Prisma.LeadSubmissionWhereInput[] = [];
    if (user?.sub) {
      orConditions.push({ userId: user.sub });
    }
    const normalizedEmail = this.normalizeEmail(user?.email || '');
    if (normalizedEmail) {
      orConditions.push({ email: { equals: normalizedEmail, mode: 'insensitive' } });
    }

    if (orConditions.length === 0) {
      return {
        items: [],
        meta: { total: 0, page, limit, totalPages: 1 },
      };
    }

    const where: Prisma.LeadSubmissionWhereInput = {
      type: { in: [LeadSubmissionType.QUIZ, LeadSubmissionType.CONTACT] },
      OR: orConditions,
    };

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.leadSubmission.count({ where }),
      this.prisma.leadSubmission.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          type: true,
          status: true,
          locationText: true,
          partnershipType: true,
          payload: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
    ]);

    return {
      items: rows.map((row) => {
        const payload =
          row.payload && typeof row.payload === 'object'
            ? (row.payload as Record<string, unknown>)
            : {};
        const referenceCode =
          typeof payload.referenceCode === 'string' ? payload.referenceCode : null;

        let summary: Record<string, unknown> = {};
        if (row.type === LeadSubmissionType.QUIZ) {
          const profile = extractStructuredQuizProfile(payload.answers, row.locationText);
          summary = {
            intendedUseSlug: profile.intendedUseSlug,
            targetBedrooms: profile.targetBedrooms,
            estimatedBudgetUsd: profile.estimatedBudgetUsd,
            budgetRangeKey: profile.budgetRangeKey,
            hasLand: profile.hasLand,
            timeline: profile.timeline,
            preferredStandardSlug: profile.preferredStandardSlug,
            isCustomDesignRequested: profile.isCustomDesignRequested,
            matchedRegionCode: profile.matchedRegionCode,
            matchedRegionLabelVi: profile.matchedRegionLabelVi,
            matchedRegionLabelEn: profile.matchedRegionLabelEn,
          };
        } else if (row.type === LeadSubmissionType.CONTACT) {
          const msg = typeof payload.message === 'string' ? payload.message.trim() : '';
          summary = {
            messagePreview: msg.length > 180 ? `${msg.slice(0, 177)}...` : msg,
            partnershipType: row.partnershipType,
          };
        }

        // Explicitly omit internal adminNotes & assignedTo from client responses
        return {
          id: row.id,
          referenceCode,
          type: row.type,
          status: row.status,
          locationText: row.locationText,
          partnershipType: row.partnershipType,
          summary,
          createdAt: row.createdAt,
          updatedAt: row.updatedAt,
        };
      }),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async getQuizBriefing(rawReferenceCode: string, _locale?: 'vi' | 'en') {
    const normalizedCode = String(rawReferenceCode || '').trim().toUpperCase();
    if (!QUIZ_REF_PATTERN.test(normalizedCode)) {
      throw new NotFoundException(`Quiz briefing "${normalizedCode || 'unknown'}" not found.`);
    }

    if (!this.prisma.isConnected) {
      throw new NotFoundException(`Quiz briefing "${normalizedCode}" is unavailable offline.`);
    }

    const submission = await this.prisma.leadSubmission.findFirst({
      where: {
        type: LeadSubmissionType.QUIZ,
        payload: {
          path: ['referenceCode'],
          equals: normalizedCode,
        },
      },
      select: {
        id: true,
        status: true,
        locationText: true,
        payload: true,
        createdAt: true,
      },
    });

    if (!submission) {
      throw new NotFoundException(`Quiz briefing "${normalizedCode}" not found.`);
    }

    const payloadObj =
      submission.payload && typeof submission.payload === 'object'
        ? (submission.payload as Record<string, unknown>)
        : {};
    const profile = extractStructuredQuizProfile(payloadObj.answers, submission.locationText);

    // 1. Recommended PostGIS Land Parcels (top 2-3; automatic Vietnam fallback if region has no match)
    let matchedParcels = profile.matchedRegionCode
      ? await this.prisma.landParcel.findMany({
          where: {
            regionCode: profile.matchedRegionCode,
            parcelCode: { not: { startsWith: 'TIE-CUSTOM-' } },
          },
          orderBy: [{ slopeDeg: 'asc' }, { distRoadM: 'asc' }],
          take: 3,
        })
      : [];

    let isRegionFallback = false;
    if (matchedParcels.length < 2) {
      isRegionFallback = true;
      const vnPool = await this.prisma.landParcel.findMany({
        where: {
          regionCode: { startsWith: 'VN-' },
          parcelCode: { not: { startsWith: 'TIE-CUSTOM-' } },
        },
        orderBy: [{ slopeDeg: 'asc' }, { distRoadM: 'asc' }],
        take: 18,
      });

      const picked: typeof vnPool = [...matchedParcels];
      const seenCodes = new Set(picked.map((p) => p.parcelCode));
      const seenRegions = new Set(picked.map((p) => p.regionCode));

      for (const candidate of vnPool) {
        if (picked.length >= 3) break;
        if (seenCodes.has(candidate.parcelCode)) continue;
        if (!seenRegions.has(candidate.regionCode)) {
          picked.push(candidate);
          seenCodes.add(candidate.parcelCode);
          seenRegions.add(candidate.regionCode);
        }
      }
      for (const candidate of vnPool) {
        if (picked.length >= 3) break;
        if (seenCodes.has(candidate.parcelCode)) continue;
        picked.push(candidate);
        seenCodes.add(candidate.parcelCode);
      }

      matchedParcels = picked;
    }

    const recommendedParcels = matchedParcels.slice(0, 3).map((parcel) => {
      const exactRegion = Boolean(
        profile.matchedRegionCode && parcel.regionCode === profile.matchedRegionCode
      );
      const slopeRounded = Number(parcel.slopeDeg.toFixed(1));
      const distRoadRounded = Math.round(parcel.distRoadM);
      return {
        parcelCode: parcel.parcelCode,
        title: parcel.title || parcel.parcelCode,
        regionCode: parcel.regionCode,
        addressText: parcel.addressText || null,
        areaM2: Math.round(parcel.areaM2),
        slopeDeg: slopeRounded,
        elevationM: Math.round(parcel.elevationM),
        ndvi: Number(parcel.ndvi.toFixed(2)),
        distRoadM: distRoadRounded,
        latitude: Number(parcel.latitude),
        longitude: Number(parcel.longitude),
        isExactRegionMatch: exactRegion,
        matchReasonVi: exactRegion
          ? `Khớp khu vực ${profile.matchedRegionLabelVi} · Độ dốc ${slopeRounded}° · Cách đường ${distRoadRounded} m`
          : `Lô đất Việt Nam tiêu biểu · Độ dốc ${slopeRounded}° · Cách đường ${distRoadRounded} m`,
        matchReasonEn: exactRegion
          ? `Matches ${profile.matchedRegionLabelEn} · ${slopeRounded}° slope · ${distRoadRounded} m to road`
          : `Representative Vietnam parcel · ${slopeRounded}° slope · ${distRoadRounded} m to road`,
      };
    });

    // 2. Top 2 Recommended StandardPlans
    const rankedSlugs = rankStandardSlugsForProfile(profile);
    const allStandards = await this.prisma.standardPlan.findMany();
    const standardBySlug = new Map(allStandards.map((s) => [s.slug, s]));
    const pickedStandards = rankedSlugs
      .map((slug) => standardBySlug.get(slug))
      .filter((s): s is (typeof allStandards)[number] => Boolean(s))
      .slice(0, 2);

    const recommendedStandards = pickedStandards.map((plan, index) => {
      const areaM2 = Math.round(plan.sqftArea * SQFT_TO_M2);
      const baseCostLow =
        plan.baseHardCost > 0
          ? Math.round(plan.baseHardCost * 0.92)
          : Math.round(plan.sqftArea * Number(plan.baseCostPerSqft) * 0.92);
      const baseCostHigh =
        plan.baseHardCost > 0
          ? Math.round(plan.baseHardCost * 1.15)
          : Math.round(plan.sqftArea * Number(plan.baseCostPerSqft) * 1.15);

      const isExplicitChoice = profile.preferredStandardSlug === plan.slug;
      return {
        slug: plan.slug,
        name: plan.name,
        tagline: plan.tagline,
        bedrooms: Number(plan.bedrooms),
        bathrooms: Number(plan.bathrooms),
        sqftArea: plan.sqftArea,
        areaM2,
        baseCostLow,
        baseCostHigh,
        exteriorImageUrl: plan.exteriorImageUrl,
        axon3dImageUrl: plan.axon3dImageUrl,
        matchReasonVi: isExplicitChoice
          ? 'Đúng hình khối nền bạn đã ưu tiên trong khảo sát'
          : index === 0
            ? `Tối ưu nhất cho nhu cầu ${profile.targetBedrooms} phòng ngủ & mục tiêu sử dụng`
            : 'Phương án hình khối thay thế linh hoạt để đối chiếu ngân sách',
        matchReasonEn: isExplicitChoice
          ? 'Matches the base Standard archetype selected in your quiz'
          : index === 0
            ? `Best fit for ${profile.targetBedrooms}-bedroom program and intended use`
            : 'Alternative archetype for side-by-side layout and budget comparison',
      };
    });

    // 3. Top 2 Real Vietnamese Reference Projects (from Phase B local-image catalog)
    const vnProjects = await this.prisma.portfolioProject.findMany({
      where: { country: 'VN', hidePage: false },
      orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }],
      include: {
        standardPlan: { select: { slug: true, name: true } },
      },
      take: 15,
    });

    const topStandardSlugs = new Set(recommendedStandards.map((s) => s.slug));
    const scoredVnProjects = [...vnProjects].sort((a, b) => {
      const scoreOf = (p: (typeof vnProjects)[number]) => {
        let score = 0;
        if (profile.matchedRegionCode && p.regionCode === profile.matchedRegionCode) score += 50;
        if (p.standardPlan?.slug && topStandardSlugs.has(p.standardPlan.slug)) score += 25;
        if (p.isFeatured) score += 10;
        return score;
      };
      return scoreOf(b) - scoreOf(a) || a.sortOrder - b.sortOrder;
    });

    const referenceVnProjects = scoredVnProjects.slice(0, 2).map((project) => {
      const meta =
        project.metadataJson && typeof project.metadataJson === 'object'
          ? (project.metadataJson as Record<string, unknown>)
          : {};
      return {
        slug: project.slug,
        title: project.title,
        location: project.location,
        regionCode: project.regionCode,
        heroImageUrl: project.heroImageUrl,
        actualSqft: project.actualSqft,
        areaM2: project.actualSqft > 0 ? Math.round(project.actualSqft * SQFT_TO_M2) : null,
        standardSlug: project.standardPlan?.slug || null,
        standardName: project.standardPlan?.name || null,
        architect: typeof meta.architect === 'string' ? meta.architect : null,
        year: typeof meta.year === 'number' || typeof meta.year === 'string' ? String(meta.year) : null,
      };
    });

    // Strictly non-PII public response (NO email, phone, fullName, firstName, adminNotes, assignedTo)
    return {
      referenceCode: normalizedCode,
      status: submission.status ?? LeadStatus.NEW,
      createdAt: submission.createdAt,
      locationText: profile.locationText,
      extractedProfile: profile,
      isRegionFallback,
      recommendedParcels,
      recommendedStandards,
      referenceVnProjects,
    };
  }
}
