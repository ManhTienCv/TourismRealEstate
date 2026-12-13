import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { TranslationService } from '../translation/translation.service';
import type { SupportedLocale } from '../translation/translation.types';
import { GuidesFilterDto } from './dto/guides-filter.dto';

const OFFLINE_GUIDE_CATEGORIES = [
  { id: 'cat-ideas', slug: 'ideas', title: 'Ideas', sortOrder: 1, articleCount: 2 },
  { id: 'cat-design', slug: 'design', title: 'Design', sortOrder: 2, articleCount: 1 },
  { id: 'cat-construction', slug: 'construction', title: 'Construction', sortOrder: 3, articleCount: 1 },
  { id: 'cat-financing', slug: 'financing', title: 'Financing', sortOrder: 4, articleCount: 1 },
  { id: 'cat-land-guides', slug: 'land-guides', title: 'Land Guides', sortOrder: 5, articleCount: 1 },
];

const OFFLINE_GUIDE_ARTICLES = [
  {
    id: 'guide-forever-homes',
    slug: 'designing-forever-homes-for-forever',
    title: 'Designing Forever Homes for Forever',
    publishedDate: '2026-09-04',
    publishedAt: new Date('2026-09-04T00:00:00.000Z'),
    author: 'Wayne Congar',
    heroImageUrl: 'https://cdn.sanity.io/images/xi1ruvdt/production/18827c3064d61f09636fd3357f09b11cdebf3704-1920x1080.jpg',
    excerpt: 'We build our fair share of forever homes, which means we are constantly thinking about aging in place.',
    categories: [{ id: 'cat-design', slug: 'design', title: 'Design' }],
    contentBlocks: [{ _type: 'block', style: 'normal', children: [{ _type: 'span', text: 'Sample block' }] }],
  },
  {
    id: 'guide-rural-frontier',
    slug: 'rural-is-the-new-frontier',
    title: 'Rural Is the New Frontier',
    publishedDate: '2026-09-04',
    publishedAt: new Date('2026-09-04T00:00:00.000Z'),
    author: 'Wayne Congar',
    heroImageUrl: 'https://cdn.sanity.io/images/xi1ruvdt/production/0f5263dfe5a28414c0af35a27e244a75b3bdae26-1920x1439.jpg',
    excerpt: 'I think the future is in the countryside.',
    categories: [{ id: 'cat-ideas', slug: 'ideas', title: 'Ideas' }],
    contentBlocks: [{ _type: 'block', style: 'normal', children: [{ _type: 'span', text: 'Rural frontier' }] }],
  },
];

@Injectable()
export class GuidesService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly translationService?: TranslationService
  ) {}

  private serializeSummary(row: any) {
    const categories = Array.isArray(row.categories)
      ? row.categories.map((rel: any) =>
          rel.guideCategory
            ? {
                id: rel.guideCategory.id,
                slug: rel.guideCategory.slug,
                title: rel.guideCategory.title,
              }
            : rel
        )
      : [];

    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      date: row.publishedDate || '',
      publishedDate: row.publishedDate || '',
      publishedAt: row.publishedAt || null,
      author: row.author || 'TIE',
      heroImage: row.heroImageUrl || '',
      heroImageUrl: row.heroImageUrl || '',
      excerpt: row.excerpt || '',
      categories,
    };
  }

  async getCategories() {
    if (this.prisma.isConnected) {
      const categories = await this.prisma.guideCategory.findMany({
        orderBy: { sortOrder: 'asc' },
        include: {
          _count: {
            select: { articles: true },
          },
        },
      });

      return categories.map((cat) => ({
        id: cat.id,
        slug: cat.slug,
        title: cat.title,
        sortOrder: cat.sortOrder,
        articleCount: cat._count.articles,
      }));
    }

    return OFFLINE_GUIDE_CATEGORIES;
  }

  async getGuides(filter: GuidesFilterDto = {}) {
    const page = Math.max(1, Number(filter.page ?? 1));
    const limit = Math.min(50, Math.max(1, Number(filter.limit ?? 12)));
    const categorySlug =
      filter.category && filter.category.trim().toLowerCase() !== 'all'
        ? filter.category.trim().toLowerCase()
        : undefined;
    const keyword = filter.q?.trim() || undefined;

    if (this.prisma.isConnected) {
      const whereClause: Prisma.GuideArticleWhereInput = {};

      if (categorySlug) {
        whereClause.categories = {
          some: {
            guideCategory: {
              slug: {
                equals: categorySlug,
                mode: 'insensitive',
              },
            },
          },
        };
      }

      if (keyword) {
        whereClause.OR = [
          { title: { contains: keyword, mode: 'insensitive' } },
          { excerpt: { contains: keyword, mode: 'insensitive' } },
        ];
      }

      const [total, rows] = await this.prisma.$transaction([
        this.prisma.guideArticle.count({ where: whereClause }),
        this.prisma.guideArticle.findMany({
          where: whereClause,
          orderBy: [
            { publishedAt: 'desc' },
            { publishedDate: 'desc' },
            { createdAt: 'asc' },
          ],
          skip: (page - 1) * limit,
          take: limit,
          select: {
            id: true,
            slug: true,
            title: true,
            publishedDate: true,
            publishedAt: true,
            author: true,
            heroImageUrl: true,
            excerpt: true,
            categories: {
              include: {
                guideCategory: {
                  select: { id: true, slug: true, title: true },
                },
              },
            },
          },
        }),
      ]);

      const totalPages = Math.max(1, Math.ceil(total / limit));
      let items = rows.map((r) => this.serializeSummary(r));

      if (filter.locale && this.translationService && items.length > 0) {
        const overrides = await this.translationService.getCachedSummaryOverrides(
          'guide',
          items.map((item) => item.slug),
          filter.locale
        );
        if (overrides.size > 0) {
          items = items.map((item) => {
            const ov = overrides.get(item.slug);
            if (!ov) return item;
            return {
              ...item,
              title: ov.title || item.title,
              excerpt: ov.excerpt || item.excerpt,
            };
          });
        }
      }

      return {
        items,
        meta: {
          total,
          page,
          limit,
          totalPages,
        },
      };
    }

    const filtered = OFFLINE_GUIDE_ARTICLES.filter((art) => {
      if (categorySlug && !art.categories.some((c) => c.slug === categorySlug)) {
        return false;
      }
      if (keyword) {
        const q = keyword.toLowerCase();
        if (
          !art.title.toLowerCase().includes(q) &&
          !art.excerpt.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    }).map((art) => this.serializeSummary(art));

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const start = (page - 1) * limit;
    return {
      items: filtered.slice(start, start + limit),
      meta: { total, page, limit, totalPages },
    };
  }

  async getGuideBySlug(slug: string, locale?: SupportedLocale) {
    if (this.prisma.isConnected) {
      const found = await this.prisma.guideArticle.findUnique({
        where: { slug },
        include: {
          categories: {
            include: {
              guideCategory: {
                select: { id: true, slug: true, title: true },
              },
            },
          },
        },
      });

      if (!found) {
        throw new NotFoundException(`Guide article with slug "${slug}" was not found.`);
      }

      const categoryIds = found.categories.map((c) => c.guideCategoryId);
      const relatedRows =
        categoryIds.length > 0
          ? await this.prisma.guideArticle.findMany({
              where: {
                slug: { not: slug },
                categories: {
                  some: {
                    guideCategoryId: { in: categoryIds },
                  },
                },
              },
              orderBy: [{ publishedAt: 'desc' }, { publishedDate: 'desc' }],
              take: 3,
              select: {
                id: true,
                slug: true,
                title: true,
                publishedDate: true,
                publishedAt: true,
                author: true,
                heroImageUrl: true,
                excerpt: true,
                categories: {
                  include: {
                    guideCategory: {
                      select: { id: true, slug: true, title: true },
                    },
                  },
                },
              },
            })
          : [];

      const blocks = Array.isArray(found.contentBlocks) ? found.contentBlocks : [];
      const baseSummary = this.serializeSummary(found);
      let relatedArticles = relatedRows.map((r) => this.serializeSummary(r));

      if (locale && this.translationService) {
        const localized = await this.translationService.resolveGuideLocalization({
          slug: found.slug,
          title: found.title,
          excerpt: found.excerpt,
          contentBlocks: blocks,
          targetLocale: locale,
        });

        if (relatedArticles.length > 0) {
          const relOverrides = await this.translationService.getCachedSummaryOverrides(
            'guide',
            relatedArticles.map((r) => r.slug),
            locale
          );
          if (relOverrides.size > 0) {
            relatedArticles = relatedArticles.map((r) => {
              const ov = relOverrides.get(r.slug);
              if (!ov) return r;
              return {
                ...r,
                title: ov.title || r.title,
                excerpt: ov.excerpt || r.excerpt,
              };
            });
          }
        }

        return {
          ...baseSummary,
          title: localized.title,
          excerpt: localized.excerpt ?? baseSummary.excerpt,
          contentBlocks: localized.contentBlocks,
          content: localized.contentBlocks,
          relatedArticles,
          translationMeta: localized.translationMeta,
        };
      }

      return {
        ...baseSummary,
        contentBlocks: blocks,
        content: blocks,
        relatedArticles,
      };
    }

    const fallback = OFFLINE_GUIDE_ARTICLES.find((a) => a.slug === slug);
    if (!fallback) {
      throw new NotFoundException(`Guide article with slug "${slug}" was not found.`);
    }

    return {
      ...this.serializeSummary(fallback),
      contentBlocks: fallback.contentBlocks,
      content: fallback.contentBlocks,
      relatedArticles: [],
    };
  }
}
