import { Injectable, NotFoundException } from '@nestjs/common';
import { FieldReportProject, SEED_FIELD_REPORT } from '@tie/shared';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class FieldReportService {
  constructor(private readonly prisma: PrismaService) {}

  private serializeFieldReport(dbRow: any): FieldReportProject & Record<string, any> {
    const payload =
      dbRow.reportPayload && typeof dbRow.reportPayload === 'object'
        ? (dbRow.reportPayload as Partial<FieldReportProject>)
        : {};

    const stages = Array.isArray(payload.stages)
      ? payload.stages
      : Array.isArray(dbRow.stageHistory)
      ? dbRow.stageHistory
      : SEED_FIELD_REPORT.stages;

    return {
      ...SEED_FIELD_REPORT,
      ...payload,
      id: dbRow.id || payload.id || SEED_FIELD_REPORT.id,
      reportCode: dbRow.projectCode || payload.reportCode || SEED_FIELD_REPORT.reportCode,
      projectCode: dbRow.projectCode,
      clientEmail: dbRow.clientEmail,
      currentStage: dbRow.currentStage,
      currentStageIndex:
        typeof payload.currentStageIndex === 'number'
          ? payload.currentStageIndex
          : Math.max(0, Number(dbRow.currentStage ?? 1) - 1),
      stages,
      stageHistory: dbRow.stageHistory,
      estimatedBudget: Number(dbRow.estimatedBudget),
      actualSpent: Number(dbRow.actualSpent),
      variancePercentage: Number(dbRow.variancePercentage),
    };
  }

  /**
   * GET /api/v1/field-reports/:projectCode
   */
  async getByProjectCode(projectCode: string) {
    const normalized = projectCode.trim().toLowerCase();
    const isLatestAlias = normalized === 'latest' || normalized === 'demo';

    if (this.prisma.isConnected) {
      try {
        const found = isLatestAlias
          ? await this.prisma.fieldReport.findFirst({
              orderBy: { updatedAt: 'desc' },
            })
          : await this.prisma.fieldReport.findFirst({
              where: {
                projectCode: {
                  equals: projectCode.trim(),
                  mode: 'insensitive',
                },
              },
            });

        if (found) {
          return this.serializeFieldReport(found);
        }
      } catch {
        // Fallback below
      }

      throw new NotFoundException(
        `Field Report with project code "${projectCode}" was not found.`
      );
    }

    if (
      isLatestAlias ||
      SEED_FIELD_REPORT.reportCode.toLowerCase() === normalized
    ) {
      return {
        ...SEED_FIELD_REPORT,
        projectCode: SEED_FIELD_REPORT.reportCode,
        estimatedBudget: 620000,
        actualSpent: 418500,
        variancePercentage: -1.8,
      };
    }

    throw new NotFoundException(
      `Field Report with project code "${projectCode}" was not found.`
    );
  }

  /**
   * GET /api/v1/field-reports
   */
  async getAllReports() {
    if (this.prisma.isConnected) {
      try {
        const reports = await this.prisma.fieldReport.findMany({
          orderBy: { createdAt: 'desc' },
        });
        if (reports.length > 0) {
          return reports.map((r) => this.serializeFieldReport(r));
        }
      } catch {
        // Fallback
      }
    }

    return [
      {
        ...SEED_FIELD_REPORT,
        projectCode: SEED_FIELD_REPORT.reportCode,
        estimatedBudget: 620000,
        actualSpent: 418500,
        variancePercentage: -1.8,
      },
    ];
  }
}
