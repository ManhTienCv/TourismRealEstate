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
import { ExtractSpatialFeaturesDto } from './dto/extract-spatial-features.dto';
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

  public validateGeoJsonPolygon(raw: unknown): Record<string, unknown> {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new BadRequestException('boundaryGeoJson must be a valid GeoJSON Polygon object.');
    }
    const obj = raw as Record<string, unknown>;
    if (obj.type !== 'Polygon') {
      throw new BadRequestException('boundaryGeoJson.type must be "Polygon".');
    }
    if (!Array.isArray(obj.coordinates) || obj.coordinates.length === 0) {
      throw new BadRequestException(
        'boundaryGeoJson.coordinates must be a non-empty array of linear rings.'
      );
    }

    for (const ring of obj.coordinates) {
      if (!Array.isArray(ring) || ring.length < 4) {
        throw new BadRequestException(
          'Each Polygon linear ring must contain at least 4 coordinate positions.'
        );
      }
      for (const pos of ring) {
        if (
          !Array.isArray(pos) ||
          pos.length < 2 ||
          typeof pos[0] !== 'number' ||
          typeof pos[1] !== 'number' ||
          !Number.isFinite(pos[0]) ||
          !Number.isFinite(pos[1]) ||
          pos[0] < -180 ||
          pos[0] > 180 ||
          pos[1] < -90 ||
          pos[1] > 90
        ) {
          throw new BadRequestException(
            'Every Polygon vertex must be a valid [longitude, latitude] pair in WGS84 bounds.'
          );
        }
      }
      const first = ring[0] as [number, number];
      const last = ring[ring.length - 1] as [number, number];
      if (first[0] !== last[0] || first[1] !== last[1]) {
        throw new BadRequestException(
          'Polygon linear ring must be closed (first and last coordinate must match exactly).'
        );
      }
    }

    return {
      type: 'Polygon',
      coordinates: obj.coordinates,
    };
  }

  async getModelBenchmark() {
    return this.mlScoringService.getModelMetrics();
  }

  async extractSpatialFeatures(dto: ExtractSpatialFeaturesDto) {
    const hasBoundary = dto.boundaryGeoJson !== undefined && dto.boundaryGeoJson !== null;
    const hasLat = dto.latitude !== undefined && dto.latitude !== null;
    const hasLng = dto.longitude !== undefined && dto.longitude !== null;

    if (hasLat !== hasLng) {
      throw new BadRequestException(
        'Both latitude and longitude must be provided together when extracting spatial features.'
      );
    }
    if (!hasBoundary && !hasLat) {
      throw new BadRequestException(
        'Either boundaryGeoJson (Polygon) or a valid (latitude, longitude) coordinate pair is required.'
      );
    }

    const validatedPoly = hasBoundary
      ? this.validateGeoJsonPolygon(dto.boundaryGeoJson)
      : null;

    const t0 = performance.now();

    if (this.prisma.isConnected) {
      let centroidLat = hasLat ? Number(dto.latitude) : 21.0835;
      let centroidLng = hasLng ? Number(dto.longitude) : 105.3672;
      let areaM2 = dto.areaM2 ?? 1800;
      let perimeterM = Number((4 * Math.sqrt(areaM2)).toFixed(1));
      let normalizedBoundary: Record<string, unknown> | null = validatedPoly;
      let geoJsonText: string | null = null;

      if (validatedPoly) {
        geoJsonText = JSON.stringify(validatedPoly);
        let morphRows: Array<{
          isValid: boolean;
          validReason: string;
          areaM2: number;
          perimeterM: number;
          centroidLat: number;
          centroidLng: number;
          geoJson: string | null;
        }>;
        try {
          morphRows = await this.prisma.$queryRaw(Prisma.sql`
            WITH poly AS (
              SELECT ST_SetSRID(ST_GeomFromGeoJSON(${geoJsonText}), 4326) AS g
            )
            SELECT
              ST_IsValid(g) AS "isValid",
              ST_IsValidReason(g) AS "validReason",
              ST_Area(g::geography)::double precision AS "areaM2",
              ST_Perimeter(g::geography)::double precision AS "perimeterM",
              ST_Y(ST_Centroid(g))::double precision AS "centroidLat",
              ST_X(ST_Centroid(g))::double precision AS "centroidLng",
              ST_AsGeoJSON(g)::text AS "geoJson"
            FROM poly
          `);
        } catch (err: any) {
          throw new BadRequestException(
            `Malformed GeoJSON polygon geometry: ${err?.message || 'unable to parse GeoJSON'}`
          );
        }

        const morph = morphRows[0];
        if (!morph || !morph.isValid) {
          throw new BadRequestException(
            `Invalid GeoJSON polygon geometry (ST_IsValid=false): ${
              morph?.validReason || 'self-intersecting or degenerate ring'
            }`
          );
        }

        areaM2 = Number(morph.areaM2.toFixed(1));
        perimeterM = Number(morph.perimeterM.toFixed(1));
        centroidLat = Number(morph.centroidLat.toFixed(6));
        centroidLng = Number(morph.centroidLng.toFixed(6));

        if (!Number.isFinite(areaM2) || areaM2 < 50 || areaM2 > 500000) {
          throw new BadRequestException(
            `Polygon area (${areaM2} m2) must be within valid parcel bounds [50, 500000] m2.`
          );
        }
        if (morph.geoJson) {
          try {
            normalizedBoundary = JSON.parse(morph.geoJson) as Record<string, unknown>;
          } catch {
            normalizedBoundary = validatedPoly;
          }
        }
      } else {
        const wkt = this.buildPolygonWkt(centroidLat, centroidLng, areaM2);
        const pointMorph = await this.prisma.$queryRaw<
          Array<{ areaM2: number; perimeterM: number; geoJson: string | null }>
        >(Prisma.sql`
          WITH poly AS (
            SELECT ST_SetSRID(ST_GeomFromText(${wkt}), 4326) AS g
          )
          SELECT
            ST_Area(g::geography)::double precision AS "areaM2",
            ST_Perimeter(g::geography)::double precision AS "perimeterM",
            ST_AsGeoJSON(g)::text AS "geoJson"
          FROM poly
        `);
        if (pointMorph[0]) {
          areaM2 = Number(pointMorph[0].areaM2.toFixed(1));
          perimeterM = Number(pointMorph[0].perimeterM.toFixed(1));
          if (pointMorph[0].geoJson) {
            try {
              normalizedBoundary = JSON.parse(pointMorph[0].geoJson) as Record<string, unknown>;
            } catch {
              normalizedBoundary = null;
            }
          }
        }
      }

      const targetGeomSql = geoJsonText
        ? Prisma.sql`ST_SetSRID(ST_GeomFromGeoJSON(${geoJsonText}), 4326)`
        : Prisma.sql`ST_SetSRID(ST_MakePoint(${centroidLng}, ${centroidLat}), 4326)`;

      const spatialRows = await this.prisma.$queryRaw<
        Array<{
          nearestRoad: {
            feature_code: string;
            name: string;
            category: string | null;
            distance_m: number;
          } | null;
          nearestWater: {
            feature_code: string;
            name: string;
            category: string | null;
            distance_m: number;
          } | null;
          nearestTourism: {
            feature_code: string;
            name: string;
            category: string | null;
            distance_m: number;
          } | null;
          bufferStats: {
            amenity_count_1km: number;
            amenity_count_3km: number;
            tourism_count_3km: number;
          } | null;
          terrainMatch: {
            feature_code: string;
            name: string;
            category: string | null;
            region_code: string;
            metadata_json: Record<string, any> | null;
            matched_intersects: boolean;
          } | null;
        }>
      >(Prisma.sql`
        WITH target AS (
          SELECT ${targetGeomSql} AS geom
        ),
        nearest_road AS (
          SELECT
            f.feature_code,
            f.name,
            f.category,
            ROUND(ST_Distance(f.geom::geography, t.geom::geography)::numeric, 1)::double precision AS distance_m
          FROM gis_reference_features f, target t
          WHERE f.layer_type = 'ROAD'
            AND f.geom IS NOT NULL
          ORDER BY f.geom <-> t.geom
          LIMIT 1
        ),
        nearest_water AS (
          SELECT
            f.feature_code,
            f.name,
            f.category,
            ROUND(ST_Distance(f.geom::geography, t.geom::geography)::numeric, 1)::double precision AS distance_m
          FROM gis_reference_features f, target t
          WHERE f.layer_type = 'WATER'
            AND f.geom IS NOT NULL
          ORDER BY f.geom <-> t.geom
          LIMIT 1
        ),
        nearest_tourism AS (
          SELECT
            f.feature_code,
            f.name,
            f.category,
            ROUND(ST_Distance(f.geom::geography, t.geom::geography)::numeric, 1)::double precision AS distance_m
          FROM gis_reference_features f, target t
          WHERE f.layer_type = 'TOURISM'
            AND f.geom IS NOT NULL
          ORDER BY f.geom <-> t.geom
          LIMIT 1
        ),
        buffer_stats AS (
          SELECT
            COUNT(*) FILTER (
              WHERE f.layer_type = 'AMENITY'
                AND ST_DWithin(f.geom::geography, t.geom::geography, 1000.0)
            )::int AS amenity_count_1km,
            COUNT(*) FILTER (
              WHERE f.layer_type = 'AMENITY'
                AND ST_DWithin(f.geom::geography, t.geom::geography, 3000.0)
            )::int AS amenity_count_3km,
            COUNT(*) FILTER (
              WHERE f.layer_type = 'TOURISM'
                AND ST_DWithin(f.geom::geography, t.geom::geography, 3000.0)
            )::int AS tourism_count_3km
          FROM gis_reference_features f, target t
          WHERE f.geom IS NOT NULL
            AND f.layer_type IN ('AMENITY', 'TOURISM')
            AND f.geom && ST_Expand(
              t.geom,
              (3000.0 / 109000.0) / GREATEST(0.15, COS(RADIANS(${centroidLat})))
            )
        ),
        terrain_match AS (
          SELECT
            f.feature_code,
            f.name,
            f.category,
            f.region_code,
            f.metadata_json,
            ST_Intersects(f.geom, t.geom) AS matched_intersects
          FROM gis_reference_features f, target t
          WHERE f.layer_type = 'TERRAIN_ZONE'
            AND f.geom IS NOT NULL
          ORDER BY
            CASE WHEN ST_Intersects(f.geom, t.geom) THEN 0 ELSE 1 END ASC,
            f.geom <-> t.geom ASC
          LIMIT 1
        )
        SELECT
          (SELECT row_to_json(nearest_road) FROM nearest_road) AS "nearestRoad",
          (SELECT row_to_json(nearest_water) FROM nearest_water) AS "nearestWater",
          (SELECT row_to_json(nearest_tourism) FROM nearest_tourism) AS "nearestTourism",
          (SELECT row_to_json(buffer_stats) FROM buffer_stats) AS "bufferStats",
          (SELECT row_to_json(terrain_match) FROM terrain_match) AS "terrainMatch"
      `);

      const postgisQueryMs = Number((performance.now() - t0).toFixed(2));
      const row = spatialRows[0];
      const terrMeta = (row?.terrainMatch?.metadata_json || {}) as Record<string, any>;

      const rawDistRoadM = row?.nearestRoad ? Number(row.nearestRoad.distance_m) : 120;
      const rawDistWaterM = row?.nearestWater ? Number(row.nearestWater.distance_m) : 320;
      const rawDistTourismM = row?.nearestTourism ? Number(row.nearestTourism.distance_m) : 1400;

      const distRoadM = Number(Math.min(20000, Math.max(5, rawDistRoadM)).toFixed(1));
      const distWaterM = Number(Math.min(50000, Math.max(10, rawDistWaterM)).toFixed(1));
      const distTourismM = Number(Math.min(50000, Math.max(20, rawDistTourismM)).toFixed(1));
      const powerBaseline = Number(terrMeta.distPowerBaselineM ?? 95);
      const distPowerM = Number(
        Math.min(20000, Math.max(15, Math.round(powerBaseline * 0.55 + distRoadM * 0.65))).toFixed(1)
      );

      const amenityCount1km = Number(row?.bufferStats?.amenity_count_1km ?? 0);
      const amenityCount3km = Number(row?.bufferStats?.amenity_count_3km ?? 0);
      const tourismCount3km = Number(row?.bufferStats?.tourism_count_3km ?? 0);

      const compactnessIndex =
        perimeterM > 0
          ? Number(Math.min(1, (4 * Math.PI * areaM2) / (perimeterM * perimeterM)).toFixed(4))
          : 0;

      const regionCode =
        row?.terrainMatch?.region_code ||
        (centroidLat >= 8 && centroidLat <= 24 && centroidLng >= 102 && centroidLng <= 110
          ? 'VN-BAVI'
          : 'US-CATSKILLS');

      return {
        regionCode,
        centroid: {
          lat: centroidLat,
          lng: centroidLng,
        },
        parcelMorphology: {
          areaM2,
          perimeterM,
          compactnessIndex,
          isPolygonInput: hasBoundary,
        },
        gisFeatures: {
          elevationM: Number(terrMeta.elevationM ?? 205.0),
          slopeDeg: Number(terrMeta.slopeDeg ?? 9.2),
          aspectDeg: Number(terrMeta.aspectDeg ?? 160),
          ndvi: Number(terrMeta.ndvi ?? 0.7),
          mndwi: Number(terrMeta.mndwi ?? -0.22),
          distRoadM,
          distPowerM,
          distWaterM,
          distTourismM,
          amenityCount1km,
          amenityCount3km,
          floodRiskIndex: Number(terrMeta.floodRiskIndex ?? 0.06),
        },
        nearestRoad: row?.nearestRoad
          ? {
              featureCode: row.nearestRoad.feature_code,
              name: row.nearestRoad.name,
              category: row.nearestRoad.category,
              distanceM: Number(row.nearestRoad.distance_m),
            }
          : null,
        nearestWater: row?.nearestWater
          ? {
              featureCode: row.nearestWater.feature_code,
              name: row.nearestWater.name,
              category: row.nearestWater.category,
              distanceM: Number(row.nearestWater.distance_m),
            }
          : null,
        nearestTourism: row?.nearestTourism
          ? {
              featureCode: row.nearestTourism.feature_code,
              name: row.nearestTourism.name,
              category: row.nearestTourism.category,
              distanceM: Number(row.nearestTourism.distance_m),
            }
          : null,
        terrainZone: row?.terrainMatch
          ? {
              featureCode: row.terrainMatch.feature_code,
              name: row.terrainMatch.name,
              category: row.terrainMatch.category,
              regionCode: row.terrainMatch.region_code,
              matchedBy: row.terrainMatch.matched_intersects ? 'ST_Intersects' : 'KNN_FALLBACK',
            }
          : null,
        bufferMetrics: {
          amenityCount1km,
          amenityCount3km,
          tourismCount3km,
        },
        boundaryGeoJson: normalizedBoundary,
        postgisQueryMs,
      };
    }

    // Offline unit-test fallback (computes centroid & approximate area from polygon ring)
    let fallbackLat = hasLat ? Number(dto.latitude) : 21.0835;
    let fallbackLng = hasLng ? Number(dto.longitude) : 105.3672;
    let fallbackArea = dto.areaM2 ?? 1850;
    if (validatedPoly) {
      const ring = (validatedPoly.coordinates as number[][][])[0];
      const pts = ring.slice(0, -1);
      fallbackLng = Number(
        (pts.reduce((acc, p) => acc + p[0], 0) / Math.max(1, pts.length)).toFixed(6)
      );
      fallbackLat = Number(
        (pts.reduce((acc, p) => acc + p[1], 0) / Math.max(1, pts.length)).toFixed(6)
      );
      let shoelace = 0;
      for (let i = 0; i < ring.length - 1; i++) {
        const x1 = ring[i][0] * 111320 * Math.cos((fallbackLat * Math.PI) / 180);
        const y1 = ring[i][1] * 111320;
        const x2 = ring[i + 1][0] * 111320 * Math.cos((fallbackLat * Math.PI) / 180);
        const y2 = ring[i + 1][1] * 111320;
        shoelace += x1 * y2 - x2 * y1;
      }
      fallbackArea = Math.max(50, Number((Math.abs(shoelace) / 2).toFixed(1)));
    }
    const fallbackPerimeter = Number((4 * Math.sqrt(fallbackArea)).toFixed(1));
    return {
      regionCode:
        fallbackLat >= 8 && fallbackLat <= 24 && fallbackLng >= 102 && fallbackLng <= 110
          ? 'VN-BAVI'
          : 'US-CATSKILLS',
      centroid: { lat: fallbackLat, lng: fallbackLng },
      parcelMorphology: {
        areaM2: fallbackArea,
        perimeterM: fallbackPerimeter,
        compactnessIndex: 0.7854,
        isPolygonInput: hasBoundary,
      },
      gisFeatures: {
        elevationM: 215.4,
        slopeDeg: 8.6,
        aspectDeg: 162,
        ndvi: 0.71,
        mndwi: -0.26,
        distRoadM: 55,
        distPowerM: 75,
        distWaterM: 280,
        distTourismM: 920,
        amenityCount1km: 3,
        amenityCount3km: 6,
        floodRiskIndex: 0.06,
      },
      nearestRoad: {
        featureCode: 'GIS-VN-BAVI-ROAD-01',
        name: 'Tỉnh lộ 414 (Offline Fallback)',
        category: 'provincial_road',
        distanceM: 55,
      },
      nearestWater: {
        featureCode: 'GIS-VN-BAVI-WATER-02',
        name: 'Suối Yên Bài (Offline Fallback)',
        category: 'stream',
        distanceM: 280,
      },
      nearestTourism: {
        featureCode: 'GIS-VN-BAVI-TOUR-01',
        name: 'Vườn Quốc gia Ba Vì (Offline Fallback)',
        category: 'national_park',
        distanceM: 920,
      },
      terrainZone: {
        featureCode: 'GIS-VN-BAVI-TERR-01',
        name: 'Vùng đồi thoải Yên Bài (Offline Fallback)',
        category: 'upland_bench',
        regionCode: 'VN-BAVI',
        matchedBy: 'ST_Intersects',
      },
      bufferMetrics: {
        amenityCount1km: 3,
        amenityCount3km: 6,
        tourismCount3km: 2,
      },
      boundaryGeoJson: validatedPoly,
      postgisQueryMs: Number((performance.now() - t0).toFixed(2)),
    };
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
    const hasBoundary = dto.boundaryGeoJson !== undefined && dto.boundaryGeoJson !== null;

    if (hasLat !== hasLng) {
      throw new BadRequestException(
        'Both latitude and longitude must be provided together when evaluating coordinates.'
      );
    }
    if (!hasParcelCode && !hasLat && !hasBoundary) {
      throw new BadRequestException(
        'Either parcelCode, boundaryGeoJson (Polygon), or a valid (latitude, longitude) pair must be provided.'
      );
    }

    const intendedUseSlug = dto.intendedUseSlug?.trim() || 'second-home';
    const targetBedrooms = dto.targetBedrooms ?? 2;
    const finishTier = dto.finishTier || 'signature';
    const overrides = dto.gisOverrides || {};

    let resolvedParcel: any = null;
    let boundaryGeoJson: Record<string, unknown> | null = null;
    let spatialExtraction: Awaited<ReturnType<LandEvaluationService['extractSpatialFeatures']>> | null =
      null;
    let pendingCustomParcel: {
      data: Prisma.LandParcelCreateInput;
      lat: number;
      lng: number;
      polyWkt?: string;
      boundaryGeoJsonText?: string;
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
        spatialExtraction = await this.extractSpatialFeatures({
          latitude: Number(found.latitude),
          longitude: Number(found.longitude),
          areaM2: Number(dto.areaM2 ?? found.areaM2),
        });
      } else if (hasBoundary) {
        spatialExtraction = await this.extractSpatialFeatures({
          boundaryGeoJson: dto.boundaryGeoJson,
        });
        const lat = hasLat ? Number(dto.latitude) : spatialExtraction.centroid.lat;
        const lng = hasLng ? Number(dto.longitude) : spatialExtraction.centroid.lng;
        const areaM2 = dto.areaM2 ?? spatialExtraction.parcelMorphology.areaM2;
        const regionCode = (
          dto.regionCode?.trim() || spatialExtraction.regionCode
        ).toUpperCase();
        const customCode = `TIE-CUSTOM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
        const extracted = spatialExtraction.gisFeatures;

        const customData: Prisma.LandParcelCreateInput = {
          parcelCode: customCode,
          title: `Drawn GIS Parcel (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
          regionCode,
          addressText: spatialExtraction.terrainZone?.name || null,
          areaM2,
          elevationM: overrides.elevationM ?? extracted.elevationM,
          slopeDeg: overrides.slopeDeg ?? extracted.slopeDeg,
          aspectDeg: overrides.aspectDeg ?? extracted.aspectDeg,
          ndvi: overrides.ndvi ?? extracted.ndvi,
          mndwi: overrides.mndwi ?? extracted.mndwi,
          distRoadM: overrides.distRoadM ?? extracted.distRoadM,
          distPowerM: overrides.distPowerM ?? extracted.distPowerM,
          distWaterM: overrides.distWaterM ?? extracted.distWaterM,
          floodRiskIndex: overrides.floodRiskIndex ?? extracted.floodRiskIndex,
          latitude: lat,
          longitude: lng,
          sourceMetaJson: {
            extractedBy: 'postgis-gis-reference-features',
            terrainZone: spatialExtraction.terrainZone?.featureCode || null,
            nearestRoad: spatialExtraction.nearestRoad?.featureCode || null,
            userOverridesApplied: Object.keys(overrides).length > 0,
          } as Prisma.InputJsonValue,
        };

        pendingCustomParcel = {
          data: customData,
          lat,
          lng,
          boundaryGeoJsonText: JSON.stringify(
            spatialExtraction.boundaryGeoJson || dto.boundaryGeoJson
          ),
        };
        resolvedParcel = { id: '', ...customData };
      } else {
        const lat = Number(dto.latitude);
        const lng = Number(dto.longitude);

        spatialExtraction = await this.extractSpatialFeatures({
          latitude: lat,
          longitude: lng,
          areaM2: dto.areaM2,
        });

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
          const extracted = spatialExtraction.gisFeatures;
          const regionCode = (
            dto.regionCode?.trim() ||
            spatialExtraction.regionCode ||
            nearestParcel?.regionCode ||
            (lat >= 8 && lat <= 24 && lng >= 102 && lng <= 110 ? 'VN-BAVI' : 'US-CATSKILLS')
          ).toUpperCase();

          const customData: Prisma.LandParcelCreateInput = {
            parcelCode: customCode,
            title: `Custom Map Parcel (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
            regionCode,
            addressText:
              nearestParcel?.addressText || spatialExtraction.terrainZone?.name || null,
            areaM2,
            elevationM: overrides.elevationM ?? extracted.elevationM ?? nearestParcel?.elevationM ?? 195.0,
            slopeDeg: overrides.slopeDeg ?? extracted.slopeDeg ?? nearestParcel?.slopeDeg ?? 9.2,
            aspectDeg: overrides.aspectDeg ?? extracted.aspectDeg ?? nearestParcel?.aspectDeg ?? 160.0,
            ndvi: overrides.ndvi ?? extracted.ndvi ?? nearestParcel?.ndvi ?? 0.68,
            mndwi: overrides.mndwi ?? extracted.mndwi ?? nearestParcel?.mndwi ?? -0.22,
            distRoadM: overrides.distRoadM ?? extracted.distRoadM ?? nearestParcel?.distRoadM ?? 85.0,
            distPowerM: overrides.distPowerM ?? extracted.distPowerM ?? nearestParcel?.distPowerM ?? 110.0,
            distWaterM: overrides.distWaterM ?? extracted.distWaterM ?? nearestParcel?.distWaterM ?? 280.0,
            floodRiskIndex:
              overrides.floodRiskIndex ??
              extracted.floodRiskIndex ??
              nearestParcel?.floodRiskIndex ??
              0.06,
            latitude: lat,
            longitude: lng,
            sourceMetaJson: {
              interpolatedFrom: nearestParcel?.parcelCode || null,
              extractedBy: 'postgis-gis-reference-features',
              terrainZone: spatialExtraction.terrainZone?.featureCode || null,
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
        spatialExtraction = await this.extractSpatialFeatures({
          latitude: resolvedParcel.latitude,
          longitude: resolvedParcel.longitude,
          areaM2: dto.areaM2 ?? resolvedParcel.areaM2,
        });
      } else {
        spatialExtraction = await this.extractSpatialFeatures({
          ...(hasBoundary ? { boundaryGeoJson: dto.boundaryGeoJson } : {}),
          ...(hasLat ? { latitude: Number(dto.latitude), longitude: Number(dto.longitude) } : {}),
          ...(dto.areaM2 !== undefined ? { areaM2: dto.areaM2 } : {}),
        });
        boundaryGeoJson = spatialExtraction.boundaryGeoJson;
        resolvedParcel = {
          id: crypto.randomUUID(),
          parcelCode: `TIE-CUSTOM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
          title: hasBoundary ? 'Offline Drawn Parcel' : 'Offline Custom Parcel',
          regionCode: (dto.regionCode || spatialExtraction.regionCode || 'VN-BAVI').toUpperCase(),
          addressText: null,
          areaM2: dto.areaM2 ?? spatialExtraction.parcelMorphology.areaM2,
          elevationM: overrides.elevationM ?? spatialExtraction.gisFeatures.elevationM,
          slopeDeg: overrides.slopeDeg ?? spatialExtraction.gisFeatures.slopeDeg,
          aspectDeg: overrides.aspectDeg ?? spatialExtraction.gisFeatures.aspectDeg,
          ndvi: overrides.ndvi ?? spatialExtraction.gisFeatures.ndvi,
          mndwi: overrides.mndwi ?? spatialExtraction.gisFeatures.mndwi,
          distRoadM: overrides.distRoadM ?? spatialExtraction.gisFeatures.distRoadM,
          distPowerM: overrides.distPowerM ?? spatialExtraction.gisFeatures.distPowerM,
          distWaterM: overrides.distWaterM ?? spatialExtraction.gisFeatures.distWaterM,
          floodRiskIndex:
            overrides.floodRiskIndex ?? spatialExtraction.gisFeatures.floodRiskIndex,
          latitude: spatialExtraction.centroid.lat,
          longitude: spatialExtraction.centroid.lng,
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
      distTourismM: Number(
        overrides.distTourismM ?? spatialExtraction?.gisFeatures.distTourismM ?? 1500
      ),
      amenityCount1km: Number(
        overrides.amenityCount1km ?? spatialExtraction?.gisFeatures.amenityCount1km ?? 2
      ),
      amenityCount3km: Number(
        overrides.amenityCount3km ?? spatialExtraction?.gisFeatures.amenityCount3km ?? 6
      ),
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
        ...(dto.budgetUsd !== undefined ? { budgetUsd: dto.budgetUsd } : {}),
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

    const spatialSummary = spatialExtraction
      ? {
          nearestRoad: spatialExtraction.nearestRoad,
          nearestWater: spatialExtraction.nearestWater,
          nearestTourism: spatialExtraction.nearestTourism,
          terrainZone: spatialExtraction.terrainZone,
          bufferMetrics: spatialExtraction.bufferMetrics,
          parcelMorphology: spatialExtraction.parcelMorphology,
          postgisQueryMs: spatialExtraction.postgisQueryMs,
        }
      : null;

    const referenceCode = `TIE-LSE-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    if (this.prisma.isConnected) {
      const txResult = await this.prisma.$transaction(async (tx) => {
        let finalParcel = resolvedParcel;
        let finalBoundary = boundaryGeoJson;

        if (pendingCustomParcel) {
          const createdParcel = await tx.landParcel.create({
            data: pendingCustomParcel.data,
          });
          if (pendingCustomParcel.boundaryGeoJsonText) {
            await tx.$executeRaw(Prisma.sql`
              UPDATE land_parcels
              SET
                geom = ST_SetSRID(ST_MakePoint(${pendingCustomParcel.lng}, ${pendingCustomParcel.lat}), 4326),
                boundary = ST_SetSRID(ST_GeomFromGeoJSON(${pendingCustomParcel.boundaryGeoJsonText}), 4326)
              WHERE id = ${createdParcel.id}
            `);
          } else if (pendingCustomParcel.polyWkt) {
            await tx.$executeRaw(Prisma.sql`
              UPDATE land_parcels
              SET
                geom = ST_SetSRID(ST_MakePoint(${pendingCustomParcel.lng}, ${pendingCustomParcel.lat}), 4326),
                boundary = ST_SetSRID(ST_GeomFromText(${pendingCustomParcel.polyWkt}), 4326)
              WHERE id = ${createdParcel.id}
            `);
          }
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
              predictedGradeProba: mlResult.suitability.predictedGradeProba || {},
              shapBaseValue: mlResult.suitability.shapBaseValue ?? 0,
              shapExplanations: mlResult.suitability.shapExplanations || [],
              selectedSuitabilityAlgorithm: mlResult.selectedSuitabilityAlgorithm || null,
              recommendedHousingSolutionSlug: mlResult.recommendedHousingSolutionSlug || intendedUseSlug,
              housingSolutionRecommendations: mlResult.housingSolutionRecommendations || [],
              spatialExtraction: spatialSummary,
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
        selectedSuitabilityAlgorithm: mlResult.selectedSuitabilityAlgorithm || null,
        userId: txResult.savedEval.userId,
        parcel: this.serializeParcel(effectiveParcelView, txResult.finalBoundary),
        appliedGisFeatures: gisFeatures,
        spatialExtraction: spatialSummary,
        suitability: mlResult.suitability,
        recommendedHousingSolutionSlug:
          mlResult.recommendedHousingSolutionSlug || intendedUseSlug,
        housingSolutionRecommendations: mlResult.housingSolutionRecommendations || [],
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
      selectedSuitabilityAlgorithm: mlResult.selectedSuitabilityAlgorithm || null,
      userId: safeUserId,
      parcel: this.serializeParcel(effectiveOfflineParcel, boundaryGeoJson),
      appliedGisFeatures: gisFeatures,
      spatialExtraction: spatialSummary,
      suitability: mlResult.suitability,
      recommendedHousingSolutionSlug:
        mlResult.recommendedHousingSolutionSlug || intendedUseSlug,
      housingSolutionRecommendations: mlResult.housingSolutionRecommendations || [],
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
      selectedSuitabilityAlgorithm: subObj.selectedSuitabilityAlgorithm ?? null,
      userId: found.userId,
      parcel: this.serializeParcel(effectiveParcelView, boundaryGeoJson),
      appliedGisFeatures: storedAppliedGis,
      spatialExtraction: subObj.spatialExtraction ?? null,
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
        predictedGradeProba:
          subObj.predictedGradeProba && typeof subObj.predictedGradeProba === 'object'
            ? subObj.predictedGradeProba
            : {},
        shapBaseValue: Number(subObj.shapBaseValue ?? 0),
        shapExplanations: Array.isArray(subObj.shapExplanations) ? subObj.shapExplanations : [],
      },
      recommendedHousingSolutionSlug: subObj.recommendedHousingSolutionSlug ?? null,
      housingSolutionRecommendations: Array.isArray(subObj.housingSolutionRecommendations)
        ? subObj.housingSolutionRecommendations
        : [],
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
