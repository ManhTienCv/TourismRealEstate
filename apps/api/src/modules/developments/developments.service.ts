import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { parseBboxParam, parseRadiusParams } from '../../common/spatial-query.util';
import { PrismaService } from '../../prisma/prisma.service';
import { TranslationService } from '../translation/translation.service';
import type { SupportedLocale } from '../translation/translation.types';
import { DevelopmentsFilterDto } from './dto/developments-filter.dto';

const OFFLINE_DEVELOPMENTS_FALLBACK = [
  {
    id: 'dev-barbara-drive',
    title: 'Barbara Drive',
    slug: 'barbara-drive',
    readableLocation: 'Callicoon, NY',
    summary:
      'A beautiful lot located on top of a forested hill near the town of Callicoon, just over a 2-hour drive from New York City.',
    imageUrl:
      'https://cdn.sanity.io/images/xi1ruvdt/production/ef7e94681ee9de81a3a06b626b543c2926eb76b4-2859x1608.jpg',
    isCustomHtml: false,
    categoriesJson: [],
    latitude: 41.7671873,
    longitude: -75.0562193,
  },
  {
    id: 'dev-canoe-hill',
    title: 'Canoe Hill',
    slug: 'canoe-hill',
    readableLocation: 'Saugerties, NY',
    summary:
      'A development opportunity for someone looking at a beautifully designed experience that will stand out on the rental market.',
    imageUrl:
      'https://cdn.sanity.io/images/xi1ruvdt/production/1159fe243b18c5b35cd5a42aaef8496424784adf-2091x1394.jpg',
    isCustomHtml: false,
    categoriesJson: [{ id: 'cat-inv', title: 'Investment Property', slug: 'investment-property' }],
    latitude: 42.0775906,
    longitude: -73.9529126,
  },
];

@Injectable()
export class DevelopmentsService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly translationService?: TranslationService
  ) {}

  private matchesCategory(row: any, category?: string): boolean {
    if (!category || !category.trim()) return true;
    const target = category.trim().toLowerCase();
    const categories: Array<{ id?: string; title?: string; slug?: string }> = Array.isArray(
      row.categoriesJson
    )
      ? row.categoriesJson
      : [];

    const inJson = categories.some((c) => {
      const title = (c.title || '').trim().toLowerCase();
      const slug = (c.slug || '').trim().toLowerCase();
      const normalizedTitle = title.replace(/\s+/g, '-');
      return title === target || slug === target || normalizedTitle === target;
    });

    if (inJson) return true;
    if (row.housingSolution?.slug?.toLowerCase() === target) return true;
    if (row.standardPlan?.slug?.toLowerCase() === target) return true;
    return false;
  }

  private serializeSummary(row: any, distanceKm?: number) {
    const lat = typeof row.latitude === 'number' ? row.latitude : null;
    const lng = typeof row.longitude === 'number' ? row.longitude : null;
    const categories = Array.isArray(row.categoriesJson) ? row.categoriesJson : [];

    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      readableLocation: row.readableLocation,
      summary: row.summary || '',
      image: row.imageUrl,
      imageUrl: row.imageUrl,
      isCustomHtml: Boolean(row.isCustomHtml),
      categories,
      latitude: lat,
      longitude: lng,
      location: lat !== null && lng !== null ? { lat, lng } : null,
      standardPlan: row.standardPlan || null,
      housingSolution: row.housingSolution || null,
      ...(distanceKm !== undefined ? { distanceKm } : {}),
    };
  }

  async getDevelopments(filter: DevelopmentsFilterDto = {}) {
    const parsedBbox = parseBboxParam(filter.bbox);
    const parsedRadius = parseRadiusParams({
      lat: filter.lat,
      lng: filter.lng,
      radiusKm: filter.radiusKm,
    });
    const shouldPaginate = filter.page !== undefined || filter.limit !== undefined;
    const page = filter.page ?? 1;
    const limit = filter.limit ?? 14;

    if (this.prisma.isConnected) {
      let allowedIds: Set<string> | null = null;
      const distanceMap = new Map<string, number>();

      if (parsedBbox) {
        const bboxRows = await this.prisma.$queryRaw<Array<{ id: string }>>(Prisma.sql`
          SELECT id
          FROM development_opportunities
          WHERE geom IS NOT NULL
            AND geom && ST_MakeEnvelope(${parsedBbox.minLng}, ${parsedBbox.minLat}, ${parsedBbox.maxLng}, ${parsedBbox.maxLat}, 4326)
            AND ST_Intersects(
              geom,
              ST_MakeEnvelope(${parsedBbox.minLng}, ${parsedBbox.minLat}, ${parsedBbox.maxLng}, ${parsedBbox.maxLat}, 4326)
            )
        `);
        allowedIds = new Set(bboxRows.map((r) => r.id));
      }

      if (parsedRadius) {
        const radiusMeters = parsedRadius.radiusKm * 1000.0;
        const radiusRows = await this.prisma.$queryRaw<
          Array<{ id: string; distanceKm: number }>
        >(Prisma.sql`
          SELECT
            id,
            ROUND((
              ST_Distance(
                geom::geography,
                ST_SetSRID(ST_MakePoint(${parsedRadius.lng}, ${parsedRadius.lat}), 4326)::geography
              ) / 1000.0
            )::numeric, 2)::double precision AS "distanceKm"
          FROM development_opportunities
          WHERE geom IS NOT NULL
            AND geom && ST_Expand(
              ST_SetSRID(ST_MakePoint(${parsedRadius.lng}, ${parsedRadius.lat}), 4326),
              (${parsedRadius.radiusKm} / 109.0) / GREATEST(0.15, COS(RADIANS(${parsedRadius.lat})))
            )
            AND ST_DWithin(
              geom::geography,
              ST_SetSRID(ST_MakePoint(${parsedRadius.lng}, ${parsedRadius.lat}), 4326)::geography,
              ${radiusMeters}
            )
          ORDER BY "distanceKm" ASC
        `);

        const radiusIdSet = new Set<string>();
        for (const row of radiusRows) {
          radiusIdSet.add(row.id);
          distanceMap.set(row.id, Number(row.distanceKm));
        }

        if (allowedIds === null) {
          allowedIds = radiusIdSet;
        } else {
          allowedIds = new Set(
            Array.from(allowedIds).filter((id) => radiusIdSet.has(id))
          );
        }
      }

      const whereClause: Prisma.DevelopmentOpportunityWhereInput = {};
      if (allowedIds !== null) {
        whereClause.id = { in: Array.from(allowedIds) };
      }

      const rows = await this.prisma.developmentOpportunity.findMany({
        where: whereClause,
        select: {
          id: true,
          title: true,
          slug: true,
          readableLocation: true,
          summary: true,
          imageUrl: true,
          isCustomHtml: true,
          categoriesJson: true,
          latitude: true,
          longitude: true,
          standardPlan: {
            select: { id: true, slug: true, name: true },
          },
          housingSolution: {
            select: { id: true, slug: true, name: true },
          },
          createdAt: true,
        },
        orderBy: { createdAt: 'asc' },
      });

      let filtered = rows
        .filter((row) => this.matchesCategory(row, filter.category))
        .map((row) => this.serializeSummary(row, distanceMap.get(row.id)));

      if (parsedRadius) {
        filtered = filtered.sort(
          (a, b) =>
            (a.distanceKm ?? Number.MAX_SAFE_INTEGER) -
            (b.distanceKm ?? Number.MAX_SAFE_INTEGER)
        );
      }

      if (filter.locale && this.translationService && filtered.length > 0) {
        const overrides = await this.translationService.getCachedSummaryOverrides(
          'development',
          filtered.map((item) => item.slug),
          filter.locale
        );
        if (overrides.size > 0) {
          filtered = filtered.map((item) => {
            const ov = overrides.get(item.slug);
            if (!ov) return item;
            return {
              ...item,
              title: ov.title || item.title,
              readableLocation: ov.readableLocation || item.readableLocation,
              summary: ov.summary || item.summary,
            };
          });
        }
      }

      if (shouldPaginate) {
        const total = filtered.length;
        const totalPages = Math.max(1, Math.ceil(total / limit));
        const start = (page - 1) * limit;
        return {
          items: filtered.slice(start, start + limit),
          meta: { total, page, limit, totalPages },
        };
      }

      return filtered;
    }

    const fallbackItems = OFFLINE_DEVELOPMENTS_FALLBACK.filter((r) =>
      this.matchesCategory(r, filter.category)
    ).map((r) => this.serializeSummary(r));

    if (shouldPaginate) {
      const total = fallbackItems.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const start = (page - 1) * limit;
      return {
        items: fallbackItems.slice(start, start + limit),
        meta: { total, page, limit, totalPages },
      };
    }

    return fallbackItems;
  }

  async getDevelopmentBySlug(slug: string, locale?: SupportedLocale) {
    if (this.prisma.isConnected) {
      const found = await this.prisma.developmentOpportunity.findUnique({
        where: { slug },
        include: {
          standardPlan: {
            select: {
              id: true,
              slug: true,
              name: true,
              tagline: true,
              sqftArea: true,
              bedrooms: true,
              bathrooms: true,
              exteriorImageUrl: true,
              axon3dImageUrl: true,
            },
          },
          housingSolution: {
            select: {
              id: true,
              slug: true,
              name: true,
              tagline: true,
            },
          },
        },
      });

      if (!found) {
        throw new NotFoundException(
          `Development opportunity with slug "${slug}" was not found.`
        );
      }

      let nearbyDevelopments: Array<Record<string, unknown>> = [];
      if (found.latitude !== null && found.longitude !== null) {
        try {
          nearbyDevelopments = await this.prisma.$queryRaw<
            Array<Record<string, unknown>>
          >(Prisma.sql`
            SELECT
              d.id,
              d.slug,
              d.title,
              d.readable_location AS "readableLocation",
              d.image_url AS "imageUrl",
              d.latitude,
              d.longitude,
              ROUND((
                ST_Distance(d.geom::geography, target.geom::geography) / 1000.0
              )::numeric, 2)::double precision AS "distanceKm"
            FROM development_opportunities d
            CROSS JOIN (
              SELECT geom
              FROM development_opportunities
              WHERE slug = ${slug} AND geom IS NOT NULL
              LIMIT 1
            ) target
            WHERE d.slug <> ${slug}
              AND d.geom IS NOT NULL
            ORDER BY d.geom::geography <-> target.geom::geography
            LIMIT 3
          `);
        } catch {
          nearbyDevelopments = [];
        }
      }

      const baseSummary = this.serializeSummary(found);
      const rawModules = Array.isArray(found.pageModulesJson) ? found.pageModulesJson : [];

      if (locale && this.translationService) {
        const localized = await this.translationService.resolveDevelopmentLocalization({
          slug: found.slug,
          title: found.title,
          readableLocation: found.readableLocation,
          summary: found.summary,
          tabbedNav: found.tabbedNavJson ?? null,
          pageModules: rawModules,
          targetLocale: locale,
        });

        return {
          ...baseSummary,
          title: localized.title,
          readableLocation: localized.readableLocation,
          summary: localized.summary ?? baseSummary.summary,
          tabbedNav: localized.tabbedNav ?? null,
          pageModules: localized.pageModules,
          customHtml: found.customHtml ?? null,
          seo: found.seoJson ?? null,
          nearbyDevelopments,
          translationMeta: localized.translationMeta,
        };
      }

      return {
        ...baseSummary,
        tabbedNav: found.tabbedNavJson ?? null,
        pageModules: rawModules,
        customHtml: found.customHtml ?? null,
        seo: found.seoJson ?? null,
        nearbyDevelopments,
      };
    }

    const fallback = OFFLINE_DEVELOPMENTS_FALLBACK.find((d) => d.slug === slug);
    if (!fallback) {
      throw new NotFoundException(
        `Development opportunity with slug "${slug}" was not found.`
      );
    }

    return {
      ...this.serializeSummary(fallback),
      tabbedNav: null,
      pageModules: [],
      customHtml: null,
      seo: null,
      nearbyDevelopments: [],
    };
  }
}
