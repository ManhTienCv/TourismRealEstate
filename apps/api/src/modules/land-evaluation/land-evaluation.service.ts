import * as crypto from 'crypto';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { SEED_STANDARD_PLANS } from '@tie/shared';
import { parseBboxParam, parseRadiusParams } from '../../common/spatial-query.util';
import { PrismaService } from '../../prisma/prisma.service';
import { MlScoringService } from '../ml-scoring/ml-scoring.service';
import { EvaluateLandDto } from './dto/evaluate-land.dto';
import { MyEvaluationsQueryDto } from './dto/compare-evaluations.dto';
import { LandParcelsFilterDto } from './dto/land-parcels-filter.dto';

const OFFLINE_PARCELS_FALLBACK = [
  {
    id: 'offline-lp-bavi-01',
    parcelCode: 'TIE-LP-BAVI-01',
    title: 'Đồi thông Yên Bài — Lô A1',
    regionCode: 'VN-BAVI',
    addressText: 'Yên Bài, Ba Vì, Hà Nội',
    areaM2: 1850,
    elevationM: 215.4,
    slopeDeg: 8.6,
    aspectDeg: 162,
    ndvi: 0.71,
    mndwi: -0.26,
    distRoadM: 55,
    distPowerM: 75,
    distWaterM: 280,
    floodRiskIndex: 0.06,
    latitude: 21.0835,
    longitude: 105.3672,
  },
  {
    id: 'offline-lp-dalat-01',
    parcelCode: 'TIE-LP-DALAT-01',
    title: 'Đồi cầu đất Xuân Trường — Lô DL1',
    regionCode: 'VN-DALAT',
    addressText: 'Xuân Trường, Đà Lạt, Lâm Đồng',
    areaM2: 2250,
    elevationM: 1540,
    slopeDeg: 10.2,
    aspectDeg: 155,
    ndvi: 0.77,
    mndwi: -0.29,
    distRoadM: 75,
    distPowerM: 95,
    distWaterM: 340,
    floodRiskIndex: 0.04,
    latitude: 11.8945,
    longitude: 108.5082,
  },
];

@Injectable()
export class LandEvaluationService {
  private readonly offlineEvaluations = new Map<string, any>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly mlScoringService: MlScoringService
  ) {}

  private serializeParcel(
    row: any,
    boundaryGeoJson?: Record<string, unknown> | null,
    distanceKm?: number
  ) {
    return {
      id: row.id,
      parcelCode: row.parcelCode,
      title: row.title || row.parcelCode,
      regionCode: row.regionCode,
      addressText: row.addressText || null,
      areaM2: Number(row.areaM2),
      elevationM: Number(row.elevationM),
      slopeDeg: Number(row.slopeDeg),
      aspectDeg: row.aspectDeg !== null && row.aspectDeg !== undefined ? Number(row.aspectDeg) : 165,
      ndvi: Number(row.ndvi),
      mndwi: Number(row.mndwi),
      distRoadM: Number(row.distRoadM),
      distPowerM: Number(row.distPowerM),
      distWaterM: row.distWaterM !== null && row.distWaterM !== undefined ? Number(row.distWaterM) : 300,
      floodRiskIndex: Number(row.floodRiskIndex ?? 0.05),
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
      location: {
        lat: Number(row.latitude),
        lng: Number(row.longitude),
      },
      boundaryGeoJson: boundaryGeoJson ?? null,
      ...(distanceKm !== undefined ? { distanceKm } : {}),
    };
  }

  private buildPolygonWkt(lat: number, lng: number, areaM2: number): string {
    const halfWidthM = Math.sqrt(areaM2 * 1.35) / 2.0;
    const halfHeightM = areaM2 / (2.0 * halfWidthM) / 2.0;
    const dLat = halfHeightM / 111320.0;
    const dLng =
      halfWidthM /
      (111320.0 * Math.max(0.1, Math.cos((lat * Math.PI) / 180.0)));

    const minLng = (lng - dLng).toFixed(7);
    const maxLng = (lng + dLng).toFixed(7);
    const minLat = (lat - dLat).toFixed(7);
    const maxLat = (lat + dLat).toFixed(7);
    return `POLYGON((${minLng} ${minLat}, ${maxLng} ${minLat}, ${maxLng} ${maxLat}, ${minLng} ${maxLat}, ${minLng} ${minLat}))`;
  }

  private computeDynamicProForma(
    plan: {
      slug: string;
      name: string;
      sqftArea: number;
      baseCostPerSqft: number;
    },
    finishTier: string,
    costPrediction: {
      predictedSitePrepCostUsd: number;
      regionalHardCostMultiplier: number;
      expectedVariancePct: number;
    }
  ) {
    const sqft = plan.sqftArea;
    const regionalMult = costPrediction.regionalHardCostMultiplier;

    const baseHardCost = Math.round(sqft * plan.baseCostPerSqft * regionalMult);
    let finishRate = 0;
    if (finishTier === 'signature') finishRate = 35;
    else if (finishTier === 'bespoke') finishRate = 68;
    const finishAndCladdingCost = Math.round(sqft * (finishRate + 18 * 1.35) * regionalMult);
    const totalHardCost = baseHardCost + finishAndCladdingCost;

    const sitePrepCost = Math.round(costPrediction.predictedSitePrepCostUsd);
    const softCost = Math.round(totalHardCost * 0.115 + 6500);
    const subtotal = totalHardCost + sitePrepCost + softCost;
    const contingencyCost = Math.round(subtotal * 0.05);
    const grandTotalCost = subtotal + contingencyCost;
    const pricePerSqft = Math.round(grandTotalCost / sqft);

    return {
      recommendedPlanSlug: plan.slug,
      recommendedPlanName: plan.name,
      sqft,
      finishTier,
      baseHardCost,
      finishAndCladdingCost,
      totalHardCost,
      sitePrepCost,
      softCost,
      contingencyCost,
      grandTotalCost,
      pricePerSqft,
      regionalHardCostMultiplier: regionalMult,
      expectedVariancePct: costPrediction.expectedVariancePct,
    };
  }

  private async resolvePlanBySlug(slug: string) {
    if (this.prisma.isConnected) {
      const dbPlan = await this.prisma.standardPlan.findUnique({
        where: { slug },
      });
      if (dbPlan) {
        return {
          id: dbPlan.id,
          slug: dbPlan.slug,
          name: dbPlan.name,
          sqftArea: dbPlan.sqftArea,
          bedrooms: Number(dbPlan.bedrooms),
          bathrooms: Number(dbPlan.bathrooms),
          baseCostPerSqft: Number(dbPlan.baseCostPerSqft),
          exteriorImageUrl: dbPlan.exteriorImageUrl,
          axon3dImageUrl: dbPlan.axon3dImageUrl,
        };
      }
    }

    const fallback =
      SEED_STANDARD_PLANS.find((p) => p.slug === slug) || SEED_STANDARD_PLANS[2];
    return {
      id: fallback.id,
      slug: fallback.slug,
      name: fallback.name,
      sqftArea: fallback.sqft,
      bedrooms: fallback.bedrooms,
      bathrooms: fallback.bathrooms,
      baseCostPerSqft: Number((fallback.baseHardCost / fallback.sqft).toFixed(2)),
      exteriorImageUrl: fallback.exteriorImageUrl,
      axon3dImageUrl: fallback.axon3dImageUrl,
    };
  }

  async getParcels(filter: LandParcelsFilterDto = {}) {
    const parsedBbox = parseBboxParam(filter.bbox);
    const parsedRadius = parseRadiusParams({
      lat: filter.lat,
      lng: filter.lng,
      radiusKm: filter.radiusKm,
    });
    const includeCustom = filter.includeCustom === true;
    const shouldPaginate = filter.page !== undefined || filter.limit !== undefined;
    const page = filter.page ?? 1;
    const limit = filter.limit ?? 24;

    if (this.prisma.isConnected) {
      let allowedIds: Set<string> | null = null;
      const distanceMap = new Map<string, number>();
      const customExclusionSql = includeCustom
        ? Prisma.empty
        : Prisma.sql`AND parcel_code NOT LIKE 'TIE-CUSTOM-%'`;

      if (parsedBbox) {
        const bboxRows = await this.prisma.$queryRaw<Array<{ id: string }>>(Prisma.sql`
          SELECT id
          FROM land_parcels
          WHERE geom IS NOT NULL
            ${customExclusionSql}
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
          FROM land_parcels
          WHERE geom IS NOT NULL
            ${customExclusionSql}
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

        const radiusIds = new Set<string>();
        for (const r of radiusRows) {
          radiusIds.add(r.id);
          distanceMap.set(r.id, Number(r.distanceKm));
        }

        allowedIds =
          allowedIds === null
            ? radiusIds
            : new Set(Array.from(allowedIds).filter((id) => radiusIds.has(id)));
      }

      const whereClause: Prisma.LandParcelWhereInput = {};
      if (!includeCustom) {
        whereClause.NOT = {
          parcelCode: {
            startsWith: 'TIE-CUSTOM-',
          },
        };
      }
      if (allowedIds !== null) {
        whereClause.id = { in: Array.from(allowedIds) };
      }
      if (filter.regionCode?.trim()) {
        whereClause.regionCode = {
          equals: filter.regionCode.trim().toUpperCase(),
          mode: 'insensitive',
        };
      }
      if (filter.minAreaM2 !== undefined) {
        whereClause.areaM2 = { gte: filter.minAreaM2 };
      }
      if (filter.maxSlopeDeg !== undefined) {
        whereClause.slopeDeg = { lte: filter.maxSlopeDeg };
      }

      const rows = await this.prisma.landParcel.findMany({
        where: whereClause,
        orderBy: { parcelCode: 'asc' },
      });

      const boundaryMap = new Map<string, Record<string, unknown>>();
      if (rows.length > 0) {
        const rowIds = rows.map((r) => r.id);
        const geoRows = await this.prisma.$queryRaw<
          Array<{ id: string; geojson: string | null }>
        >(Prisma.sql`
          SELECT id, ST_AsGeoJSON(boundary)::text AS "geojson"
          FROM land_parcels
          WHERE id IN (${Prisma.join(rowIds)})
            AND boundary IS NOT NULL
        `);
        for (const g of geoRows) {
          if (g.geojson) {
            try {
              boundaryMap.set(g.id, JSON.parse(g.geojson));
            } catch {
              // Ignore malformed JSON
            }
          }
        }
      }

      let serialized = rows.map((r) =>
        this.serializeParcel(r, boundaryMap.get(r.id) || null, distanceMap.get(r.id))
      );

      if (parsedRadius) {
        serialized = serialized.sort(
          (a, b) =>
            (a.distanceKm ?? Number.MAX_SAFE_INTEGER) -
            (b.distanceKm ?? Number.MAX_SAFE_INTEGER)
        );
      }

      if (shouldPaginate) {
        const total = serialized.length;
        const totalPages = Math.max(1, Math.ceil(total / limit));
        const start = (page - 1) * limit;
        return {
          items: serialized.slice(start, start + limit),
          meta: { total, page, limit, totalPages },
        };
      }

      return serialized;
    }

    const filteredOffline = OFFLINE_PARCELS_FALLBACK.filter((p) => {
      if (
        filter.regionCode &&
        p.regionCode.toLowerCase() !== filter.regionCode.trim().toLowerCase()
      ) {
        return false;
      }
      if (filter.minAreaM2 !== undefined && p.areaM2 < filter.minAreaM2) return false;
      if (filter.maxSlopeDeg !== undefined && p.slopeDeg > filter.maxSlopeDeg) return false;
      return true;
    }).map((p) => this.serializeParcel(p));

    if (shouldPaginate) {
      const total = filteredOffline.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const start = (page - 1) * limit;
      return {
        items: filteredOffline.slice(start, start + limit),
        meta: { total, page, limit, totalPages },
      };
    }

    return filteredOffline;
  }

  async evaluateLand(dto: EvaluateLandDto, userId?: string | null) {
    const hasParcelCode = Boolean(dto.parcelCode?.trim());
    const hasLat = dto.latitude !== undefined && dto.latitude !== null;
    const hasLng = dto.longitude !== undefined && dto.longitude !== null;

    if (hasLat !== hasLng) {
      throw new BadRequestException(
        'Both latitude and longitude must be provided together when evaluating coordinates.'
      );
    }
    if (!hasParcelCode && !hasLat) {
      throw new BadRequestException(
        'Either parcelCode or a valid (latitude, longitude) pair must be provided.'
      );
    }

    const intendedUseSlug = dto.intendedUseSlug?.trim() || 'second-home';
    const targetBedrooms = dto.targetBedrooms ?? 2;
    const finishTier = dto.finishTier || 'signature';
    const overrides = dto.gisOverrides || {};

    let resolvedParcel: any = null;
    let boundaryGeoJson: Record<string, unknown> | null = null;
    let pendingCustomParcel: {
      data: Prisma.LandParcelCreateInput;
      lat: number;
      lng: number;
      polyWkt: string;
    } | null = null;
    let safeUserId: string | null = userId || null;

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

      if (hasParcelCode) {
        const found = await this.prisma.landParcel.findUnique({
          where: { parcelCode: dto.parcelCode!.trim() },
        });
        if (!found) {
          throw new NotFoundException(
            `Land Parcel with code "${dto.parcelCode}" was not found.`
          );
        }
        resolvedParcel = found;
      } else {
        const lat = Number(dto.latitude);
        const lng = Number(dto.longitude);

        // Always interpolate from curated benchmark parcels (exclude ad-hoc TIE-CUSTOM-* pins)
        const nearestRows = await this.prisma.$queryRaw<
          Array<{ id: string; distanceMeters: number }>
        >(Prisma.sql`
          SELECT
            id,
            ST_Distance(
              geom::geography,
              ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography
            )::double precision AS "distanceMeters"
          FROM land_parcels
          WHERE geom IS NOT NULL
            AND parcel_code NOT LIKE 'TIE-CUSTOM-%'
          ORDER BY geom::geography <-> ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography
          LIMIT 1
        `);

        const nearestParcel =
          nearestRows.length > 0
            ? await this.prisma.landParcel.findUnique({
                where: { id: nearestRows[0].id },
              })
            : null;

        if (
          nearestParcel &&
          nearestRows[0].distanceMeters <= 45.0 &&
          dto.areaM2 === undefined &&
          Object.keys(overrides).length === 0
        ) {
          resolvedParcel = nearestParcel;
        } else {
          const customCode = `TIE-CUSTOM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
          const areaM2 = dto.areaM2 ?? nearestParcel?.areaM2 ?? 1800;
          const regionCode = (
            dto.regionCode?.trim() ||
            nearestParcel?.regionCode ||
            (lat >= 8 && lat <= 24 && lng >= 102 && lng <= 110 ? 'VN-BAVI' : 'US-CATSKILLS')
          ).toUpperCase();

          const customData: Prisma.LandParcelCreateInput = {
            parcelCode: customCode,
            title: `Custom Map Parcel (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
            regionCode,
            addressText: nearestParcel?.addressText || null,
            areaM2,
            elevationM: overrides.elevationM ?? nearestParcel?.elevationM ?? 195.0,
            slopeDeg: overrides.slopeDeg ?? nearestParcel?.slopeDeg ?? 9.2,
            aspectDeg: overrides.aspectDeg ?? nearestParcel?.aspectDeg ?? 160.0,
            ndvi: overrides.ndvi ?? nearestParcel?.ndvi ?? 0.68,
            mndwi: overrides.mndwi ?? nearestParcel?.mndwi ?? -0.22,
            distRoadM: overrides.distRoadM ?? nearestParcel?.distRoadM ?? 85.0,
            distPowerM: overrides.distPowerM ?? nearestParcel?.distPowerM ?? 110.0,
            distWaterM: overrides.distWaterM ?? nearestParcel?.distWaterM ?? 280.0,
            floodRiskIndex:
              overrides.floodRiskIndex ?? nearestParcel?.floodRiskIndex ?? 0.06,
            latitude: lat,
            longitude: lng,
            sourceMetaJson: {
              interpolatedFrom: nearestParcel?.parcelCode || null,
              userOverridesApplied: Object.keys(overrides).length > 0,
            } as Prisma.InputJsonValue,
          };

          pendingCustomParcel = {
            data: customData,
            lat,
            lng,
            polyWkt: this.buildPolygonWkt(lat, lng, areaM2),
          };
          resolvedParcel = { id: '', ...customData };
        }
      }

      if (!pendingCustomParcel && resolvedParcel?.id) {
        const geoRows = await this.prisma.$queryRaw<Array<{ geojson: string | null }>>(
          Prisma.sql`
            SELECT ST_AsGeoJSON(boundary)::text AS "geojson"
            FROM land_parcels
            WHERE id = ${resolvedParcel.id}
              AND boundary IS NOT NULL
          `
        );
        if (geoRows[0]?.geojson) {
          try {
            boundaryGeoJson = JSON.parse(geoRows[0].geojson);
          } catch {
            boundaryGeoJson = null;
          }
        }
      }
    } else {
      if (hasParcelCode) {
        resolvedParcel = OFFLINE_PARCELS_FALLBACK.find(
          (p) => p.parcelCode === dto.parcelCode!.trim()
        );
        if (!resolvedParcel) {
          throw new NotFoundException(
            `Land Parcel with code "${dto.parcelCode}" was not found.`
          );
        }
      } else {
        resolvedParcel = {
          id: crypto.randomUUID(),
          parcelCode: `TIE-CUSTOM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
          title: 'Offline Custom Parcel',
          regionCode: (dto.regionCode || 'VN-BAVI').toUpperCase(),
          addressText: null,
          areaM2: dto.areaM2 ?? 1800,
          elevationM: overrides.elevationM ?? 205.0,
          slopeDeg: overrides.slopeDeg ?? 8.8,
          aspectDeg: overrides.aspectDeg ?? 162.0,
          ndvi: overrides.ndvi ?? 0.69,
          mndwi: overrides.mndwi ?? -0.23,
          distRoadM: overrides.distRoadM ?? 75.0,
          distPowerM: overrides.distPowerM ?? 95.0,
          distWaterM: overrides.distWaterM ?? 260.0,
          floodRiskIndex: overrides.floodRiskIndex ?? 0.06,
          latitude: Number(dto.latitude),
          longitude: Number(dto.longitude),
        };
      }
    }

    const effectiveAreaM2 = Number(dto.areaM2 ?? resolvedParcel.areaM2);
    const effectiveRegion = (dto.regionCode?.trim() || resolvedParcel.regionCode).toUpperCase();
    const gisFeatures = {
      elevationM: Number(overrides.elevationM ?? resolvedParcel.elevationM),
      slopeDeg: Number(overrides.slopeDeg ?? resolvedParcel.slopeDeg),
      aspectDeg: Number(overrides.aspectDeg ?? resolvedParcel.aspectDeg ?? 165),
      ndvi: Number(overrides.ndvi ?? resolvedParcel.ndvi),
      mndwi: Number(overrides.mndwi ?? resolvedParcel.mndwi),
      distRoadM: Number(overrides.distRoadM ?? resolvedParcel.distRoadM),
      distPowerM: Number(overrides.distPowerM ?? resolvedParcel.distPowerM),
      distWaterM: Number(overrides.distWaterM ?? resolvedParcel.distWaterM ?? 300),
      floodRiskIndex: Number(
        overrides.floodRiskIndex ?? resolvedParcel.floodRiskIndex ?? 0.05
      ),
    };

    const mlResult = await this.mlScoringService.evaluateParcel({
      coordinates: {
        lat: Number(resolvedParcel.latitude),
        lng: Number(resolvedParcel.longitude),
      },
      regionCode: effectiveRegion,
      parcelAreaM2: effectiveAreaM2,
      gisFeatures,
      clientPreferences: {
        intendedUseSlug,
        targetBedrooms,
        finishTier,
      },
    });

    const topRecommendation = mlResult.recommendations[0];
    const recommendedPlan = await this.resolvePlanBySlug(
      topRecommendation?.standardPlanSlug || 'medium-bar'
    );
    const costEstimate = this.computeDynamicProForma(
      recommendedPlan,
      finishTier,
      mlResult.costPrediction
    );

    const referenceCode = `TIE-LSE-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    if (this.prisma.isConnected) {
      const txResult = await this.prisma.$transaction(async (tx) => {
        let finalParcel = resolvedParcel;
        let finalBoundary = boundaryGeoJson;

        if (pendingCustomParcel) {
          const createdParcel = await tx.landParcel.create({
            data: pendingCustomParcel.data,
          });
          await tx.$executeRaw(Prisma.sql`
            UPDATE land_parcels
            SET
              geom = ST_SetSRID(ST_MakePoint(${pendingCustomParcel.lng}, ${pendingCustomParcel.lat}), 4326),
              boundary = ST_SetSRID(ST_GeomFromText(${pendingCustomParcel.polyWkt}), 4326)
            WHERE id = ${createdParcel.id}
          `);
          const geoRows = await tx.$queryRaw<Array<{ geojson: string | null }>>(
            Prisma.sql`
              SELECT ST_AsGeoJSON(boundary)::text AS "geojson"
              FROM land_parcels
              WHERE id = ${createdParcel.id}
                AND boundary IS NOT NULL
            `
          );
          if (geoRows[0]?.geojson) {
            try {
              finalBoundary = JSON.parse(geoRows[0].geojson);
            } catch {
              finalBoundary = null;
            }
          }
          finalParcel = createdParcel;
        }

        const savedEval = await tx.landSuitabilityEvaluation.create({
          data: {
            referenceCode,
            landParcelId: finalParcel.id,
            userId: safeUserId,
            recommendedPlanId: recommendedPlan.id,
            suitabilityScore: mlResult.suitability.overallScore,
            grade: mlResult.suitability.grade,
            subScoresJson: {
              ...mlResult.suitability.subScores,
              buildable: mlResult.suitability.buildable,
              riskFlags: mlResult.suitability.riskFlags,
              featureContributions: mlResult.suitability.featureContributions,
              appliedGisFeatures: gisFeatures,
              appliedAreaM2: effectiveAreaM2,
              appliedRegionCode: effectiveRegion,
            } as unknown as Prisma.InputJsonValue,
            rankedPlansJson: mlResult.recommendations as unknown as Prisma.InputJsonValue,
            costEstimateJson: costEstimate as unknown as Prisma.InputJsonValue,
            modelVersion: mlResult.modelVersion,
            engineMode: mlResult.engineMode,
          },
        });

        return { savedEval, finalParcel, finalBoundary };
      });

      const effectiveParcelView = {
        ...txResult.finalParcel,
        areaM2: effectiveAreaM2,
        regionCode: effectiveRegion,
        ...gisFeatures,
      };

      return {
        id: txResult.savedEval.id,
        referenceCode: txResult.savedEval.referenceCode,
        engineMode: txResult.savedEval.engineMode,
        modelVersion: txResult.savedEval.modelVersion,
        userId: txResult.savedEval.userId,
        parcel: this.serializeParcel(effectiveParcelView, txResult.finalBoundary),
        appliedGisFeatures: gisFeatures,
        suitability: mlResult.suitability,
        recommendedPlan,
        recommendations: mlResult.recommendations,
        costEstimate,
        createdAt: txResult.savedEval.createdAt,
      };
    }

    const effectiveOfflineParcel = {
      ...resolvedParcel,
      areaM2: effectiveAreaM2,
      regionCode: effectiveRegion,
      ...gisFeatures,
    };

    const offlineRecord = {
      id: crypto.randomUUID(),
      referenceCode,
      engineMode: mlResult.engineMode,
      modelVersion: mlResult.modelVersion,
      userId: safeUserId,
      parcel: this.serializeParcel(effectiveOfflineParcel, null),
      appliedGisFeatures: gisFeatures,
      suitability: mlResult.suitability,
      recommendedPlan,
      recommendations: mlResult.recommendations,
      costEstimate,
      createdAt: new Date(),
    };
    this.offlineEvaluations.set(referenceCode, offlineRecord);
    return offlineRecord;
  }

  private async fetchBoundaryMap(
    parcelIds: string[]
  ): Promise<Map<string, Record<string, unknown>>> {
    const map = new Map<string, Record<string, unknown>>();
    const uniqueIds = Array.from(new Set(parcelIds.filter(Boolean)));
    if (!this.prisma.isConnected || uniqueIds.length === 0) {
      return map;
    }

    const geoRows = await this.prisma.$queryRaw<
      Array<{ id: string; geojson: string | null }>
    >(Prisma.sql`
      SELECT id, ST_AsGeoJSON(boundary)::text AS "geojson"
      FROM land_parcels
      WHERE id IN (${Prisma.join(uniqueIds)})
        AND boundary IS NOT NULL
    `);

    for (const row of geoRows) {
      if (row.geojson) {
        try {
          map.set(row.id, JSON.parse(row.geojson) as Record<string, unknown>);
        } catch {
          // Ignore malformed JSON
        }
      }
    }

    return map;
  }

  private serializeEvaluationRecord(
    found: any,
    boundaryGeoJson: Record<string, unknown> | null
  ) {
    const subObj = (found.subScoresJson || {}) as Record<string, any>;
    const storedAppliedGis =
      subObj.appliedGisFeatures && typeof subObj.appliedGisFeatures === 'object'
        ? subObj.appliedGisFeatures
        : {
            elevationM: Number(found.landParcel.elevationM),
            slopeDeg: Number(found.landParcel.slopeDeg),
            aspectDeg: Number(found.landParcel.aspectDeg ?? 165),
            ndvi: Number(found.landParcel.ndvi),
            mndwi: Number(found.landParcel.mndwi),
            distRoadM: Number(found.landParcel.distRoadM),
            distPowerM: Number(found.landParcel.distPowerM),
            distWaterM: Number(found.landParcel.distWaterM ?? 300),
            floodRiskIndex: Number(found.landParcel.floodRiskIndex ?? 0.05),
          };
    const effectiveParcelView = {
      ...found.landParcel,
      ...(subObj.appliedAreaM2 !== undefined ? { areaM2: Number(subObj.appliedAreaM2) } : {}),
      ...(subObj.appliedRegionCode ? { regionCode: String(subObj.appliedRegionCode) } : {}),
      ...storedAppliedGis,
    };

    return {
      id: found.id,
      referenceCode: found.referenceCode,
      engineMode: found.engineMode,
      modelVersion: found.modelVersion,
      userId: found.userId,
      parcel: this.serializeParcel(effectiveParcelView, boundaryGeoJson),
      appliedGisFeatures: storedAppliedGis,
      suitability: {
        overallScore: Number(found.suitabilityScore),
        grade: found.grade,
        buildable: subObj.buildable ?? Number(found.suitabilityScore) >= 45,
        subScores: {
          topography: Number(subObj.topography ?? 0),
          landscapeEcology: Number(subObj.landscapeEcology ?? 0),
          infrastructureAccess: Number(subObj.infrastructureAccess ?? 0),
        },
        riskFlags: Array.isArray(subObj.riskFlags) ? subObj.riskFlags : [],
        featureContributions: Array.isArray(subObj.featureContributions)
          ? subObj.featureContributions
          : [],
      },
      recommendedPlan: {
        id: found.recommendedPlan.id,
        slug: found.recommendedPlan.slug,
        name: found.recommendedPlan.name,
        sqftArea: found.recommendedPlan.sqftArea,
        bedrooms: Number(found.recommendedPlan.bedrooms),
        bathrooms: Number(found.recommendedPlan.bathrooms),
        baseCostPerSqft: Number(found.recommendedPlan.baseCostPerSqft),
        exteriorImageUrl: found.recommendedPlan.exteriorImageUrl,
        axon3dImageUrl: found.recommendedPlan.axon3dImageUrl,
      },
      recommendations: Array.isArray(found.rankedPlansJson) ? found.rankedPlansJson : [],
      costEstimate: found.costEstimateJson,
      createdAt: found.createdAt,
    };
  }

  async getMyEvaluations(userId: string, query: MyEvaluationsQueryDto = {}) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    if (this.prisma.isConnected) {
      const where: Prisma.LandSuitabilityEvaluationWhereInput = { userId };
      const [total, rows] = await this.prisma.$transaction([
        this.prisma.landSuitabilityEvaluation.count({ where }),
        this.prisma.landSuitabilityEvaluation.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * limit,
          take: limit,
          include: {
            landParcel: true,
            recommendedPlan: true,
          },
        }),
      ]);

      const boundaryMap = await this.fetchBoundaryMap(rows.map((r) => r.landParcelId));

      return {
        items: rows.map((row) =>
          this.serializeEvaluationRecord(row, boundaryMap.get(row.landParcelId) ?? null)
        ),
        meta: {
          total,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      };
    }

    const matching = Array.from(this.offlineEvaluations.values())
      .filter((item) => item.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const total = matching.length;
    const start = (page - 1) * limit;
    return {
      items: matching.slice(start, start + limit),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async compareEvaluations(rawRefs: string) {
    const seen = new Set<string>();
    const refs: string[] = [];
    for (const part of String(rawRefs || '').split(',')) {
      const normalized = part.trim().toUpperCase();
      if (!normalized || seen.has(normalized)) continue;
      seen.add(normalized);
      refs.push(normalized);
    }

    if (refs.length < 2 || refs.length > 3) {
      throw new BadRequestException(
        'Provide between 2 and 3 unique evaluation reference codes to compare.'
      );
    }

    let orderedItems: any[] = [];

    if (this.prisma.isConnected) {
      const rows = await this.prisma.landSuitabilityEvaluation.findMany({
        where: {
          referenceCode: { in: refs },
        },
        include: {
          landParcel: true,
          recommendedPlan: true,
        },
      });

      const byCode = new Map<string, any>();
      for (const row of rows) {
        byCode.set(row.referenceCode.toUpperCase(), row);
      }

      const missingRefs = refs.filter((code) => !byCode.has(code));
      if (missingRefs.length > 0) {
        throw new NotFoundException({
          message: `Land evaluation reference code(s) not found: ${missingRefs.join(', ')}`,
          missingRefs,
        });
      }

      const boundaryMap = await this.fetchBoundaryMap(rows.map((r) => r.landParcelId));
      orderedItems = refs.map((code) => {
        const row = byCode.get(code);
        return this.serializeEvaluationRecord(
          row,
          boundaryMap.get(row.landParcelId) ?? null
        );
      });
    } else {
      const missingRefs = refs.filter((code) => !this.offlineEvaluations.has(code));
      if (missingRefs.length > 0) {
        throw new NotFoundException({
          message: `Land evaluation reference code(s) not found: ${missingRefs.join(', ')}`,
          missingRefs,
        });
      }
      orderedItems = refs.map((code) => this.offlineEvaluations.get(code));
    }

    const pickMaxRef = (selector: (item: any) => number): string => {
      let best = orderedItems[0];
      let bestVal = selector(best);
      for (let i = 1; i < orderedItems.length; i += 1) {
        const val = selector(orderedItems[i]);
        if (val > bestVal) {
          bestVal = val;
          best = orderedItems[i];
        }
      }
      return best.referenceCode;
    };

    const pickMinRef = (selector: (item: any) => number): string => {
      let best = orderedItems[0];
      let bestVal = selector(best);
      for (let i = 1; i < orderedItems.length; i += 1) {
        const val = selector(orderedItems[i]);
        if (val < bestVal) {
          bestVal = val;
          best = orderedItems[i];
        }
      }
      return best.referenceCode;
    };

    return {
      items: orderedItems,
      highlights: {
        highestOverallScoreRef: pickMaxRef((it) => Number(it.suitability?.overallScore ?? 0)),
        highestTopographyRef: pickMaxRef((it) =>
          Number(it.suitability?.subScores?.topography ?? 0)
        ),
        highestEcologyRef: pickMaxRef((it) =>
          Number(it.suitability?.subScores?.landscapeEcology ?? 0)
        ),
        highestInfrastructureRef: pickMaxRef((it) =>
          Number(it.suitability?.subScores?.infrastructureAccess ?? 0)
        ),
        lowestGrandTotalCostRef: pickMinRef((it) =>
          Number(it.costEstimate?.grandTotalCost ?? Number.POSITIVE_INFINITY)
        ),
        lowestSlopeRef: pickMinRef((it) =>
          Number(it.appliedGisFeatures?.slopeDeg ?? it.parcel?.slopeDeg ?? Number.POSITIVE_INFINITY)
        ),
      },
    };
  }

  async getEvaluationByReferenceCode(referenceCode: string) {
    const code = referenceCode.trim().toUpperCase();

    if (this.prisma.isConnected) {
      const found = await this.prisma.landSuitabilityEvaluation.findUnique({
        where: { referenceCode: code },
        include: {
          landParcel: true,
          recommendedPlan: true,
        },
      });

      if (!found) {
        throw new NotFoundException(
          `Land evaluation "${referenceCode}" was not found.`
        );
      }

      const boundaryMap = await this.fetchBoundaryMap([found.landParcelId]);
      return this.serializeEvaluationRecord(
        found,
        boundaryMap.get(found.landParcelId) ?? null
      );
    }

    const offline = this.offlineEvaluations.get(code);
    if (!offline) {
      throw new NotFoundException(
        `Land evaluation "${referenceCode}" was not found.`
      );
    }
    return offline;
  }
}
