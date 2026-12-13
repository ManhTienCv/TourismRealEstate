import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  applyStringTranslationsToModules,
  extractTranslatableStrings,
} from '../translation/portable-text-translator.util';
import { TranslationService } from '../translation/translation.service';
import type { ContentTranslationPayload } from '../translation/translation.types';
import {
  AdminTranslationsQueryDto,
  TriggerAdminTranslationDto,
  UpdateAdminTranslationDto,
} from './dto/admin-translation.dto';

export interface AdminTranslationEntryPair {
  key: string;
  sourceText: string;
  translatedText: string;
}

@Injectable()
export class AdminTranslationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly translationService: TranslationService
  ) {}

  private countPayloadStrings(payload: ContentTranslationPayload | null | undefined): number {
    if (!payload || typeof payload !== 'object') return 0;
    if (payload.strings && typeof payload.strings === 'object') {
      return Object.keys(payload.strings).length;
    }
    if (Array.isArray(payload.pageModules)) {
      return extractTranslatableStrings(payload.pageModules).length;
    }
    return 0;
  }

  /**
   * GET /api/v1/admin/translations — lean metadata list (never dumps raw payload_json).
   */
  async listTranslations(query: AdminTranslationsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const where: Prisma.ContentTranslationWhereInput = {};

    if (query.entityType) where.entityType = query.entityType;
    if (query.locale) where.locale = query.locale;
    if (query.provider) where.provider = query.provider;
    if (query.isVerified === 'true') where.isVerified = true;
    if (query.isVerified === 'false') where.isVerified = false;

    if (query.q && query.q.trim()) {
      const q = query.q.trim();
      where.OR = [
        { entitySlug: { contains: q, mode: 'insensitive' } },
        { modelName: { contains: q, mode: 'insensitive' } },
        { provider: { contains: q, mode: 'insensitive' } },
      ];
    }

    const [
      total,
      rows,
      totalAll,
      verifiedCount,
      aiCachedCount,
      manualCount,
      visibleUsTotal,
      cachedUsViRows,
    ] = await Promise.all([
      this.prisma.contentTranslation.count({ where }),
      this.prisma.contentTranslation.findMany({
        where,
        orderBy: [{ updatedAt: 'desc' }, { entitySlug: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          entityType: true,
          entitySlug: true,
          locale: true,
          sourceLocale: true,
          sourceHash: true,
          provider: true,
          modelName: true,
          isVerified: true,
          payloadJson: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      this.prisma.contentTranslation.count(),
      this.prisma.contentTranslation.count({ where: { isVerified: true } }),
      this.prisma.contentTranslation.count({ where: { provider: 'gemini' } }),
      this.prisma.contentTranslation.count({ where: { provider: 'manual' } }),
      this.prisma.portfolioProject.count({ where: { country: 'US', hidePage: false } }),
      this.prisma.contentTranslation.count({
        where: {
          entityType: 'portfolio',
          locale: 'vi',
          sourceLocale: 'en',
        },
      }),
    ]);

    const portfolioSlugs = Array.from(
      new Set(rows.filter((r) => r.entityType === 'portfolio').map((r) => r.entitySlug))
    );
    const projects =
      portfolioSlugs.length > 0
        ? await this.prisma.portfolioProject.findMany({
            where: { slug: { in: portfolioSlugs } },
            select: { slug: true, title: true, country: true, location: true },
          })
        : [];
    const projectMap = new Map(projects.map((p) => [p.slug, p]));

    const items = rows.map((row) => {
      const payload = (row.payloadJson || {}) as ContentTranslationPayload;
      const proj = projectMap.get(row.entitySlug);
      return {
        id: row.id,
        entityType: row.entityType,
        entitySlug: row.entitySlug,
        locale: row.locale,
        sourceLocale: row.sourceLocale,
        sourceHash: row.sourceHash,
        provider: row.provider,
        modelName: row.modelName,
        isVerified: row.isVerified,
        title: payload.title || proj?.title || row.entitySlug,
        readableLocation: payload.readableLocation || proj?.location || '',
        projectCountry: proj?.country || (row.entitySlug.startsWith('vn-') ? 'VN' : 'US'),
        payloadMode: Array.isArray(payload.pageModules) ? 'pageModules' : 'strings',
        stringCount: this.countPayloadStrings(payload),
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      };
    });

    const providerStatus = this.translationService.getProviderStatus();

    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      summary: {
        total: totalAll,
        verifiedCount,
        aiCachedCount,
        manualCount,
        missingUsViCount: Math.max(0, visibleUsTotal - cachedUsViRows),
        visibleUsTotal,
        ...providerStatus,
      },
    };
  }

  /**
   * GET /api/v1/admin/translations/candidates — lightweight portfolio list with locale coverage.
   */
  async listCandidates() {
    const [projects, translations] = await Promise.all([
      this.prisma.portfolioProject.findMany({
        where: { hidePage: false },
        orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
        select: {
          slug: true,
          title: true,
          location: true,
          country: true,
        },
      }),
      this.prisma.contentTranslation.findMany({
        where: { entityType: 'portfolio' },
        select: {
          id: true,
          entitySlug: true,
          locale: true,
          isVerified: true,
          provider: true,
        },
      }),
    ]);

    const bySlug = new Map<
      string,
      {
        vi?: { id: string; isVerified: boolean; provider: string };
        en?: { id: string; isVerified: boolean; provider: string };
      }
    >();

    for (const tr of translations) {
      const bucket = bySlug.get(tr.entitySlug) || {};
      if (tr.locale === 'vi') {
        bucket.vi = { id: tr.id, isVerified: tr.isVerified, provider: tr.provider };
      } else if (tr.locale === 'en') {
        bucket.en = { id: tr.id, isVerified: tr.isVerified, provider: tr.provider };
      }
      bySlug.set(tr.entitySlug, bucket);
    }

    return {
      items: projects.map((p) => {
        const cov = bySlug.get(p.slug);
        const sourceLocale = p.country === 'VN' || p.slug.startsWith('vn-') ? 'vi' : 'en';
        return {
          slug: p.slug,
          title: p.title,
          location: p.location,
          country: p.country || 'US',
          sourceLocale,
          hasVi: Boolean(cov?.vi),
          viVerified: Boolean(cov?.vi?.isVerified),
          viTranslationId: cov?.vi?.id ?? null,
          hasEn: Boolean(cov?.en),
          enVerified: Boolean(cov?.en?.isVerified),
          enTranslationId: cov?.en?.id ?? null,
        };
      }),
    };
  }

  /**
   * GET /api/v1/admin/translations/:id — returns metadata + 1-to-1 paired sourceText <-> translatedText entries.
   */
  async getTranslationById(id: string) {
    const row = await this.prisma.contentTranslation.findUnique({ where: { id } });
    if (!row) {
      throw new NotFoundException(`Translation record "${id}" was not found.`);
    }

    const payload = (row.payloadJson || {}) as ContentTranslationPayload;
    const project =
      row.entityType === 'portfolio'
        ? await this.prisma.portfolioProject.findUnique({
            where: { slug: row.entitySlug },
            select: { slug: true, title: true, location: true, country: true, pageModulesJson: true },
          })
        : null;

    const entries: AdminTranslationEntryPair[] = [];

    if (payload.strings && typeof payload.strings === 'object') {
      const sourceStrings = extractTranslatableStrings(project?.pageModulesJson);
      const seen = new Set<string>();
      for (const src of sourceStrings) {
        seen.add(src);
        entries.push({
          key: src,
          sourceText: src,
          translatedText:
            typeof payload.strings[src] === 'string' ? payload.strings[src] : '',
        });
      }
      for (const [k, v] of Object.entries(payload.strings)) {
        if (!seen.has(k) && typeof v === 'string') {
          entries.push({ key: k, sourceText: k, translatedText: v });
        }
      }
    } else if (Array.isArray(payload.pageModules)) {
      const translatedStrings = extractTranslatableStrings(payload.pageModules);
      let siblingSourceStrings: string[] = [];

      if (row.locale !== row.sourceLocale) {
        const sibling = await this.prisma.contentTranslation.findUnique({
          where: {
            entityType_entitySlug_locale: {
              entityType: row.entityType,
              entitySlug: row.entitySlug,
              locale: row.sourceLocale,
            },
          },
          select: { payloadJson: true },
        });
        const siblingPayload = (sibling?.payloadJson || {}) as ContentTranslationPayload;
        if (Array.isArray(siblingPayload.pageModules)) {
          siblingSourceStrings = extractTranslatableStrings(siblingPayload.pageModules);
        }
      }

      for (let i = 0; i < translatedStrings.length; i++) {
        const currentText = translatedStrings[i];
        entries.push({
          key: currentText,
          sourceText: siblingSourceStrings[i] || currentText,
          translatedText: currentText,
        });
      }
    }

    return {
      id: row.id,
      entityType: row.entityType,
      entitySlug: row.entitySlug,
      locale: row.locale,
      sourceLocale: row.sourceLocale,
      sourceHash: row.sourceHash,
      provider: row.provider,
      modelName: row.modelName,
      isVerified: row.isVerified,
      title: payload.title || project?.title || row.entitySlug,
      readableLocation: payload.readableLocation || project?.location || '',
      projectTitle: project?.title || row.entitySlug,
      projectLocation: project?.location || '',
      projectCountry: project?.country || (row.entitySlug.startsWith('vn-') ? 'VN' : 'US'),
      payloadMode: Array.isArray(payload.pageModules) ? 'pageModules' : 'strings',
      entries,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  /**
   * POST /api/v1/admin/translations/translate — triggers 2-way VI <-> EN auto translation.
   */
  async triggerTranslation(dto: TriggerAdminTranslationDto) {
    const { record, translatedStringCount } =
      await this.translationService.translatePortfolioForAdmin({
        slug: dto.entitySlug,
        targetLocale: dto.targetLocale,
        force: dto.force,
      });

    return {
      id: record.id,
      entityType: record.entityType,
      entitySlug: record.entitySlug,
      locale: record.locale,
      sourceLocale: record.sourceLocale,
      provider: record.provider,
      modelName: record.modelName,
      isVerified: record.isVerified,
      stringCount: translatedStringCount,
      updatedAt: record.updatedAt,
    };
  }

  /**
   * PATCH /api/v1/admin/translations/:id — safely updates text strings only (preserves media, coords, markDefs) and locks isVerified.
   */
  async updateTranslation(id: string, dto: UpdateAdminTranslationDto) {
    let cleanStrings: Record<string, string> | undefined;
    if (dto.strings !== undefined) {
      if (Array.isArray(dto.strings) || typeof dto.strings !== 'object' || dto.strings === null) {
        throw new BadRequestException('strings must be a plain key-value object of strings.');
      }
      cleanStrings = {};
      for (const [k, v] of Object.entries(dto.strings)) {
        if (typeof v !== 'string') {
          throw new BadRequestException(`Translation value for key "${k.slice(0, 40)}" must be a string.`);
        }
        const trimmedKey = k.trim();
        const trimmedVal = v.trim();
        if (trimmedKey.length > 0 && trimmedVal.length > 0) {
          cleanStrings[trimmedKey] = trimmedVal;
        }
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.contentTranslation.findUnique({ where: { id } });
      if (!existing) {
        throw new NotFoundException(`Translation record "${id}" was not found.`);
      }

      const currentPayload = (existing.payloadJson || {}) as ContentTranslationPayload;
      const nextPayload: ContentTranslationPayload = { ...currentPayload };

      if (dto.title !== undefined && dto.title.trim().length > 0) {
        nextPayload.title = dto.title.trim();
      }
      if (dto.readableLocation !== undefined && dto.readableLocation.trim().length > 0) {
        nextPayload.readableLocation = dto.readableLocation.trim();
      }

      if (cleanStrings && Object.keys(cleanStrings).length > 0) {
        if (Array.isArray(currentPayload.pageModules)) {
          // Pure text replacement preserving images, videos, coordinates, and markDefs
          nextPayload.pageModules = applyStringTranslationsToModules(
            currentPayload.pageModules,
            cleanStrings
          );
        } else {
          nextPayload.strings = {
            ...(currentPayload.strings || {}),
            ...cleanStrings,
          };
        }
      }

      const hasTextEdits =
        dto.title !== undefined ||
        dto.readableLocation !== undefined ||
        (cleanStrings !== undefined && Object.keys(cleanStrings).length > 0);
      const nextVerified =
        dto.isVerified !== undefined
          ? dto.isVerified
          : hasTextEdits
            ? true
            : existing.isVerified;

      return tx.contentTranslation.update({
        where: { id },
        data: {
          isVerified: nextVerified,
          payloadJson: nextPayload as unknown as Prisma.InputJsonValue,
        },
      });
    });

    return this.getTranslationById(updated.id);
  }

  /**
   * DELETE /api/v1/admin/translations/:id — deletes translation cache record inside a transaction.
   */
  async deleteTranslation(id: string) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.contentTranslation.findUnique({
        where: { id },
        select: { id: true, entitySlug: true, locale: true },
      });

      if (!existing) {
        throw new NotFoundException(`Translation record "${id}" was not found.`);
      }

      await tx.contentTranslation.delete({ where: { id } });
      return {
        deleted: true,
        id: existing.id,
        entitySlug: existing.entitySlug,
        locale: existing.locale,
      };
    });
  }
}
