import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { LeadStatus, LeadSubmissionType, Prisma, UserRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { buildCsvBuffer } from './csv.util';
import {
  AdminEstimatesExportQueryDto,
  AdminEstimatesQueryDto,
  AdminEvaluationsQueryDto,
  AdminLeadsExportQueryDto,
  AdminLeadsQueryDto,
  AdminParcelsQueryDto,
} from './dto/admin-query.dto';
import { CreateAdminParcelDto } from './dto/create-admin-parcel.dto';
import { UpdateAdminLeadDto } from './dto/update-admin-lead.dto';
import { UpdateAdminParcelDto } from './dto/update-admin-parcel.dto';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  private assertNotCustomCode(code: string): void {
    if (code.trim().toUpperCase().startsWith('TIE-CUSTOM-')) {
      throw new BadRequestException(
        'Catalog parcel codes cannot start with the reserved "TIE-CUSTOM-" prefix.'
      );
    }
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

  /**
   * Strict client-side & schema pre-validation of GeoJSON Polygon BEFORE hitting PostGIS.
   */
  public validateBoundaryGeoJson(raw: unknown): Record<string, unknown> {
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

  private async syncParcelGeometryTx(
    tx: Prisma.TransactionClient,
    parcelId: string,
    lat: number,
    lng: number,
    areaM2: number,
    boundaryGeoJson?: Record<string, unknown>
  ): Promise<Record<string, unknown> | null> {
    if (boundaryGeoJson) {
      const normalized = this.validateBoundaryGeoJson(boundaryGeoJson);
      const geoJsonText = JSON.stringify(normalized);
      try {
        const validityRows = await tx.$queryRaw<Array<{ isValid: boolean }>>(Prisma.sql`
          SELECT ST_IsValid(ST_SetSRID(ST_GeomFromGeoJSON(${geoJsonText}), 4326)) AS "isValid"
        `);
        if (!validityRows[0]?.isValid) {
          throw new BadRequestException(
            'boundaryGeoJson failed PostGIS ST_IsValid topology check (check for self-intersections).'
          );
        }

        await tx.$executeRaw(Prisma.sql`
          UPDATE land_parcels
          SET
            geom = ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326),
            boundary = ST_SetSRID(ST_GeomFromGeoJSON(${geoJsonText}), 4326)
          WHERE id = ${parcelId}
        `);
      } catch (err) {
        if (err instanceof BadRequestException) {
          throw err;
        }
        throw new BadRequestException(
          'Invalid boundaryGeoJson geometry rejected by PostGIS ST_GeomFromGeoJSON.'
        );
      }
    } else {
      const polyWkt = this.buildPolygonWkt(lat, lng, areaM2);
      await tx.$executeRaw(Prisma.sql`
        UPDATE land_parcels
        SET
          geom = ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326),
          boundary = ST_SetSRID(ST_GeomFromText(${polyWkt}), 4326)
        WHERE id = ${parcelId}
      `);
    }

    const geoRows = await tx.$queryRaw<Array<{ geojson: string | null }>>(Prisma.sql`
      SELECT ST_AsGeoJSON(boundary)::text AS "geojson"
      FROM land_parcels
      WHERE id = ${parcelId}
        AND boundary IS NOT NULL
    `);
    if (geoRows[0]?.geojson) {
      try {
        return JSON.parse(geoRows[0].geojson) as Record<string, unknown>;
      } catch {
        return null;
      }
    }
    return null;
  }

  private async checkMlHealth(): Promise<{
    status: 'online' | 'offline';
    modelVersion: string | null;
    latencyMs: number | null;
  }> {
    const baseUrl = (process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000').replace(
      /\/+$/,
      ''
    );
    const timeoutMs = Math.max(
      500,
      Number(process.env.ML_HEALTH_TIMEOUT_MS || process.env.ML_TIMEOUT_MS || 15000)
    );
    const start = Date.now();
    try {
      const res = await fetch(`${baseUrl}/health`, {
        method: 'GET',
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) {
        return { status: 'offline', modelVersion: null, latencyMs: null };
      }
      const data = (await res.json()) as { modelVersion?: string };
      return {
        status: 'online',
        modelVersion: typeof data?.modelVersion === 'string' ? data.modelVersion : null,
        latencyMs: Date.now() - start,
      };
    } catch {
      return { status: 'offline', modelVersion: null, latencyMs: null };
    }
  }

  private serializeAdminParcel(
    row: any,
    boundaryGeoJson: Record<string, unknown> | null,
    evaluationsCount: number
  ) {
    return {
      id: row.id,
      parcelCode: row.parcelCode,
      title: row.title || row.parcelCode,
      regionCode: row.regionCode,
      addressText: row.addressText ?? null,
      areaM2: Number(row.areaM2),
      elevationM: Number(row.elevationM),
      slopeDeg: Number(row.slopeDeg),
      aspectDeg:
        row.aspectDeg !== null && row.aspectDeg !== undefined
          ? Number(row.aspectDeg)
          : 165,
      ndvi: Number(row.ndvi),
      mndwi: Number(row.mndwi),
      distRoadM: Number(row.distRoadM),
      distPowerM: Number(row.distPowerM),
      distWaterM:
        row.distWaterM !== null && row.distWaterM !== undefined
          ? Number(row.distWaterM)
          : 300,
      floodRiskIndex: Number(row.floodRiskIndex ?? 0),
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
      location: {
        lat: Number(row.latitude),
        lng: Number(row.longitude),
      },
      boundaryGeoJson,
      evaluationsCount,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  // =========================================================================
  // 1. GET /api/v1/admin/overview
  // =========================================================================
  async getOverview() {
    const mlHealthPromise = this.checkMlHealth();

    if (!this.prisma.isConnected) {
      const mlService = await mlHealthPromise;
      return {
        counts: {
          users: 0,
          clients: 0,
          admins: 0,
          portfolioProjects: 0,
          developmentOpportunities: 0,
          standardPlans: 0,
          catalogLandParcels: 0,
          spacePlans: 0,
          projectEstimates: 0,
          landEvaluations: 0,
          leadsTotal: 0,
        },
        pendingBadges: {
          newLeads: 0,
          unverifiedTranslations: 0,
          customParcels: 0,
        },
        leadsByType: { QUIZ: 0, CONTACT: 0, NEWSLETTER: 0 },
        evaluationsByEngine: {
          'ml-lightgbm': 0,
          'ml-random-forest': 0,
          'deterministic-fallback': 0,
        },
        averageSuitabilityByRegion: [],
        recentActivity: { leads: [], evaluations: [] },
        systemHealth: {
          database: 'degraded' as const,
          postgisVersion: null,
          mlService,
        },
      };
    }

    const [
      usersCount,
      clientsCount,
      adminsCount,
      portfolioProjectsCount,
      developmentOpportunitiesCount,
      standardPlansCount,
      catalogLandParcelsCount,
      spacePlansCount,
      projectEstimatesCount,
      landEvaluationsCount,
      newLeadsCount,
      unverifiedTranslationsCount,
      customParcelsCount,
      leadsGrouped,
      evalsGrouped,
      recentLeads,
      recentEvals,
      regionScoresRaw,
      postgisRows,
      mlService,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { role: UserRole.CLIENT } }),
      this.prisma.user.count({ where: { role: UserRole.ADMIN } }),
      this.prisma.portfolioProject.count(),
      this.prisma.developmentOpportunity.count(),
      this.prisma.standardPlan.count(),
      this.prisma.landParcel.count({
        where: { NOT: { parcelCode: { startsWith: 'TIE-CUSTOM-' } } },
      }),
      this.prisma.spacePlan.count(),
      this.prisma.projectEstimate.count(),
      this.prisma.landSuitabilityEvaluation.count(),
      this.prisma.leadSubmission.count({ where: { status: LeadStatus.NEW } }),
      this.prisma.contentTranslation?.count
        ? this.prisma.contentTranslation.count({ where: { isVerified: false } })
        : Promise.resolve(0),
      this.prisma.landParcel.count({
        where: { parcelCode: { startsWith: 'TIE-CUSTOM-' } },
      }),
      this.prisma.leadSubmission.groupBy({
        by: ['type'],
        _count: { _all: true },
      }),
      this.prisma.landSuitabilityEvaluation.groupBy({
        by: ['engineMode'],
        _count: { _all: true },
      }),
      this.prisma.leadSubmission.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          type: true,
          email: true,
          fullName: true,
          locationText: true,
          partnershipType: true,
          createdAt: true,
        },
      }),
      this.prisma.landSuitabilityEvaluation.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          landParcel: {
            select: { parcelCode: true, title: true, regionCode: true },
          },
          recommendedPlan: {
            select: { slug: true, name: true },
          },
        },
      }),
      this.prisma.$queryRaw<
        Array<{ regionCode: string; count: number; avgScore: number }>
      >(Prisma.sql`
        SELECT
          COALESCE(e.sub_scores_json->>'appliedRegionCode', lp.region_code) AS "regionCode",
          COUNT(*)::int AS "count",
          ROUND(AVG(e.suitability_score)::numeric, 1)::double precision AS "avgScore"
        FROM land_suitability_evaluations e
        INNER JOIN land_parcels lp ON lp.id = e.land_parcel_id
        GROUP BY 1
        ORDER BY "count" DESC, "regionCode" ASC
      `),
      this.prisma
        .$queryRaw<Array<{ version: string }>>(Prisma.sql`SELECT PostGIS_Lib_Version() AS version`)
        .catch(() => [] as Array<{ version: string }>),
      mlHealthPromise,
    ]);

    const leadsByType = {
      QUIZ: 0,
      CONTACT: 0,
      NEWSLETTER: 0,
    };
    for (const row of leadsGrouped) {
      if (row.type in leadsByType) {
        leadsByType[row.type] = row._count._all;
      }
    }
    const leadsTotal = leadsByType.QUIZ + leadsByType.CONTACT + leadsByType.NEWSLETTER;

    const evaluationsByEngine: Record<string, number> = {
      'ml-lightgbm': 0,
      'ml-random-forest': 0,
      'deterministic-fallback': 0,
    };
    let liveMlTotal = 0;
    for (const row of evalsGrouped) {
      if (row.engineMode === 'ml-lightgbm' || row.engineMode === 'ml-random-forest') {
        liveMlTotal += row._count._all;
      } else {
        evaluationsByEngine[row.engineMode] =
          (evaluationsByEngine[row.engineMode] || 0) + row._count._all;
      }
    }
    evaluationsByEngine['ml-lightgbm'] = liveMlTotal;
    evaluationsByEngine['ml-random-forest'] = liveMlTotal;

    return {
      counts: {
        users: usersCount,
        clients: clientsCount,
        admins: adminsCount,
        portfolioProjects: portfolioProjectsCount,
        developmentOpportunities: developmentOpportunitiesCount,
        standardPlans: standardPlansCount,
        catalogLandParcels: catalogLandParcelsCount,
        spacePlans: spacePlansCount,
        projectEstimates: projectEstimatesCount,
        landEvaluations: landEvaluationsCount,
        leadsTotal,
      },
      pendingBadges: {
        newLeads: newLeadsCount,
        unverifiedTranslations: unverifiedTranslationsCount,
        customParcels: customParcelsCount,
      },
      leadsByType,
      evaluationsByEngine,
      averageSuitabilityByRegion: regionScoresRaw.map((r) => ({
        regionCode: r.regionCode,
        count: Number(r.count),
        avgScore: Number(r.avgScore),
      })),
      recentActivity: {
        leads: recentLeads,
        evaluations: recentEvals.map((e) => ({
          id: e.id,
          referenceCode: e.referenceCode,
          parcelCode: e.landParcel.parcelCode,
          parcelTitle: e.landParcel.title || e.landParcel.parcelCode,
          regionCode: e.landParcel.regionCode,
          suitabilityScore: Number(e.suitabilityScore),
          grade: e.grade,
          engineMode: e.engineMode,
          recommendedPlanName: e.recommendedPlan?.name || '',
          createdAt: e.createdAt,
        })),
      },
      systemHealth: {
        database: 'ok' as const,
        postgisVersion: postgisRows[0]?.version || null,
        mlService,
      },
    };
  }

  // =========================================================================
  // 2. Leads Listing, Mini-CRM Update & CSV Export
  // =========================================================================
  private buildLeadsWhere(filter: {
    type?: LeadSubmissionType;
    status?: LeadStatus;
    q?: string;
  }): Prisma.LeadSubmissionWhereInput {
    const where: Prisma.LeadSubmissionWhereInput = {};
    if (filter.type) {
      where.type = filter.type;
    }
    if (filter.status) {
      where.status = filter.status;
    }
    if (filter.q?.trim()) {
      const q = filter.q.trim();
      where.OR = [
        { email: { contains: q, mode: 'insensitive' } },
        { fullName: { contains: q, mode: 'insensitive' } },
        { locationText: { contains: q, mode: 'insensitive' } },
      ];
    }
    return where;
  }

  private serializeAdminLead(row: {
    id: string;
    type: LeadSubmissionType;
    status: LeadStatus;
    adminNotes: string | null;
    assignedTo: string | null;
    email: string;
    fullName: string | null;
    phone: string | null;
    locationText: string | null;
    partnershipType: string | null;
    payload: Prisma.JsonValue;
    userId: string | null;
    user?: {
      id: string;
      email: string;
      fullName: string;
      role: UserRole;
    } | null;
    createdAt: Date;
    updatedAt: Date;
  }) {
    const payload =
      row.payload && typeof row.payload === 'object'
        ? (row.payload as Record<string, unknown>)
        : {};
    return {
      id: row.id,
      type: row.type,
      status: row.status,
      adminNotes: row.adminNotes ?? null,
      assignedTo: row.assignedTo ?? null,
      referenceCode: typeof payload.referenceCode === 'string' ? payload.referenceCode : null,
      email: row.email,
      fullName: row.fullName,
      phone: row.phone,
      locationText: row.locationText,
      partnershipType: row.partnershipType,
      payload,
      userId: row.userId,
      user: row.user ?? null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async getLeads(query: AdminLeadsQueryDto = {}) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where = this.buildLeadsWhere(query);

    if (!this.prisma.isConnected) {
      return { items: [], meta: { total: 0, page, limit, totalPages: 1 } };
    }

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.leadSubmission.count({ where }),
      this.prisma.leadSubmission.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          user: {
            select: { id: true, email: true, fullName: true, role: true },
          },
        },
      }),
    ]);

    return {
      items: rows.map((row) => this.serializeAdminLead(row)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async updateLead(id: string, dto: UpdateAdminLeadDto) {
    if (!this.prisma.isConnected) {
      throw new NotFoundException(`Lead "${id}" is unavailable offline.`);
    }

    const existing = await this.prisma.leadSubmission.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException(`Lead "${id}" not found.`);
    }

    const updateData: Prisma.LeadSubmissionUpdateInput = {};
    if (dto.status !== undefined) {
      updateData.status = dto.status;
    }
    if (dto.adminNotes !== undefined) {
      updateData.adminNotes = dto.adminNotes;
    }
    if (dto.assignedTo !== undefined) {
      updateData.assignedTo = dto.assignedTo;
    }

    const updated = await this.prisma.leadSubmission.update({
      where: { id },
      data: updateData,
      include: {
        user: {
          select: { id: true, email: true, fullName: true, role: true },
        },
      },
    });

    return this.serializeAdminLead(updated);
  }

  async exportLeadsCsv(query: AdminLeadsExportQueryDto = {}): Promise<Buffer> {
    const where = this.buildLeadsWhere(query);
    const rows = this.prisma.isConnected
      ? await this.prisma.leadSubmission.findMany({
          where,
          orderBy: { createdAt: 'desc' },
        })
      : [];

    const headers = [
      'ID',
      'Type',
      'Status',
      'Reference Code',
      'Email',
      'Full Name',
      'Phone',
      'Location',
      'Partnership Type',
      'Assigned To',
      'Admin Notes',
      'User ID',
      'Created At',
    ];

    const dataRows = rows.map((r) => {
      const payload =
        r.payload && typeof r.payload === 'object'
          ? (r.payload as Record<string, unknown>)
          : {};
      return [
        r.id,
        r.type,
        r.status,
        typeof payload.referenceCode === 'string' ? payload.referenceCode : '',
        r.email,
        r.fullName || '',
        r.phone || '',
        r.locationText || '',
        r.partnershipType || '',
        r.assignedTo || '',
        r.adminNotes || '',
        r.userId || '',
        r.createdAt,
      ];
    });

    return buildCsvBuffer(headers, dataRows);
  }

  // =========================================================================
  // 3. Project Estimates Listing & CSV Export
  // =========================================================================
  private buildEstimatesWhere(filter: {
    q?: string;
    standardPlanSlug?: string;
  }): Prisma.ProjectEstimateWhereInput {
    const where: Prisma.ProjectEstimateWhereInput = {};
    if (filter.standardPlanSlug?.trim()) {
      where.standardPlan = {
        slug: { equals: filter.standardPlanSlug.trim().toLowerCase(), mode: 'insensitive' },
      };
    }
    if (filter.q?.trim()) {
      const q = filter.q.trim();
      where.OR = [
        { referenceCode: { contains: q, mode: 'insensitive' } },
        { clientName: { contains: q, mode: 'insensitive' } },
        { clientEmail: { contains: q, mode: 'insensitive' } },
      ];
    }
    return where;
  }

  async getEstimates(query: AdminEstimatesQueryDto = {}) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where = this.buildEstimatesWhere(query);

    if (!this.prisma.isConnected) {
      return { items: [], meta: { total: 0, page, limit, totalPages: 1 } };
    }

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.projectEstimate.count({ where }),
      this.prisma.projectEstimate.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          standardPlan: { select: { id: true, slug: true, name: true, sqftArea: true } },
          housingSolution: { select: { id: true, slug: true, name: true } },
          user: { select: { id: true, email: true, fullName: true } },
        },
      }),
    ]);

    return {
      items: rows.map((row) => ({
        id: row.id,
        referenceCode: row.referenceCode,
        clientName: row.clientName,
        clientEmail: row.clientEmail,
        clientPhone: row.clientPhone,
        landStatus: row.landStatus,
        standardPlan: row.standardPlan,
        housingSolution: row.housingSolution,
        user: row.user,
        customConfig: row.customConfig,
        costBreakdown: row.costBreakdown,
        createdAt: row.createdAt,
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async exportEstimatesCsv(query: AdminEstimatesExportQueryDto = {}): Promise<Buffer> {
    const where = this.buildEstimatesWhere(query);
    const rows = this.prisma.isConnected
      ? await this.prisma.projectEstimate.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          include: {
            standardPlan: { select: { slug: true, name: true } },
            housingSolution: { select: { slug: true, name: true } },
          },
        })
      : [];

    const headers = [
      'Reference Code',
      'Client Name',
      'Client Email',
      'Client Phone',
      'Land Status',
      'Standard Plan',
      'Housing Solution',
      'Grand Total USD',
      'Price Per Sqft USD',
      'Timeline Weeks',
      'Created At',
    ];

    const dataRows = rows.map((r) => {
      const cb =
        r.costBreakdown && typeof r.costBreakdown === 'object'
          ? (r.costBreakdown as Record<string, unknown>)
          : {};
      return [
        r.referenceCode,
        r.clientName,
        r.clientEmail,
        r.clientPhone || '',
        r.landStatus,
        r.standardPlan?.name || '',
        r.housingSolution?.name || '',
        cb.grandTotalCost ?? cb.total_cost ?? '',
        cb.pricePerSqft ?? cb.price_per_sqft ?? '',
        cb.estimatedTimelineWeeks ?? cb.estimated_timeline_weeks ?? '',
        r.createdAt,
      ];
    });

    return buildCsvBuffer(headers, dataRows);
  }

  // =========================================================================
  // 4. Land Suitability Evaluations History
  // =========================================================================
  async getEvaluations(query: AdminEvaluationsQueryDto = {}) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    if (!this.prisma.isConnected) {
      return { items: [], meta: { total: 0, page, limit, totalPages: 1 } };
    }

    const andConditions: Prisma.LandSuitabilityEvaluationWhereInput[] = [];
    if (query.regionCode) {
      andConditions.push({
        landParcel: {
          regionCode: { equals: query.regionCode, mode: 'insensitive' },
        },
      });
    }
    if (query.engineMode) {
      if (query.engineMode === 'ml-lightgbm' || query.engineMode === 'ml-random-forest') {
        andConditions.push({
          engineMode: { in: ['ml-lightgbm', 'ml-random-forest'] },
        });
      } else {
        andConditions.push({ engineMode: query.engineMode });
      }
    }
    if (query.grade) {
      andConditions.push({ grade: query.grade });
    }
    if (query.q?.trim()) {
      const q = query.q.trim();
      andConditions.push({
        OR: [
          { referenceCode: { contains: q, mode: 'insensitive' } },
          { landParcel: { parcelCode: { contains: q, mode: 'insensitive' } } },
          { landParcel: { title: { contains: q, mode: 'insensitive' } } },
        ],
      });
    }

    const where: Prisma.LandSuitabilityEvaluationWhereInput =
      andConditions.length > 0 ? { AND: andConditions } : {};

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.landSuitabilityEvaluation.count({ where }),
      this.prisma.landSuitabilityEvaluation.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          landParcel: {
            select: {
              id: true,
              parcelCode: true,
              title: true,
              regionCode: true,
              areaM2: true,
              slopeDeg: true,
              latitude: true,
              longitude: true,
            },
          },
          recommendedPlan: {
            select: { id: true, slug: true, name: true, sqftArea: true },
          },
          user: {
            select: { id: true, email: true, fullName: true },
          },
        },
      }),
    ]);

    return {
      items: rows.map((row) => ({
        id: row.id,
        referenceCode: row.referenceCode,
        suitabilityScore: Number(row.suitabilityScore),
        grade: row.grade,
        engineMode: row.engineMode,
        modelVersion: row.modelVersion,
        parcel: row.landParcel,
        recommendedPlan: row.recommendedPlan,
        user: row.user,
        costEstimate: row.costEstimateJson,
        subScores: row.subScoresJson,
        createdAt: row.createdAt,
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  // =========================================================================
  // 5. Land Parcels GIS CRUD (PostGIS Point + Polygon Transaction)
  // =========================================================================
  async getParcels(query: AdminParcelsQueryDto = {}) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const includeCustom = query.includeCustom === true;

    if (!this.prisma.isConnected) {
      return { items: [], meta: { total: 0, page, limit, totalPages: 1 } };
    }

    const andConditions: Prisma.LandParcelWhereInput[] = [];
    if (!includeCustom) {
      andConditions.push({
        NOT: { parcelCode: { startsWith: 'TIE-CUSTOM-' } },
      });
    }
    if (query.regionCode) {
      andConditions.push({
        regionCode: { equals: query.regionCode, mode: 'insensitive' },
      });
    }
    if (query.q?.trim()) {
      const q = query.q.trim();
      andConditions.push({
        OR: [
          { parcelCode: { contains: q, mode: 'insensitive' } },
          { title: { contains: q, mode: 'insensitive' } },
          { addressText: { contains: q, mode: 'insensitive' } },
        ],
      });
    }

    const where: Prisma.LandParcelWhereInput =
      andConditions.length > 0 ? { AND: andConditions } : {};

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.landParcel.count({ where }),
      this.prisma.landParcel.findMany({
        where,
        orderBy: [{ regionCode: 'asc' }, { parcelCode: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
        include: {
          _count: {
            select: { evaluations: true },
          },
        },
      }),
    ]);

    const boundaryMap = new Map<string, Record<string, unknown>>();
    if (rows.length > 0) {
      const ids = rows.map((r) => r.id);
      const geoRows = await this.prisma.$queryRaw<
        Array<{ id: string; geojson: string | null }>
      >(Prisma.sql`
        SELECT id, ST_AsGeoJSON(boundary)::text AS "geojson"
        FROM land_parcels
        WHERE id IN (${Prisma.join(ids)})
          AND boundary IS NOT NULL
      `);
      for (const g of geoRows) {
        if (g.geojson) {
          try {
            boundaryMap.set(g.id, JSON.parse(g.geojson) as Record<string, unknown>);
          } catch {
            // Ignore malformed JSON
          }
        }
      }
    }

    return {
      items: rows.map((row) =>
        this.serializeAdminParcel(
          row,
          boundaryMap.get(row.id) || null,
          row._count.evaluations
        )
      ),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async createParcel(dto: CreateAdminParcelDto) {
    const parcelCode = dto.parcelCode.trim().toUpperCase();
    const regionCode = dto.regionCode.trim().toUpperCase();
    this.assertNotCustomCode(parcelCode);

    if (dto.boundaryGeoJson) {
      this.validateBoundaryGeoJson(dto.boundaryGeoJson);
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const created = await tx.landParcel.create({
          data: {
            parcelCode,
            title: dto.title.trim(),
            regionCode,
            addressText: dto.addressText ?? null,
            areaM2: dto.areaM2,
            elevationM: dto.elevationM,
            slopeDeg: dto.slopeDeg,
            aspectDeg: dto.aspectDeg ?? 165,
            ndvi: dto.ndvi,
            mndwi: dto.mndwi,
            distRoadM: dto.distRoadM,
            distPowerM: dto.distPowerM,
            distWaterM: dto.distWaterM ?? 300,
            floodRiskIndex: dto.floodRiskIndex,
            latitude: dto.latitude,
            longitude: dto.longitude,
            sourceMetaJson: {
              createdVia: 'admin-portal',
              customBoundaryProvided: Boolean(dto.boundaryGeoJson),
            } as Prisma.InputJsonValue,
          },
        });

        const boundaryGeoJson = await this.syncParcelGeometryTx(
          tx,
          created.id,
          created.latitude,
          created.longitude,
          created.areaM2,
          dto.boundaryGeoJson
        );

        return this.serializeAdminParcel(created, boundaryGeoJson, 0);
      });
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        throw new ConflictException(
          `Land parcel with parcelCode "${parcelCode}" already exists.`
        );
      }
      throw err;
    }
  }

  async updateParcel(id: string, dto: UpdateAdminParcelDto) {
    if (dto.parcelCode !== undefined) {
      this.assertNotCustomCode(dto.parcelCode);
    }
    if (dto.boundaryGeoJson !== undefined) {
      this.validateBoundaryGeoJson(dto.boundaryGeoJson);
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const existing = await tx.landParcel.findUnique({
          where: { id },
          include: {
            _count: { select: { evaluations: true } },
          },
        });

        if (!existing) {
          throw new NotFoundException(`Land parcel "${id}" was not found.`);
        }

        const data: Prisma.LandParcelUpdateInput = {};
        if (dto.parcelCode !== undefined) {
          data.parcelCode = dto.parcelCode.trim().toUpperCase();
        }
        if (dto.title !== undefined) data.title = dto.title.trim();
        if (dto.regionCode !== undefined) {
          data.regionCode = dto.regionCode.trim().toUpperCase();
        }
        if (dto.addressText !== undefined) data.addressText = dto.addressText;
        if (dto.areaM2 !== undefined) data.areaM2 = dto.areaM2;
        if (dto.elevationM !== undefined) data.elevationM = dto.elevationM;
        if (dto.slopeDeg !== undefined) data.slopeDeg = dto.slopeDeg;
        if (dto.aspectDeg !== undefined) data.aspectDeg = dto.aspectDeg;
        if (dto.ndvi !== undefined) data.ndvi = dto.ndvi;
        if (dto.mndwi !== undefined) data.mndwi = dto.mndwi;
        if (dto.distRoadM !== undefined) data.distRoadM = dto.distRoadM;
        if (dto.distPowerM !== undefined) data.distPowerM = dto.distPowerM;
        if (dto.distWaterM !== undefined) data.distWaterM = dto.distWaterM;
        if (dto.floodRiskIndex !== undefined) data.floodRiskIndex = dto.floodRiskIndex;
        if (dto.latitude !== undefined) data.latitude = dto.latitude;
        if (dto.longitude !== undefined) data.longitude = dto.longitude;

        const updated = await tx.landParcel.update({
          where: { id },
          data,
        });

        const shouldResyncGeom =
          dto.latitude !== undefined ||
          dto.longitude !== undefined ||
          dto.areaM2 !== undefined ||
          dto.boundaryGeoJson !== undefined;

        let boundaryGeoJson: Record<string, unknown> | null = null;
        if (shouldResyncGeom) {
          boundaryGeoJson = await this.syncParcelGeometryTx(
            tx,
            updated.id,
            updated.latitude,
            updated.longitude,
            updated.areaM2,
            dto.boundaryGeoJson
          );
        } else {
          const geoRows = await tx.$queryRaw<Array<{ geojson: string | null }>>(
            Prisma.sql`
              SELECT ST_AsGeoJSON(boundary)::text AS "geojson"
              FROM land_parcels
              WHERE id = ${updated.id}
                AND boundary IS NOT NULL
            `
          );
          if (geoRows[0]?.geojson) {
            try {
              boundaryGeoJson = JSON.parse(geoRows[0].geojson) as Record<
                string,
                unknown
              >;
            } catch {
              boundaryGeoJson = null;
            }
          }
        }

        return this.serializeAdminParcel(
          updated,
          boundaryGeoJson,
          existing._count.evaluations
        );
      });
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        throw new ConflictException(
          `Land parcel with parcelCode "${dto.parcelCode?.trim().toUpperCase()}" already exists.`
        );
      }
      throw err;
    }
  }

  async deleteParcel(id: string) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.landParcel.findUnique({
        where: { id },
        select: { id: true, parcelCode: true },
      });

      if (!existing) {
        throw new NotFoundException(`Land parcel "${id}" was not found.`);
      }

      const evaluationsCount = await tx.landSuitabilityEvaluation.count({
        where: { landParcelId: id },
      });

      if (evaluationsCount > 0) {
        throw new ConflictException(
          `Cannot delete parcel "${existing.parcelCode}" because it has ${evaluationsCount} linked evaluation report(s).`
        );
      }

      await tx.landParcel.delete({ where: { id } });
      return { deleted: true, id };
    });
  }
}
