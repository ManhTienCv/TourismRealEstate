import * as crypto from 'crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { SEED_STANDARD_PLANS } from '@tie/shared';
import { MAX_SPACE_PLAN_BEDROOMS } from '../../common/dto-transforms.util';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateSpacePlanDto } from './dto/create-space-plan.dto';
import { UpdateSpacePlanDto } from './dto/update-space-plan.dto';

interface PlannerStandardPricing {
  baseBeds: number;
  baseSqft: number;
  baseCostLow: number;
  baseCostHigh: number;
}

// Synchronized 1:1 with apps/web/src/pages/SpacePlannerPage.tsx
const PLANNER_STANDARD_PRICING: Record<string, PlannerStandardPricing> = {
  adu: { baseBeds: 1, baseSqft: 480, baseCostLow: 185000, baseCostHigh: 245000 },
  'small-bar': { baseBeds: 1, baseSqft: 820, baseCostLow: 310000, baseCostHigh: 395000 },
  'medium-bar': { baseBeds: 2, baseSqft: 1240, baseCostLow: 440000, baseCostHigh: 560000 },
  'big-bar': { baseBeds: 3, baseSqft: 1480, baseCostLow: 525000, baseCostHigh: 665000 },
  'small-l': { baseBeds: 2, baseSqft: 1360, baseCostLow: 490000, baseCostHigh: 620000 },
  'big-l': { baseBeds: 3, baseSqft: 1860, baseCostLow: 650000, baseCostHigh: 820000 },
  dogtrot: { baseBeds: 2, baseSqft: 1520, baseCostLow: 540000, baseCostHigh: 685000 },
  village: { baseBeds: 3, baseSqft: 1980, baseCostLow: 710000, baseCostHigh: 900000 },
};

const PLANNER_ADDON_PRICING: Record<
  string,
  { extraSqft: number; extraCost: number }
> = {
  mudroom: { extraSqft: 120, extraCost: 32000 },
  'screened-porch': { extraSqft: 240, extraCost: 42000 },
  'home-office-loft': { extraSqft: 260, extraCost: 58000 },
  'sauna-deck': { extraSqft: 150, extraCost: 36000 },
  'solar-ready': { extraSqft: 0, extraCost: 14000 },
};

interface ResolvedPlanInfo {
  id: string;
  slug: string;
  name: string;
  sqftArea: number;
  bedrooms: number;
}

@Injectable()
export class SpacePlansService {
  private readonly offlinePlans = new Map<string, any>();

  constructor(private readonly prisma: PrismaService) {}

  private normalizeBedrooms(
    rawInput: string | number | undefined,
    defaultBaseBeds: number
  ): { label: string; numericBeds: number } {
    if (rawInput === undefined || rawInput === null || String(rawInput).trim() === '') {
      if (defaultBaseBeds <= 1) return { label: 'Studio / 1 Bed', numericBeds: 1 };
      if (defaultBaseBeds === 2) return { label: '2 Beds', numericBeds: 2 };
      if (defaultBaseBeds === 3) return { label: '3 Beds', numericBeds: 3 };
      return { label: '4+ Beds', numericBeds: 4 };
    }

    const trimmed = String(rawInput).trim();
    const lower = trimmed.toLowerCase();

    if (lower === 'studio / 1 bed' || lower === 'studio' || lower === '1 bed' || lower === '1 beds') {
      return { label: 'Studio / 1 Bed', numericBeds: 1 };
    }
    if (lower === '2 beds' || lower === '2 bed') {
      return { label: '2 Beds', numericBeds: 2 };
    }
    if (lower === '3 beds' || lower === '3 bed') {
      return { label: '3 Beds', numericBeds: 3 };
    }
    if (lower === '4+ beds' || lower === '4 beds' || lower === '4+ bed' || lower === '4 bed') {
      return { label: '4+ Beds', numericBeds: 4 };
    }

    const parsedNum = Number(trimmed);
    if (
      !Number.isFinite(parsedNum) ||
      !Number.isInteger(parsedNum) ||
      parsedNum < 0 ||
      parsedNum > MAX_SPACE_PLAN_BEDROOMS
    ) {
      throw new BadRequestException(
        `Invalid selectedBedrooms value. Expected an integer between 0 and ${MAX_SPACE_PLAN_BEDROOMS} or a valid bedroom label.`
      );
    }

    if (parsedNum <= 1) return { label: 'Studio / 1 Bed', numericBeds: 1 };
    if (parsedNum === 2) return { label: '2 Beds', numericBeds: 2 };
    if (parsedNum === 3) return { label: '3 Beds', numericBeds: 3 };
    return { label: '4+ Beds', numericBeds: parsedNum };
  }

  private normalizeAddons(rawAddons?: string[]): string[] {
    if (!rawAddons || !Array.isArray(rawAddons)) return [];
    const seen = new Set<string>();
    for (const item of rawAddons) {
      const key = String(item || '').trim();
      if (!key) continue;
      if (!PLANNER_ADDON_PRICING[key]) {
        throw new BadRequestException(
          `Unsupported Space Planner addon "${key}". Valid addons: ${Object.keys(
            PLANNER_ADDON_PRICING
          ).join(', ')}.`
        );
      }
      seen.add(key);
    }
    return Array.from(seen);
  }

  private validateCoordinatePair(
    lat: number | null | undefined,
    lng: number | null | undefined,
    isPartialUpdate: boolean
  ): { shouldUpdateCoords: boolean; latitude: number | null; longitude: number | null } {
    const latProvided = lat !== undefined;
    const lngProvided = lng !== undefined;

    if (!latProvided && !lngProvided) {
      return {
        shouldUpdateCoords: !isPartialUpdate,
        latitude: null,
        longitude: null,
      };
    }

    if (latProvided !== lngProvided) {
      throw new BadRequestException(
        'Both latitude and longitude must be provided together.'
      );
    }

    if (lat === null && lng === null) {
      return {
        shouldUpdateCoords: true,
        latitude: null,
        longitude: null,
      };
    }

    if (lat === null || lng === null) {
      throw new BadRequestException(
        'Both latitude and longitude must be numbers or both null.'
      );
    }

    if (
      typeof lat !== 'number' ||
      typeof lng !== 'number' ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      throw new BadRequestException(
        'Coordinates out of range: latitude must be [-90, 90] and longitude [-180, 180].'
      );
    }

    return {
      shouldUpdateCoords: true,
      latitude: lat,
      longitude: lng,
    };
  }

  private computeMetrics(
    plan: ResolvedPlanInfo,
    selectedBedroomsRaw: string | number | undefined,
    addons: string[]
  ) {
    const baseSpec = PLANNER_STANDARD_PRICING[plan.slug] || {
      baseBeds: Math.max(1, Math.round(plan.bedrooms)),
      baseSqft: plan.sqftArea,
      baseCostLow: Math.round(plan.sqftArea * 340),
      baseCostHigh: Math.round(plan.sqftArea * 430),
    };

    const { label: selectedBedrooms, numericBeds } = this.normalizeBedrooms(
      selectedBedroomsRaw,
      baseSpec.baseBeds
    );

    let extraSqft = 0;
    let extraCost = 0;
    for (const addonId of addons) {
      const addon = PLANNER_ADDON_PRICING[addonId];
      if (addon) {
        extraSqft += addon.extraSqft;
        extraCost += addon.extraCost;
      }
    }

    const extraBedroomSteps = Math.max(0, numericBeds - baseSpec.baseBeds);
    const bedroomSqftDelta = extraBedroomSteps * 140;
    const bedroomCostLowDelta = extraBedroomSteps * 35000;
    const bedroomCostHighDelta = extraBedroomSteps * 45000;

    return {
      selectedBedrooms,
      computedSqft: baseSpec.baseSqft + extraSqft + bedroomSqftDelta,
      estimatedCostLow: baseSpec.baseCostLow + extraCost + bedroomCostLowDelta,
      estimatedCostHigh: baseSpec.baseCostHigh + extraCost + bedroomCostHighDelta,
    };
  }

  private async resolveStandardPlan(identifier?: string): Promise<ResolvedPlanInfo> {
    if (!identifier || !identifier.trim()) {
      throw new BadRequestException(
        'Either standardPlanSlug or standardPlanId is required.'
      );
    }
    const key = identifier.trim();

    if (this.prisma.isConnected) {
      const found = await this.prisma.standardPlan.findFirst({
        where: {
          OR: [{ slug: key }, { id: key }],
        },
      });
      if (!found) {
        throw new NotFoundException(`Standard Plan "${identifier}" was not found.`);
      }
      return {
        id: found.id,
        slug: found.slug,
        name: found.name,
        sqftArea: found.sqftArea,
        bedrooms: Number(found.bedrooms),
      };
    }

    const fallback = SEED_STANDARD_PLANS.find(
      (p) => p.slug === key || p.id === key
    );
    if (!fallback) {
      throw new NotFoundException(`Standard Plan "${identifier}" was not found.`);
    }
    return {
      id: fallback.id,
      slug: fallback.slug,
      name: fallback.name,
      sqftArea: fallback.sqft,
      bedrooms: fallback.bedrooms,
    };
  }

  private serializeSpacePlan(row: any) {
    const lat = typeof row.latitude === 'number' ? row.latitude : null;
    const lng = typeof row.longitude === 'number' ? row.longitude : null;
    const selectedAddons = Array.isArray(row.selectedAddons) ? row.selectedAddons : [];

    return {
      id: row.id,
      userId: row.userId,
      standardPlanId: row.standardPlanId,
      standardPlan: row.standardPlan
        ? {
            id: row.standardPlan.id,
            slug: row.standardPlan.slug,
            name: row.standardPlan.name,
            title: row.standardPlan.name,
          }
        : null,
      name: row.name,
      previewMode: row.previewMode,
      selectedBedrooms: row.selectedBedrooms,
      selectedAddons,
      changeNotes: row.changeNotes || '',
      computedSqft: row.computedSqft,
      estimatedCostLow: row.estimatedCostLow,
      estimatedCostHigh: row.estimatedCostHigh,
      latitude: lat,
      longitude: lng,
      location: lat !== null && lng !== null ? { lat, lng } : null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async listForUser(userId: string) {
    if (this.prisma.isConnected) {
      const rows = await this.prisma.spacePlan.findMany({
        where: { userId },
        orderBy: { updatedAt: 'desc' },
        include: {
          standardPlan: {
            select: { id: true, slug: true, name: true },
          },
        },
      });
      return rows.map((r) => this.serializeSpacePlan(r));
    }

    return Array.from(this.offlinePlans.values())
      .filter((p) => p.userId === userId)
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .map((r) => this.serializeSpacePlan(r));
  }

  async createForUser(userId: string, dto: CreateSpacePlanDto) {
    const coords = this.validateCoordinatePair(dto.latitude, dto.longitude, false);
    const plan = await this.resolveStandardPlan(
      dto.standardPlanSlug || dto.standardPlanId
    );
    const addons = this.normalizeAddons(dto.selectedAddons);
    const metrics = this.computeMetrics(plan, dto.selectedBedrooms, addons);
    const previewMode = dto.previewMode || 'axon';
    const changeNotes = dto.changeNotes?.trim() || '';

    if (this.prisma.isConnected) {
      const existingUser = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { id: true },
      });
      if (!existingUser) {
        throw new UnauthorizedException('Authenticated user account no longer exists.');
      }

      try {
        const created = await this.prisma.$transaction(async (tx) => {
          const row = await tx.spacePlan.create({
            data: {
              userId,
              standardPlanId: plan.id,
              name: dto.name.trim(),
              previewMode,
              selectedBedrooms: metrics.selectedBedrooms,
              selectedAddons: addons as Prisma.InputJsonValue,
              changeNotes,
              computedSqft: metrics.computedSqft,
              estimatedCostLow: metrics.estimatedCostLow,
              estimatedCostHigh: metrics.estimatedCostHigh,
              latitude: coords.latitude,
              longitude: coords.longitude,
            },
            include: {
              standardPlan: {
                select: { id: true, slug: true, name: true },
              },
            },
          });

          if (coords.latitude !== null && coords.longitude !== null) {
            await tx.$executeRaw(Prisma.sql`
              UPDATE space_plans
              SET geom = ST_SetSRID(ST_MakePoint(${coords.longitude}, ${coords.latitude}), 4326)
              WHERE id = ${row.id}
            `);
          }

          return row;
        });

        return this.serializeSpacePlan(created);
      } catch (err) {
        if (
          err instanceof Prisma.PrismaClientKnownRequestError &&
          err.code === 'P2003'
        ) {
          throw new UnauthorizedException('Authenticated user account no longer exists.');
        }
        throw err;
      }
    }

    const now = new Date();
    const record = {
      id: crypto.randomUUID(),
      userId,
      standardPlanId: plan.id,
      standardPlan: { id: plan.id, slug: plan.slug, name: plan.name },
      name: dto.name.trim(),
      previewMode,
      selectedBedrooms: metrics.selectedBedrooms,
      selectedAddons: addons,
      changeNotes,
      computedSqft: metrics.computedSqft,
      estimatedCostLow: metrics.estimatedCostLow,
      estimatedCostHigh: metrics.estimatedCostHigh,
      latitude: coords.latitude,
      longitude: coords.longitude,
      createdAt: now,
      updatedAt: now,
    };
    this.offlinePlans.set(record.id, record);
    return this.serializeSpacePlan(record);
  }

  async getByIdForUser(userId: string, id: string) {
    if (this.prisma.isConnected) {
      const found = await this.prisma.spacePlan.findUnique({
        where: { id },
        include: {
          standardPlan: {
            select: { id: true, slug: true, name: true },
          },
        },
      });
      if (!found) {
        throw new NotFoundException(`Space Plan "${id}" was not found.`);
      }
      if (found.userId !== userId) {
        throw new ForbiddenException('You do not have permission to access this Space Plan.');
      }
      return this.serializeSpacePlan(found);
    }

    const offline = this.offlinePlans.get(id);
    if (!offline) {
      throw new NotFoundException(`Space Plan "${id}" was not found.`);
    }
    if (offline.userId !== userId) {
      throw new ForbiddenException('You do not have permission to access this Space Plan.');
    }
    return this.serializeSpacePlan(offline);
  }

  async updateForUser(userId: string, id: string, dto: UpdateSpacePlanDto) {
    const coords = this.validateCoordinatePair(dto.latitude, dto.longitude, true);

    if (this.prisma.isConnected) {
      const existing = await this.prisma.spacePlan.findUnique({
        where: { id },
        include: {
          standardPlan: true,
        },
      });
      if (!existing) {
        throw new NotFoundException(`Space Plan "${id}" was not found.`);
      }
      if (existing.userId !== userId) {
        throw new ForbiddenException('You do not have permission to modify this Space Plan.');
      }

      const nextPlan: ResolvedPlanInfo =
        dto.standardPlanSlug || dto.standardPlanId
          ? await this.resolveStandardPlan(dto.standardPlanSlug || dto.standardPlanId)
          : {
              id: existing.standardPlan.id,
              slug: existing.standardPlan.slug,
              name: existing.standardPlan.name,
              sqftArea: existing.standardPlan.sqftArea,
              bedrooms: Number(existing.standardPlan.bedrooms),
            };

      const nextAddons =
        dto.selectedAddons !== undefined
          ? this.normalizeAddons(dto.selectedAddons)
          : Array.isArray(existing.selectedAddons)
          ? (existing.selectedAddons as string[])
          : [];

      const bedroomInput =
        dto.selectedBedrooms !== undefined
          ? dto.selectedBedrooms
          : existing.selectedBedrooms;

      const metrics = this.computeMetrics(nextPlan, bedroomInput, nextAddons);

      const updated = await this.prisma.$transaction(async (tx) => {
        const row = await tx.spacePlan.update({
          where: { id },
          data: {
            name: dto.name !== undefined ? dto.name.trim() : existing.name,
            standardPlanId: nextPlan.id,
            previewMode: dto.previewMode ?? existing.previewMode,
            selectedBedrooms: metrics.selectedBedrooms,
            selectedAddons: nextAddons as Prisma.InputJsonValue,
            changeNotes:
              dto.changeNotes !== undefined
                ? dto.changeNotes.trim()
                : existing.changeNotes,
            computedSqft: metrics.computedSqft,
            estimatedCostLow: metrics.estimatedCostLow,
            estimatedCostHigh: metrics.estimatedCostHigh,
            ...(coords.shouldUpdateCoords
              ? {
                  latitude: coords.latitude,
                  longitude: coords.longitude,
                }
              : {}),
          },
          include: {
            standardPlan: {
              select: { id: true, slug: true, name: true },
            },
          },
        });

        if (coords.shouldUpdateCoords) {
          if (coords.latitude !== null && coords.longitude !== null) {
            await tx.$executeRaw(Prisma.sql`
              UPDATE space_plans
              SET geom = ST_SetSRID(ST_MakePoint(${coords.longitude}, ${coords.latitude}), 4326)
              WHERE id = ${id}
            `);
          } else {
            await tx.$executeRaw(Prisma.sql`
              UPDATE space_plans
              SET geom = NULL
              WHERE id = ${id}
            `);
          }
        }

        return row;
      });

      return this.serializeSpacePlan(updated);
    }

    const offline = this.offlinePlans.get(id);
    if (!offline) {
      throw new NotFoundException(`Space Plan "${id}" was not found.`);
    }
    if (offline.userId !== userId) {
      throw new ForbiddenException('You do not have permission to modify this Space Plan.');
    }

    const nextPlan =
      dto.standardPlanSlug || dto.standardPlanId
        ? await this.resolveStandardPlan(dto.standardPlanSlug || dto.standardPlanId)
        : await this.resolveStandardPlan(offline.standardPlan.slug);

    const nextAddons =
      dto.selectedAddons !== undefined
        ? this.normalizeAddons(dto.selectedAddons)
        : offline.selectedAddons;
    const bedroomInput =
      dto.selectedBedrooms !== undefined ? dto.selectedBedrooms : offline.selectedBedrooms;
    const metrics = this.computeMetrics(nextPlan, bedroomInput, nextAddons);

    offline.name = dto.name !== undefined ? dto.name.trim() : offline.name;
    offline.standardPlanId = nextPlan.id;
    offline.standardPlan = { id: nextPlan.id, slug: nextPlan.slug, name: nextPlan.name };
    offline.previewMode = dto.previewMode ?? offline.previewMode;
    offline.selectedBedrooms = metrics.selectedBedrooms;
    offline.selectedAddons = nextAddons;
    offline.changeNotes =
      dto.changeNotes !== undefined ? dto.changeNotes.trim() : offline.changeNotes;
    offline.computedSqft = metrics.computedSqft;
    offline.estimatedCostLow = metrics.estimatedCostLow;
    offline.estimatedCostHigh = metrics.estimatedCostHigh;
    if (coords.shouldUpdateCoords) {
      offline.latitude = coords.latitude;
      offline.longitude = coords.longitude;
    }
    offline.updatedAt = new Date();

    return this.serializeSpacePlan(offline);
  }

  async deleteForUser(userId: string, id: string) {
    if (this.prisma.isConnected) {
      const existing = await this.prisma.spacePlan.findUnique({
        where: { id },
        select: { id: true, userId: true },
      });
      if (!existing) {
        throw new NotFoundException(`Space Plan "${id}" was not found.`);
      }
      if (existing.userId !== userId) {
        throw new ForbiddenException('You do not have permission to delete this Space Plan.');
      }

      await this.prisma.spacePlan.delete({ where: { id } });
      return { deleted: true, id };
    }

    const offline = this.offlinePlans.get(id);
    if (!offline) {
      throw new NotFoundException(`Space Plan "${id}" was not found.`);
    }
    if (offline.userId !== userId) {
      throw new ForbiddenException('You do not have permission to delete this Space Plan.');
    }
    this.offlinePlans.delete(id);
    return { deleted: true, id };
  }
}
