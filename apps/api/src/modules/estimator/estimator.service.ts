import * as crypto from 'crypto';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  ProFormaCostBreakdown,
  SEED_HOUSING_SOLUTIONS,
  SEED_STANDARD_PLANS,
} from '@tie/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { CalculateEstimateDto } from './dto/calculate-estimate.dto';
import { CladdingChoice, FinishTier, TerrainType } from './dto/custom-config.dto';
import { SubmitEstimateDto } from './dto/submit-estimate.dto';

export interface ProFormaBreakdown extends ProFormaCostBreakdown {
  hard_cost: number;
  site_cost: number;
  soft_cost: number;
  contingency: number;
  total_cost: number;
  price_per_sqft: number;
  estimated_timeline_weeks: number;
  itemized_details: {
    base_fabrication: number;
    finish_upgrade: number;
    cladding_cost: number;
    addons_cost: number;
    terrain_excavation: number;
    architectural_permitting: number;
    contingency_reserve: number;
  };
}

const ADDON_CATALOG: Record<string, { label: string; amount: number }> = {
  // Snake_case keys
  deck_200sqft: { label: '200 sqft Cedar Entry Deck', amount: 14000 },
  deck_400sqft: { label: '400 sqft Wraparound Cedar Deck', amount: 26000 },
  deck_600sqft: { label: '600 sqft Panoramic Terrace Deck', amount: 38000 },
  detached_cedar_sauna: { label: 'Detached Nordic Cedar Sauna', amount: 24500 },
  screened_porch: { label: 'Bug-Screened Three-Season Porch', amount: 18500 },
  ev_carport: { label: 'Timber Carport + Level-2 EV Charger', amount: 15000 },
  solar_storage_pack: { label: 'Solar Array + Battery Microgrid Pack', amount: 38000 },
  // CamelCase aliases sent by @tie/web apiClient
  wraparoundDeck: { label: '400 sqft Wraparound Cedar Deck', amount: 26000 },
  detachedSauna: { label: 'Detached Nordic Cedar Sauna', amount: 24500 },
  screenedPorch: { label: 'Bug-Screened Three-Season Porch', amount: 18500 },
  evCarport: { label: 'Timber Carport + Level-2 EV Charger', amount: 15000 },
  solarPackage: { label: 'Solar Array + Battery Microgrid Pack', amount: 38000 },
};

@Injectable()
export class EstimatorService {
  constructor(private readonly prisma: PrismaService) {}

  private async resolveStandardPlan(identifier?: string) {
    if (!identifier) {
      throw new BadRequestException(
        'Either standardPlanSlug or standardPlanId must be provided.'
      );
    }

    if (this.prisma.isConnected) {
      try {
        const found = await this.prisma.standardPlan.findFirst({
          where: {
            OR: [{ id: identifier }, { slug: identifier }],
          },
        });
        if (found) {
          return {
            id: found.id,
            slug: found.slug,
            name: found.name,
            sqftArea: found.sqftArea,
            bedrooms: found.bedrooms,
            bathrooms: found.bathrooms,
            baseCostPerSqft: Number(found.baseCostPerSqft),
          };
        }
      } catch {
        // Fallback
      }
    }

    const fallback = SEED_STANDARD_PLANS.find(
      (p) => p.id === identifier || p.slug === identifier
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
      bathrooms: fallback.bathrooms,
      baseCostPerSqft: Number((fallback.baseHardCost / fallback.sqft).toFixed(2)),
    };
  }

  private async resolveHousingSolution(identifier?: string) {
    if (!identifier) {
      throw new BadRequestException(
        'Either housingSolutionSlug or housingSolutionId must be provided.'
      );
    }

    if (this.prisma.isConnected) {
      try {
        const found = await this.prisma.housingSolution.findFirst({
          where: {
            OR: [{ id: identifier }, { slug: identifier }],
          },
        });
        if (found) {
          return {
            id: found.id,
            slug: found.slug,
            name: found.name,
          };
        }
      } catch {
        // Fallback
      }
    }

    const fallback = SEED_HOUSING_SOLUTIONS.find(
      (s) => s.id === identifier || s.slug === identifier
    );
    if (!fallback) {
      throw new NotFoundException(`Housing Solution "${identifier}" was not found.`);
    }
    return {
      id: fallback.id,
      slug: fallback.slug,
      name: fallback.title,
    };
  }

  /**
   * 1. POST /api/v1/estimator/calculate
   */
  async calculateProForma(dto: CalculateEstimateDto): Promise<ProFormaBreakdown> {
    const planIdentifier = dto.standardPlanSlug || dto.standardPlanId;
    const plan = await this.resolveStandardPlan(planIdentifier);
    const finishTier =
      dto.customConfig.finishTier || dto.customConfig.finish_tier || FinishTier.ESSENTIAL;

    const sqft = plan.sqftArea;
    const baseCostPerSqft = Number(plan.baseCostPerSqft);

    // 1. Base Factory Fabrication Cost
    const baseFabrication = Math.round(sqft * baseCostPerSqft);

    // 2. Interior Craft & Finish Tier
    let finishRate = 0;
    if (finishTier === FinishTier.SIGNATURE) finishRate = 35;
    if (finishTier === FinishTier.BESPOKE) finishRate = 68;
    const finishUpgrade = Math.round(sqft * finishRate);

    // 3. Cladding & Exterior Rainscreen (~1.35x floor area exterior wall surface)
    let claddingRate = 18;
    if (dto.customConfig.cladding === CladdingChoice.ZINC) claddingRate = 34;
    if (dto.customConfig.cladding === CladdingChoice.CEDAR) claddingRate = 24;
    if (dto.customConfig.cladding === CladdingChoice.SHOU_SUGI_BAN) claddingRate = 28;
    const claddingCost = Math.round(sqft * 1.35 * claddingRate);

    // 4. Structural & Lifestyle Addons
    let addonsCost = 0;
    const costItems: ProFormaCostBreakdown['costItems'] = [
      {
        category: 'Hard Cost',
        name: `${plan.name} Modular Fabrication`,
        description: `${sqft} sqft pre-engineered structural shell`,
        amount: baseFabrication,
      },
      {
        category: 'Hard Cost',
        name: `Interior Finish (${finishTier}) & Cladding (${dto.customConfig.cladding})`,
        description: 'Interior millwork package and architectural rainscreen cladding',
        amount: finishUpgrade + claddingCost,
      },
    ];

    if (dto.customConfig.addons && Array.isArray(dto.customConfig.addons)) {
      for (const addonKey of dto.customConfig.addons) {
        const entry = ADDON_CATALOG[addonKey];
        if (entry) {
          addonsCost += entry.amount;
          costItems.push({
            category: 'Hard Cost',
            name: entry.label,
            description: `Optional structural/lifestyle addition (${addonKey})`,
            amount: entry.amount,
          });
        }
      }
    }

    const optionsHardCost = finishUpgrade + claddingCost + addonsCost;
    const hardCost = baseFabrication + optionsHardCost;

    // 5. Site Civil Preparation & Topography
    let terrainCost = 18500;
    let terrainWeeks = 0;
    if (dto.customConfig.terrain === TerrainType.SLOPED) {
      terrainCost = 34000;
      terrainWeeks = 2;
    } else if (dto.customConfig.terrain === TerrainType.MOUNTAINOUS) {
      terrainCost = 58000;
      terrainWeeks = 4;
    }

    costItems.push({
      category: 'Site Prep',
      name: `Site Civil & Foundation (${dto.customConfig.terrain})`,
      description: 'Grading, driveway access, trenching, and engineered foundation',
      amount: terrainCost,
    });

    // 6. Soft Costs (~11.5% of hard cost + $6,500)
    const softCost = Math.round(hardCost * 0.115 + 6500);
    costItems.push({
      category: 'Soft Cost',
      name: 'Architectural Engineering & Municipal Permitting',
      description: 'Stamped structural drawings, site survey, and local permits',
      amount: softCost,
    });

    // 7. Mandatory 5% Contingency Buffer
    const subtotal = hardCost + terrainCost + softCost;
    const contingency = Math.round(subtotal * 0.05);
    costItems.push({
      category: 'Contingency',
      name: '5% Project Contingency Reserve',
      description: 'Dedicated owner-held construction buffer',
      amount: contingency,
    });

    const totalCost = subtotal + contingency;
    const pricePerSqft = Math.round(totalCost / sqft);

    let baseTimelineWeeks = 16;
    if (sqft >= 1000 && sqft < 1800) baseTimelineWeeks = 18;
    if (sqft >= 1800 && sqft < 2500) baseTimelineWeeks = 22;
    if (sqft >= 2500) baseTimelineWeeks = 28;

    const estimatedTimelineWeeks =
      baseTimelineWeeks +
      terrainWeeks +
      (finishTier === FinishTier.BESPOKE ? 2 : 0) +
      (dto.customConfig.addons?.length ? 1 : 0);

    return {
      baseHardCost: baseFabrication,
      optionsHardCost,
      totalHardCost: hardCost,
      sitePrepCost: terrainCost,
      softCost,
      contingencyCost: contingency,
      grandTotalCost: totalCost,
      pricePerSqft,
      estimatedTimelineWeeks,
      costItems,
      // Legacy snake_case keys kept for backward compatibility
      hard_cost: hardCost,
      site_cost: terrainCost,
      soft_cost: softCost,
      contingency,
      total_cost: totalCost,
      price_per_sqft: pricePerSqft,
      estimated_timeline_weeks: estimatedTimelineWeeks,
      itemized_details: {
        base_fabrication: baseFabrication,
        finish_upgrade: finishUpgrade,
        cladding_cost: claddingCost,
        addons_cost: addonsCost,
        terrain_excavation: terrainCost,
        architectural_permitting: softCost,
        contingency_reserve: contingency,
      },
    };
  }

  /**
   * 2. POST /api/v1/estimator/submit
   */
  async submitEstimate(dto: SubmitEstimateDto, userId?: string | null) {
    const planIdentifier = dto.standardPlanSlug || dto.standardPlanId;
    const solutionIdentifier = dto.housingSolutionSlug || dto.housingSolutionId;

    const plan = await this.resolveStandardPlan(planIdentifier);
    const solution = await this.resolveHousingSolution(solutionIdentifier);

    const normalizedConfig = {
      terrain: dto.customConfig.terrain,
      finishTier:
        dto.customConfig.finishTier || dto.customConfig.finish_tier || FinishTier.ESSENTIAL,
      finish_tier:
        dto.customConfig.finish_tier || dto.customConfig.finishTier || FinishTier.ESSENTIAL,
      cladding: dto.customConfig.cladding,
      addons: dto.customConfig.addons || [],
    };

    const proForma = await this.calculateProForma({
      standardPlanSlug: plan.slug,
      customConfig: normalizedConfig,
    });

    const referenceCode = `TIE-EST-${Date.now().toString(36).toUpperCase()}-${Math.floor(
      100 + Math.random() * 900
    )}`;
    let recordId: string = crypto.randomUUID();
    let safeUserId: string | null = userId || null;

    const normalizedName = dto.clientName.trim();
    const normalizedEmail = dto.clientEmail.trim().toLowerCase();
    const normalizedPhone = dto.clientPhone?.trim() || null;

    if (this.prisma.isConnected) {
      if (safeUserId) {
        const existingUser = await this.prisma.user.findUnique({
          where: { id: safeUserId },
          select: { id: true },
        });
        if (!existingUser) {
          safeUserId = null;
        }
      }

      const saved = await this.prisma.projectEstimate.create({
        data: {
          id: recordId,
          referenceCode,
          clientName: normalizedName,
          clientEmail: normalizedEmail,
          clientPhone: normalizedPhone,
          housingSolutionId: solution.id,
          standardPlanId: plan.id,
          userId: safeUserId,
          landStatus: dto.landStatus,
          customConfig: normalizedConfig as object,
          costBreakdown: proForma as unknown as object,
        },
      });
      recordId = saved.id;
    }

    return {
      id: recordId,
      status: 'success',
      message: 'Architectural pro-forma estimate successfully locked and recorded.',
      referenceCode,
      clientName: normalizedName,
      clientEmail: normalizedEmail,
      userId: safeUserId,
      costBreakdown: proForma,
      brief: {
        client: {
          name: normalizedName,
          email: normalizedEmail,
          phone: normalizedPhone,
          landStatus: dto.landStatus,
        },
        selection: {
          solutionName: solution.name,
          solutionSlug: solution.slug,
          planName: plan.name,
          planSlug: plan.slug,
          sqftArea: plan.sqftArea,
          bedrooms: plan.bedrooms,
          bathrooms: plan.bathrooms,
        },
        customConfig: normalizedConfig,
        proFormaCostBreakdown: proForma,
        nextMilestone: 'Phase 01: Site Civil Analysis & Geotechnical Soil Boring Evaluation',
        consultationContact: 'advisors@tiearchitecture.com',
      },
    };
  }

  /**
   * 3. GET /api/v1/estimator/mine
   */
  async getMyEstimates(userId: string, query: { page?: number; limit?: number } = {}) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    if (!this.prisma.isConnected) {
      return {
        items: [],
        meta: {
          total: 0,
          page,
          limit,
          totalPages: 1,
        },
      };
    }

    const where = { userId };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.projectEstimate.count({ where }),
      this.prisma.projectEstimate.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          standardPlan: {
            select: { id: true, slug: true, name: true, sqftArea: true },
          },
          housingSolution: {
            select: { id: true, slug: true, name: true },
          },
        },
      }),
    ]);

    return {
      items: rows.map((row) => {
        const cb =
          row.costBreakdown && typeof row.costBreakdown === 'object'
            ? (row.costBreakdown as Record<string, unknown>)
            : {};
        const rawTotal = cb.grandTotalCost ?? cb.total_cost ?? 0;
        const totalCost = Number.isFinite(Number(rawTotal)) ? Number(rawTotal) : 0;

        return {
          id: row.id,
          referenceCode: row.referenceCode,
          clientName: row.clientName,
          clientEmail: row.clientEmail,
          clientPhone: row.clientPhone,
          landStatus: row.landStatus,
          landEvaluationId: row.landEvaluationId,
          standardPlan: row.standardPlan,
          housingSolution: row.housingSolution,
          customConfig: row.customConfig,
          costBreakdown: row.costBreakdown,
          totalCost,
          createdAt: row.createdAt,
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
}
