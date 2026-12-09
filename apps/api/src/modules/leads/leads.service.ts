import * as crypto from 'crypto';
import { BadRequestException, Injectable } from '@nestjs/common';
import { LeadSubmissionType, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateContactLeadDto } from './dto/create-contact-lead.dto';
import { CreateNewsletterLeadDto } from './dto/create-newsletter-lead.dto';
import { CreateQuizLeadDto } from './dto/create-quiz-lead.dto';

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
}
