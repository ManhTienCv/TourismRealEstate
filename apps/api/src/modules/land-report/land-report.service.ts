import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import { LandReportKind, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { TranslationService } from '../translation/translation.service';
import type { SupportedLocale } from '../translation/translation.types';
import {
  LandReportFilterDto,
  LandReportSortOption,
} from './dto/land-report-filter.dto';
import { LandReportNotesFilterDto } from './dto/land-report-notes-filter.dto';

const OFFLINE_LAND_REPORTS = [
  {
    id: 'offline-lr-1',
    slug: 'lr-2026-11-ridge',
    kind: LandReportKind.LAND_REPORT,
    categoryLabel: 'SITE FEASIBILITY',
    townGuideNumber: null,
    areaName: null,
    region: 'Catskills & Hudson Valley',
    dateLabel: 'NOV 18, 2026',
    monthGroup: 'NOVEMBER 2026',
    sortOrderLatest: 12,
    topScore: 98,
    readTime: '5 MIN READ',
    title: 'Evaluating Ridge Lots With Ready Three-Phase Power',
    subtitle: 'Why utility pole setbacks shave up to 28% off rural site-prep budgets.',
    coverImageUrl:
      'https://cdn.sanity.io/images/xi1ruvdt/production/ef7e94681ee9de81a3a06b626b543c2926eb76b4-2859x1608.jpg',
    keyTakeaways: ['Utility proximity reduces trenching costs.'],
    sections: [{ heading: '1. Overview', paragraphs: ['Ridge bench evaluation.'] }],
  },
  {
    id: 'offline-tg-6',
    slug: 'tg-06-callicoon',
    kind: LandReportKind.TOWN_GUIDE,
    categoryLabel: 'TOWN GUIDE #06',
    townGuideNumber: 'TOWN GUIDE #06',
    areaName: 'Callicoon, NY',
    region: 'Western Catskills',
    dateLabel: 'NOV 09, 2026',
    monthGroup: 'NOVEMBER 2026',
    sortOrderLatest: 11,
    topScore: 94,
    readTime: '6 MIN READ',
    title: 'Callicoon, NY: River Ridges, Mixed Forest & Small-Lot Potential',
    subtitle: 'Delaware River corridor zoning notes and walkable village proximity.',
    coverImageUrl:
      'https://cdn.sanity.io/images/xi1ruvdt/production/2cf4ed2e0519d420750b4361167185248c16a209-1920x1079.jpg',
    keyTakeaways: ['Walkable hamlet demand.'],
    sections: [{ heading: '1. Regional Character', paragraphs: ['Callicoon overview.'] }],
  },
];

const OFFLINE_LAND_NOTES = [
  {
    id: 'offline-note-1',
    code: 'note-2026-11-utility',
    articleId: 'offline-lr-1',
    author: 'TIE Land Research',
    dateLabel: 'NOV 19, 2026',
    body: 'Utility pole distance remains the fastest first-pass filter during rural land screening.',
    article: OFFLINE_LAND_REPORTS[0],
  },
];

@Injectable()
export class LandReportService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly translationService?: TranslationService
  ) {}

  private serializeArticleSummary(row: any) {
    const kindLabel = row.kind === LandReportKind.TOWN_GUIDE ? 'Town Guides' : 'Land Report';
    return {
      id: row.id,
      slug: row.slug,
      kind: row.kind,
      kindLabel,
      categoryLabel: row.categoryLabel,
      townGuideNumber: row.townGuideNumber || null,
      areaName: row.areaName || null,
      region: row.region || null,
      dateLabel: row.dateLabel,
      monthGroup: row.monthGroup,
      sortOrderLatest: row.sortOrderLatest,
      topScore: row.topScore,
      readTime: row.readTime,
      title: row.title,
      subtitle: row.subtitle,
      coverImage: row.coverImageUrl,
      coverImageUrl: row.coverImageUrl,
      keyTakeaways: Array.isArray(row.keyTakeaways) ? row.keyTakeaways : [],
    };
  }

  private serializeNote(note: any) {
    return {
      id: note.id,
      code: note.code,
      articleId: note.articleId,
      attachedArticleId: note.article?.slug || note.articleId,
      author: note.author,
      date: note.dateLabel,
      dateLabel: note.dateLabel,
      body: note.body,
      ...(note.article
        ? {
            article: {
              id: note.article.id,
              slug: note.article.slug,
              title: note.article.title,
              coverImageUrl: note.article.coverImageUrl,
              categoryLabel: note.article.categoryLabel,
              kind: note.article.kind,
            },
          }
        : {}),
    };
  }

  async getArticles(filter: LandReportFilterDto = {}) {
    const sortMode = filter.sort || LandReportSortOption.LATEST;
    const region = filter.region?.trim();
    const keyword = filter.q?.trim();

    if (this.prisma.isConnected) {
      const andConditions: Prisma.LandReportArticleWhereInput[] = [];

      if (filter.kind) {
        andConditions.push({ kind: filter.kind });
      }
      if (region) {
        andConditions.push({
          OR: [
            { region: { contains: region, mode: 'insensitive' } },
            { areaName: { contains: region, mode: 'insensitive' } },
          ],
        });
      }
      if (keyword) {
        andConditions.push({
          OR: [
            { title: { contains: keyword, mode: 'insensitive' } },
            { subtitle: { contains: keyword, mode: 'insensitive' } },
            { areaName: { contains: keyword, mode: 'insensitive' } },
            { region: { contains: keyword, mode: 'insensitive' } },
          ],
        });
      }

      const whereClause: Prisma.LandReportArticleWhereInput =
        andConditions.length > 0 ? { AND: andConditions } : {};

      const orderBy: Prisma.LandReportArticleOrderByWithRelationInput[] =
        sortMode === LandReportSortOption.TOP_SCORE
          ? [{ topScore: 'desc' }, { sortOrderLatest: 'desc' }]
          : [{ sortOrderLatest: 'desc' }];

      const rows = await this.prisma.landReportArticle.findMany({
        where: whereClause,
        orderBy,
      });

      let serialized = rows.map((r) => this.serializeArticleSummary(r));

      if (filter.locale && this.translationService && serialized.length > 0) {
        const overrides = await this.translationService.getCachedSummaryOverrides(
          'land_report',
          serialized.map((item) => item.slug),
          filter.locale
        );
        if (overrides.size > 0) {
          serialized = serialized.map((item) => {
            const ov = overrides.get(item.slug);
            if (!ov) return item;
            return {
              ...item,
              title: ov.title || item.title,
              subtitle: ov.subtitle || item.subtitle,
              categoryLabel: ov.categoryLabel || item.categoryLabel,
            };
          });
        }
      }

      return serialized;
    }

    let items = OFFLINE_LAND_REPORTS.filter((r) => {
      if (filter.kind && r.kind !== filter.kind) return false;
      if (region) {
        const regLower = region.toLowerCase();
        if (
          !(r.region || '').toLowerCase().includes(regLower) &&
          !(r.areaName || '').toLowerCase().includes(regLower)
        ) {
          return false;
        }
      }
      if (keyword) {
        const q = keyword.toLowerCase();
        const hay = `${r.title} ${r.subtitle} ${r.areaName || ''} ${r.region || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    items =
      sortMode === LandReportSortOption.TOP_SCORE
        ? [...items].sort((a, b) => b.topScore - a.topScore)
        : [...items].sort((a, b) => b.sortOrderLatest - a.sortOrderLatest);

    return items.map((r) => this.serializeArticleSummary(r));
  }

  async getNotes(filter: LandReportNotesFilterDto = {}) {
    if (this.prisma.isConnected) {
      const whereClause: Prisma.LandReportNoteWhereInput = {};
      if (filter.articleId?.trim()) {
        whereClause.articleId = filter.articleId.trim();
      }
      if (filter.articleSlug?.trim()) {
        whereClause.article = {
          slug: filter.articleSlug.trim(),
        };
      }

      const notes = await this.prisma.landReportNote.findMany({
        where: whereClause,
        orderBy: { createdAt: 'asc' },
        include: {
          article: {
            select: {
              id: true,
              slug: true,
              title: true,
              coverImageUrl: true,
              categoryLabel: true,
              kind: true,
            },
          },
        },
      });

      return notes.map((n) => this.serializeNote(n));
    }

    return OFFLINE_LAND_NOTES.filter((n) => {
      if (filter.articleId && n.articleId !== filter.articleId) return false;
      if (filter.articleSlug && n.article.slug !== filter.articleSlug) return false;
      return true;
    }).map((n) => this.serializeNote(n));
  }

  async getArticleBySlugOrId(slugOrId: string, locale?: SupportedLocale) {
    const key = slugOrId.trim();
    if (this.prisma.isConnected) {
      const found = await this.prisma.landReportArticle.findFirst({
        where: {
          OR: [{ slug: key }, { id: key }],
        },
        include: {
          notes: {
            orderBy: { createdAt: 'asc' },
          },
        },
      });

      if (!found) {
        throw new NotFoundException(
          `Land Report article "${slugOrId}" was not found.`
        );
      }

      const baseSummary = this.serializeArticleSummary(found);
      const rawSections = Array.isArray(found.sections) ? found.sections : [];
      const rawTakeaways = Array.isArray(found.keyTakeaways) ? found.keyTakeaways : [];

      if (locale && this.translationService) {
        // Strictly use canonical found.slug so id vs slug lookups share a single cache row & single-flight lock
        const localized = await this.translationService.resolveLandReportLocalization({
          canonicalSlug: found.slug,
          title: found.title,
          subtitle: found.subtitle,
          categoryLabel: found.categoryLabel,
          keyTakeaways: rawTakeaways,
          sections: rawSections,
          targetLocale: locale,
        });

        return {
          ...baseSummary,
          title: localized.title,
          subtitle: localized.subtitle,
          categoryLabel: localized.categoryLabel,
          keyTakeaways: localized.keyTakeaways,
          sections: localized.sections,
          notes: found.notes.map((n) =>
            this.serializeNote({
              ...n,
              article: {
                id: found.id,
                slug: found.slug,
                title: localized.title,
                coverImageUrl: found.coverImageUrl,
                categoryLabel: localized.categoryLabel,
                kind: found.kind,
              },
            })
          ),
          translationMeta: localized.translationMeta,
        };
      }

      return {
        ...baseSummary,
        sections: rawSections,
        notes: found.notes.map((n) =>
          this.serializeNote({
            ...n,
            article: {
              id: found.id,
              slug: found.slug,
              title: found.title,
              coverImageUrl: found.coverImageUrl,
              categoryLabel: found.categoryLabel,
              kind: found.kind,
            },
          })
        ),
      };
    }

    const fallback = OFFLINE_LAND_REPORTS.find(
      (r) => r.slug === key || r.id === key
    );
    if (!fallback) {
      throw new NotFoundException(
        `Land Report article "${slugOrId}" was not found.`
      );
    }

    return {
      ...this.serializeArticleSummary(fallback),
      sections: fallback.sections,
      notes: OFFLINE_LAND_NOTES.filter((n) => n.articleId === fallback.id).map((n) =>
        this.serializeNote(n)
      ),
    };
  }
}
