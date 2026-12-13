import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  HousingSolution as SharedHousingSolution,
  HousingSolutionSlug,
  PortfolioProject as SharedPortfolioProject,
  SEED_HOUSING_SOLUTIONS,
  SEED_PORTFOLIO_PROJECTS,
  SEED_STANDARD_PLANS,
  StandardPlan as SharedStandardPlan,
  StandardPlanSlug,
} from '@tie/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { TranslationService } from '../translation/translation.service';
import type { SupportedLocale } from '../translation/translation.types';
import { PortfolioFilterDto } from './dto/portfolio-filter.dto';
import { StandardSortOption, StandardsFilterDto } from './dto/standards-filter.dto';

interface ParsedBbox {
  minLng: number;
  minLat: number;
  maxLng: number;
  maxLat: number;
}

interface ParsedRadius {
  lat: number;
  lng: number;
  radiusKm: number;
}

@Injectable()
export class CatalogService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly translationService?: TranslationService
  ) {}

  private serializeSolution(dbSol: any, linkedDbPlans?: any[]): SharedHousingSolution & Record<string, any> {
    const sharedFallback = SEED_HOUSING_SOLUTIONS.find((s) => s.slug === dbSol.slug);
    const meta = (dbSol.metadataJson && typeof dbSol.metadataJson === 'object'
      ? dbSol.metadataJson
      : {}) as Record<string, any>;

    const idealPlans: string[] = Array.isArray(meta.idealPlans)
      ? meta.idealPlans
      : linkedDbPlans?.length
      ? linkedDbPlans.map((p) => p.slug)
      : sharedFallback?.idealPlans || [];

    const recommendedBudget =
      meta.recommendedBudget ||
      sharedFallback?.recommendedBudget || {
        min: 300000,
        max: 650000,
        currency: 'USD',
      };

    const keyBenefits: string[] = Array.isArray(meta.keyBenefits)
      ? meta.keyBenefits
      : sharedFallback?.keyBenefits || [];

    return {
      id: dbSol.id,
      slug: dbSol.slug as HousingSolutionSlug,
      title: dbSol.name,
      name: dbSol.name,
      subtitle: dbSol.tagline,
      tagline: dbSol.tagline,
      description: dbSol.description,
      buyerPersona: dbSol.buyerPersona || sharedFallback?.buyerPersona || '',
      idealPlans,
      recommendedBudget,
      keyBenefits,
      heroImageUrl: dbSol.heroImageUrl || sharedFallback?.heroImageUrl || '',
      accentColor: dbSol.accentColor || sharedFallback?.accentColor || '#2C4A3E',
      svgIconUrl: dbSol.svgIconUrl,
      ...(linkedDbPlans
        ? { standardPlans: linkedDbPlans.map((p) => this.serializePlan(p)) }
        : {}),
    };
  }

  private serializePlan(
    dbPlan: any,
    compatibleDbSolutions?: any[],
    realizedDbProjects?: any[]
  ): SharedStandardPlan & Record<string, any> {
    const sharedFallback = SEED_STANDARD_PLANS.find((p) => p.slug === dbPlan.slug);
    const specs = (dbPlan.specsJson && typeof dbPlan.specsJson === 'object'
      ? dbPlan.specsJson
      : {}) as Record<string, any>;

    const sqft = Number(dbPlan.sqftArea ?? sharedFallback?.sqft ?? 0);
    const baseCostPerSqft = Number(dbPlan.baseCostPerSqft ?? 300);
    const baseHardCost =
      Number(dbPlan.baseHardCost) > 0
        ? Number(dbPlan.baseHardCost)
        : sharedFallback?.baseHardCost ?? Math.round(sqft * baseCostPerSqft);

    const idealSolutions: string[] = Array.isArray(specs.idealSolutions)
      ? specs.idealSolutions
      : compatibleDbSolutions?.length
      ? compatibleDbSolutions.map((s) => s.slug)
      : sharedFallback?.idealSolutions || [];

    return {
      id: dbPlan.id,
      slug: dbPlan.slug as StandardPlanSlug,
      name: dbPlan.name,
      code: dbPlan.code || sharedFallback?.code || dbPlan.slug.toUpperCase(),
      tagline: dbPlan.tagline,
      description: dbPlan.description || sharedFallback?.description || dbPlan.tagline,
      sqft,
      sqftArea: sqft,
      bedrooms: Number(dbPlan.bedrooms),
      bathrooms: Number(dbPlan.bathrooms),
      moduleCount: Number(dbPlan.moduleCount ?? specs.moduleCount ?? sharedFallback?.moduleCount ?? 1),
      footprint: specs.footprint || sharedFallback?.footprint || { widthFt: 20, lengthFt: 40 },
      ceilingHeightFt: Number(specs.ceilingHeightFt ?? sharedFallback?.ceilingHeightFt ?? 12),
      baseHardCost,
      baseCostPerSqft,
      baseTimelineWeeks: Number(dbPlan.baseTimelineWeeks ?? sharedFallback?.baseTimelineWeeks ?? 18),
      exteriorImageUrl: dbPlan.exteriorImageUrl,
      axon3dImageUrl: dbPlan.axon3dImageUrl,
      floorPlanUrl: dbPlan.floorplan2dUrl,
      floorplan2dUrl: dbPlan.floorplan2dUrl,
      interiorImages: Array.isArray(specs.interiorImages)
        ? specs.interiorImages
        : sharedFallback?.interiorImages || [],
      features: Array.isArray(specs.features)
        ? specs.features
        : sharedFallback?.features || [],
      idealSolutions,
      architecturalNotes: specs.architecturalNotes || sharedFallback?.architecturalNotes || '',
      specsJson: specs,
      ...(compatibleDbSolutions
        ? {
            compatibleSolutions: compatibleDbSolutions.map((s) => this.serializeSolution(s)),
          }
        : {}),
      ...(realizedDbProjects
        ? {
            realizedProjects: realizedDbProjects.map((proj) =>
              this.serializePortfolioProject(proj)
            ),
          }
        : {}),
    };
  }

  private serializePortfolioProject(
    dbProj: any,
    extra?: { distanceKm?: number; includeDetail?: boolean; nearbyProjects?: any[] }
  ): SharedPortfolioProject & Record<string, any> {
    const rawGallery = Array.isArray(dbProj.galleryUrls) ? dbProj.galleryUrls : [];
    const galleryStrings = rawGallery
      .map((item: any) => (typeof item === 'string' ? item : item?.url))
      .filter((u: any): u is string => typeof u === 'string' && u.length > 0);

    const categories = Array.isArray(dbProj.categoriesJson) ? dbProj.categoriesJson : [];
    const meta = (dbProj.metadataJson && typeof dbProj.metadataJson === 'object'
      ? dbProj.metadataJson
      : {}) as Record<string, any>;

    const locationParts = String(dbProj.location || '').split(',');
    const stateOrRegion =
      locationParts.length > 1 ? locationParts[locationParts.length - 1].trim() : dbProj.location || '';

    const standardSlug = (dbProj.standardPlan?.slug || 'medium-bar') as StandardPlanSlug;
    const standardName = dbProj.standardPlan?.name || 'Custom';
    const solutionSlug = (dbProj.housingSolution?.slug || 'second-home') as HousingSolutionSlug;
    const solutionTitle = dbProj.housingSolution?.name || 'Second Home';
    const sqft = Number(dbProj.actualSqft ?? 0);

    const result: SharedPortfolioProject & Record<string, any> = {
      id: dbProj.id,
      slug: dbProj.slug,
      title: dbProj.title,
      subtitle: `${standardName} — ${dbProj.location}`,
      location: dbProj.location,
      readableLocation: dbProj.location,
      country: typeof dbProj.country === 'string' && dbProj.country ? dbProj.country : 'US',
      regionCode: typeof dbProj.regionCode === 'string' ? dbProj.regionCode : null,
      isFeatured: Boolean(dbProj.isFeatured),
      sortOrder: typeof dbProj.sortOrder === 'number' ? dbProj.sortOrder : 999,
      stateOrRegion,
      status: dbProj.status || 'Completed',
      completedYear:
        typeof meta.completedYear === 'number' && Number.isFinite(meta.completedYear)
          ? meta.completedYear
          : 2026,
      durationMonths: 6,
      standardPlanSlug: standardSlug,
      standardPlanName: standardName,
      housingSolutionSlug: solutionSlug,
      housingSolutionTitle: solutionTitle,
      totalCost: sqft > 0 ? Math.round(sqft * 310) : 450000,
      sqft,
      actualSqft: sqft,
      areaM2:
        typeof meta.areaM2 === 'number' && Number.isFinite(meta.areaM2)
          ? meta.areaM2
          : sqft > 0
          ? Math.round(sqft / 10.7639)
          : null,
      architect: typeof meta.architect === 'string' ? meta.architect : null,
      sourceUrl: typeof meta.sourceUrl === 'string' ? meta.sourceUrl : null,
      bedrooms: dbProj.bedrooms !== null && dbProj.bedrooms !== undefined ? Number(dbProj.bedrooms) : 2,
      bathrooms: dbProj.bathrooms !== null && dbProj.bathrooms !== undefined ? Number(dbProj.bathrooms) : 2,
      heroImage: dbProj.heroImageUrl,
      heroImageUrl: dbProj.heroImageUrl,
      image: dbProj.heroImageUrl,
      mobileImageUrl: dbProj.mobileImageUrl || null,
      mobileImage: dbProj.mobileImageUrl || null,
      hidePage: Boolean(dbProj.hidePage),
      gallery: galleryStrings,
      galleryUrls: rawGallery,
      categories,
      latitude: typeof dbProj.latitude === 'number' ? dbProj.latitude : null,
      longitude: typeof dbProj.longitude === 'number' ? dbProj.longitude : null,
      coordinates:
        typeof dbProj.latitude === 'number' && typeof dbProj.longitude === 'number'
          ? { lat: dbProj.latitude, lng: dbProj.longitude }
          : null,
      clientQuote: {
        quote: dbProj.clientQuote || '',
        author: dbProj.clientName || 'TIE Client',
        role: 'Homeowner',
        city: dbProj.location || '',
      },
      specs: {
        foundation: 'Engineered Pier & Frost Wall',
        cladding: 'Thermally Modified Timber & Standing Seam',
        roof: 'Standing Seam Metal',
        interiorFinish: 'Nordic Birch & White Oak',
        offGrid: false,
      },
      narrative: [],
      keyOutcomes: [],
    };

    if (extra?.distanceKm !== undefined) {
      result.distanceKm = extra.distanceKm;
    }

    if (extra?.includeDetail) {
      result.pageModules = dbProj.pageModulesJson ?? [];
      result.seo = meta.seo ?? null;
      result.nearbyProjects = extra.nearbyProjects ?? [];
    }

    return result;
  }

  private parseBbox(rawBbox?: string): ParsedBbox | null {
    if (rawBbox === undefined || rawBbox === null || rawBbox.trim() === '') {
      return null;
    }
    const parts = rawBbox.split(',').map((s) => s.trim());
    if (parts.length !== 4) {
      throw new BadRequestException(
        'Invalid bbox format. Expected "minLng,minLat,maxLng,maxLat" with 4 numeric values.'
      );
    }
    const nums = parts.map((p) => Number(p));
    if (nums.some((n) => !Number.isFinite(n))) {
      throw new BadRequestException(
        'Invalid bbox coordinates. All 4 bbox values must be valid finite numbers.'
      );
    }
    const [minLng, minLat, maxLng, maxLat] = nums;
    if (minLng < -180 || maxLng > 180 || minLat < -90 || maxLat > 90) {
      throw new BadRequestException(
        'Invalid bbox range. Longitude must be in [-180, 180] and latitude in [-90, 90].'
      );
    }
    if (minLng >= maxLng || minLat >= maxLat) {
      throw new BadRequestException(
        'Invalid bbox bounds: minLng must be < maxLng and minLat must be < maxLat.'
      );
    }
    return { minLng, minLat, maxLng, maxLat };
  }

  private parseRadius(filter: PortfolioFilterDto): ParsedRadius | null {
    const hasLat = filter.lat !== undefined && filter.lat !== null;
    const hasLng = filter.lng !== undefined && filter.lng !== null;
    const hasRadius = filter.radiusKm !== undefined && filter.radiusKm !== null;

    if (!hasLat && !hasLng && !hasRadius) {
      return null;
    }
    if (!hasLat || !hasLng || !hasRadius) {
      throw new BadRequestException(
        'Spatial radius query requires all three parameters: lat, lng, and radiusKm.'
      );
    }
    const lat = Number(filter.lat);
    const lng = Number(filter.lng);
    const radiusKm = Number(filter.radiusKm);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      !Number.isFinite(radiusKm) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180 ||
      radiusKm <= 0
    ) {
      throw new BadRequestException(
        'Invalid spatial radius parameters: lat in [-90, 90], lng in [-180, 180], radiusKm > 0.'
      );
    }
    return { lat, lng, radiusKm };
  }

  private matchesAttributeFilters(item: Record<string, any>, filter: PortfolioFilterDto): boolean {
    if (filter.includeHidden === false && item.hidePage) {
      return false;
    }

    if (filter.country && filter.country !== 'ALL') {
      const targetCountry = filter.country.trim().toUpperCase();
      const itemCountry = String(item.country || 'US').trim().toUpperCase();
      if (itemCountry !== targetCountry) {
        return false;
      }
    }

    if (filter.regionCode) {
      const targetRegion = filter.regionCode.trim().toUpperCase();
      const itemRegion = String(item.regionCode || '').trim().toUpperCase();
      if (itemRegion !== targetRegion) {
        return false;
      }
    }

    const categories: Array<{ id?: string; title?: string }> = Array.isArray(item.categories)
      ? item.categories
      : [];
    const catTitlesLower = categories.map((c) => (c.title || '').trim().toLowerCase());

    if (filter.solution) {
      const target = filter.solution.trim().toLowerCase();
      const slugMatch = (item.housingSolutionSlug || '').toLowerCase() === target;
      const titleMatch = (item.housingSolutionTitle || '').toLowerCase() === target;
      const catMatch = catTitlesLower.some(
        (t) => t === target || t.replace(/\s+/g, '-') === target
      );
      if (!slugMatch && !titleMatch && !catMatch) return false;
    }

    if (filter.standard) {
      const target = filter.standard.trim().toLowerCase();
      const slugMatch = (item.standardPlanSlug || '').toLowerCase() === target;
      const nameMatch = (item.standardPlanName || '').toLowerCase() === target;
      const catMatch = catTitlesLower.some(
        (t) => t === target || t.replace(/\s+/g, '-') === target
      );
      if (!slugMatch && !nameMatch && !catMatch) return false;
    }

    if (filter.bedrooms) {
      const target = filter.bedrooms.trim().toLowerCase();
      const numericTarget = Number(target);
      if (Number.isFinite(numericTarget)) {
        if (numericTarget >= 6) {
          if ((item.bedrooms ?? 0) < 6 && !catTitlesLower.includes('6+ bed')) return false;
        } else if (Number(item.bedrooms) !== numericTarget) {
          return false;
        }
      } else if (!catTitlesLower.includes(target)) {
        return false;
      }
    }

    if (filter.bathrooms) {
      const target = filter.bathrooms.trim().toLowerCase();
      const numericTarget = Number(target);
      if (Number.isFinite(numericTarget)) {
        if (numericTarget >= 4) {
          if ((item.bathrooms ?? 0) < 4 && !catTitlesLower.includes('4+ bath')) return false;
        } else if (Number(item.bathrooms) !== numericTarget) {
          return false;
        }
      } else if (!catTitlesLower.includes(target)) {
        return false;
      }
    }

    if (filter.area) {
      const target = filter.area.trim().toLowerCase();
      const sqft = Number(item.sqft ?? item.actualSqft ?? 0);
      if (catTitlesLower.includes(target)) {
        // matched category label directly
      } else if (target === '<500 sqft' || target === 'lt500') {
        if (sqft >= 500) return false;
      } else if (target === '500 - 1,000 sqft' || target === '500-1000') {
        if (sqft < 500 || sqft > 1000) return false;
      } else if (target === '1,000-1,500 sqft' || target === '1000-1500') {
        if (sqft < 1000 || sqft > 1500) return false;
      } else if (target === '1,500-2,000 sqft' || target === '1500-2000') {
        if (sqft < 1500 || sqft > 2000) return false;
      } else if (target === '2,000-3,000 sqft' || target === '2000-3000') {
        if (sqft < 2000 || sqft > 3000) return false;
      } else if (target === '3,000+ sqft' || target === '3000+') {
        if (sqft < 3000) return false;
      } else {
        return false;
      }
    }

    if (filter.status) {
      const target = filter.status.trim().toLowerCase();
      if ((item.status || '').trim().toLowerCase() !== target) {
        return false;
      }
    }

    return true;
  }

  /**
   * 1. GET /api/v1/solutions
   */
  async getSolutions() {
    if (this.prisma.isConnected) {
      try {
        const solutions = await this.prisma.housingSolution.findMany({
          include: {
            standardPlans: {
              include: {
                standardPlan: true,
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        });

        if (solutions.length > 0) {
          return solutions.map((sol) =>
            this.serializeSolution(
              sol,
              sol.standardPlans.map((sp) => sp.standardPlan)
            )
          );
        }
      } catch {
        // Graceful fallback
      }
    }

    return SEED_HOUSING_SOLUTIONS.map((sol) => ({
      ...sol,
      name: sol.title,
      tagline: sol.subtitle,
      standardPlans: SEED_STANDARD_PLANS.filter((p) =>
        sol.idealPlans.includes(p.slug)
      ),
    }));
  }

  /**
   * 2. GET /api/v1/solutions/:slug
   */
  async getSolutionBySlug(slug: string) {
    if (this.prisma.isConnected) {
      const sol = await this.prisma.housingSolution.findUnique({
        where: { slug },
        include: {
          standardPlans: {
            include: {
              standardPlan: true,
            },
          },
        },
      });
      if (!sol) {
        throw new NotFoundException(`Housing Solution with slug "${slug}" was not found.`);
      }
      return this.serializeSolution(
        sol,
        sol.standardPlans.map((sp) => sp.standardPlan)
      );
    }

    const fallback = SEED_HOUSING_SOLUTIONS.find((s) => s.slug === slug);
    if (!fallback) {
      throw new NotFoundException(`Housing Solution with slug "${slug}" was not found.`);
    }
    return {
      ...fallback,
      name: fallback.title,
      tagline: fallback.subtitle,
      standardPlans: SEED_STANDARD_PLANS.filter((p) =>
        fallback.idealPlans.includes(p.slug)
      ),
    };
  }

  /**
   * 3. GET /api/v1/standards
   */
  async getStandards(filter: StandardsFilterDto = {}) {
    if (this.prisma.isConnected) {
      try {
        const whereClause: Prisma.StandardPlanWhereInput = {};

        if (filter.minBeds !== undefined) {
          whereClause.bedrooms = { gte: filter.minBeds };
        }
        if (filter.maxSqft !== undefined) {
          whereClause.sqftArea = { lte: filter.maxSqft };
        }
        if (filter.solutionSlug) {
          whereClause.housingSolutions = {
            some: {
              housingSolution: {
                slug: filter.solutionSlug,
              },
            },
          };
        }

        let orderBy: Prisma.StandardPlanOrderByWithRelationInput = { sqftArea: 'asc' };
        if (filter.sort === StandardSortOption.SQFT_DESC) orderBy = { sqftArea: 'desc' };
        if (filter.sort === StandardSortOption.PRICE_ASC) orderBy = { baseCostPerSqft: 'asc' };
        if (filter.sort === StandardSortOption.PRICE_DESC) orderBy = { baseCostPerSqft: 'desc' };
        if (filter.sort === StandardSortOption.NAME_ASC) orderBy = { name: 'asc' };

        const dbPlans = await this.prisma.standardPlan.findMany({
          where: whereClause,
          orderBy,
          include: {
            housingSolutions: {
              include: {
                housingSolution: true,
              },
            },
          },
        });

        if (dbPlans.length > 0 || filter.solutionSlug || filter.minBeds !== undefined || filter.maxSqft !== undefined) {
          return dbPlans.map((plan) =>
            this.serializePlan(
              plan,
              plan.housingSolutions.map((hs) => hs.housingSolution)
            )
          );
        }
      } catch {
        // Fallback
      }
    }

    let filtered = SEED_STANDARD_PLANS.filter((plan) => {
      if (filter.solutionSlug && !plan.idealSolutions.includes(filter.solutionSlug)) {
        return false;
      }
      if (filter.minBeds !== undefined && plan.bedrooms < filter.minBeds) {
        return false;
      }
      if (filter.maxSqft !== undefined && plan.sqft > filter.maxSqft) {
        return false;
      }
      return true;
    });

    if (filter.sort === StandardSortOption.SQFT_DESC) {
      filtered = [...filtered].sort((a, b) => b.sqft - a.sqft);
    } else if (filter.sort === StandardSortOption.PRICE_ASC) {
      filtered = [...filtered].sort((a, b) => a.baseHardCost / a.sqft - b.baseHardCost / b.sqft);
    } else if (filter.sort === StandardSortOption.PRICE_DESC) {
      filtered = [...filtered].sort((a, b) => b.baseHardCost / b.sqft - a.baseHardCost / a.sqft);
    } else if (filter.sort === StandardSortOption.NAME_ASC) {
      filtered = [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    } else {
      filtered = [...filtered].sort((a, b) => a.sqft - b.sqft);
    }

    return filtered.map((plan) => ({
      ...plan,
      sqftArea: plan.sqft,
      floorplan2dUrl: plan.floorPlanUrl,
      baseCostPerSqft: Number((plan.baseHardCost / plan.sqft).toFixed(2)),
      compatibleSolutions: SEED_HOUSING_SOLUTIONS.filter((s) =>
        plan.idealSolutions.includes(s.slug)
      ),
    }));
  }

  /**
   * 4. GET /api/v1/standards/:slug
   */
  async getStandardBySlug(slug: string) {
    if (this.prisma.isConnected) {
      const item = await this.prisma.standardPlan.findUnique({
        where: { slug },
        include: {
          housingSolutions: {
            include: {
              housingSolution: true,
            },
          },
          portfolioProjects: {
            include: {
              housingSolution: true,
              standardPlan: true,
            },
          },
        },
      });

      if (!item) {
        throw new NotFoundException(`Standard Plan with slug "${slug}" was not found.`);
      }

      return this.serializePlan(
        item,
        item.housingSolutions.map((hs) => hs.housingSolution),
        item.portfolioProjects
      );
    }

    const plan = SEED_STANDARD_PLANS.find((p) => p.slug === slug);
    if (!plan) {
      throw new NotFoundException(`Standard Plan with slug "${slug}" was not found.`);
    }

    return {
      ...plan,
      sqftArea: plan.sqft,
      floorplan2dUrl: plan.floorPlanUrl,
      baseCostPerSqft: Number((plan.baseHardCost / plan.sqft).toFixed(2)),
      compatibleSolutions: SEED_HOUSING_SOLUTIONS.filter((s) =>
        plan.idealSolutions.includes(s.slug)
      ),
      realizedProjects: SEED_PORTFOLIO_PROJECTS.filter(
        (p) => p.standardPlanSlug === slug
      ),
    };
  }

  /**
   * 5. GET /api/v1/portfolio (Attribute + PostGIS bbox / radiusKm + optional pagination)
   */
  async getPortfolio(filter: PortfolioFilterDto = {}) {
    const parsedBbox = this.parseBbox(filter.bbox);
    const parsedRadius = this.parseRadius(filter);
    const shouldPaginate = filter.page !== undefined || filter.limit !== undefined;
    const page = filter.page ?? 1;
    const limit = filter.limit ?? 24;

    if (this.prisma.isConnected) {
      let allowedIds: Set<string> | null = null;
      const distanceMap = new Map<string, number>();

      if (parsedBbox) {
        const bboxRows = await this.prisma.$queryRaw<Array<{ id: string }>>(Prisma.sql`
          SELECT id
          FROM portfolio_projects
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
          FROM portfolio_projects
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

      const whereClause: Prisma.PortfolioProjectWhereInput = {};
      if (allowedIds !== null) {
        whereClause.id = { in: Array.from(allowedIds) };
      }
      if (filter.includeHidden === false) {
        whereClause.hidePage = false;
      }
      if (filter.country && filter.country !== 'ALL') {
        whereClause.country = filter.country.trim().toUpperCase();
      }
      if (filter.regionCode) {
        whereClause.regionCode = filter.regionCode.trim().toUpperCase();
      }

      const dbProjects = await this.prisma.portfolioProject.findMany({
        where: whereClause,
        include: {
          standardPlan: true,
          housingSolution: true,
        },
        orderBy: [{ sortOrder: 'asc' }, { orderRank: 'asc' }, { createdAt: 'desc' }],
      });

      let serialized = dbProjects
        .map((proj) =>
          this.serializePortfolioProject(proj, {
            distanceKm: distanceMap.get(proj.id),
          })
        )
        .filter((item) => this.matchesAttributeFilters(item, filter));

      if (parsedRadius) {
        serialized = serialized.sort(
          (a, b) => (a.distanceKm ?? Number.MAX_SAFE_INTEGER) - (b.distanceKm ?? Number.MAX_SAFE_INTEGER)
        );
      }

      if (shouldPaginate) {
        const total = serialized.length;
        const totalPages = Math.max(1, Math.ceil(total / limit));
        const start = (page - 1) * limit;
        return {
          items: serialized.slice(start, start + limit),
          meta: {
            total,
            page,
            limit,
            totalPages,
          },
        };
      }

      return serialized;
    }

    // Offline / unit-test fallback
    const fallbackItems = SEED_PORTFOLIO_PROJECTS.filter((item) =>
      this.matchesAttributeFilters(item as unknown as Record<string, any>, filter)
    );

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

  /**
   * 6. GET /api/v1/portfolio/:slug (Full pageModules + PostGIS 3 nearest neighbors + optional ?locale=vi|en)
   */
  async getPortfolioBySlug(slug: string, locale?: SupportedLocale) {
    if (this.prisma.isConnected) {
      const found = await this.prisma.portfolioProject.findUnique({
        where: { slug },
        include: {
          standardPlan: true,
          housingSolution: true,
        },
      });

      if (!found) {
        throw new NotFoundException(`Portfolio Project with slug "${slug}" was not found.`);
      }

      let nearbyProjects: Array<Record<string, unknown>> = [];
      if (found.latitude !== null && found.longitude !== null) {
        try {
          nearbyProjects = await this.prisma.$queryRaw<Array<Record<string, unknown>>>(
            Prisma.sql`
              SELECT
                p.id,
                p.slug,
                p.title,
                p.location,
                p.hero_image_url AS "heroImageUrl",
                p.actual_sqft AS "sqft",
                p.latitude,
                p.longitude,
                ROUND((
                  ST_Distance(p.geom::geography, target.geom::geography) / 1000.0
                )::numeric, 2)::double precision AS "distanceKm"
              FROM portfolio_projects p
              CROSS JOIN (
                SELECT geom FROM portfolio_projects WHERE slug = ${slug} AND geom IS NOT NULL LIMIT 1
              ) target
              WHERE p.slug <> ${slug}
                AND p.geom IS NOT NULL
                AND p.hide_page = false
              ORDER BY p.geom::geography <-> target.geom::geography
              LIMIT 3
            `
          );
        } catch {
          nearbyProjects = [];
        }
      }

      const serialized = this.serializePortfolioProject(found, {
        includeDetail: true,
        nearbyProjects,
      });

      if (locale && this.translationService) {
        const localized = await this.translationService.resolvePortfolioLocalization({
          slug: found.slug,
          title: serialized.title,
          readableLocation: serialized.readableLocation,
          country: serialized.country,
          pageModules: Array.isArray(serialized.pageModules) ? serialized.pageModules : [],
          targetLocale: locale,
        });

        return {
          ...serialized,
          title: localized.title,
          readableLocation: localized.readableLocation,
          location: localized.readableLocation,
          pageModules: localized.pageModules,
          translationMeta: localized.translationMeta,
        };
      }

      return serialized;
    }

    const fallback = SEED_PORTFOLIO_PROJECTS.find((p) => p.slug === slug);
    if (!fallback) {
      throw new NotFoundException(`Portfolio Project with slug "${slug}" was not found.`);
    }
    return {
      ...fallback,
      pageModules: [],
      nearbyProjects: [],
    };
  }
}
