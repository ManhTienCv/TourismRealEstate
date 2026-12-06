import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CatalogService } from '../../src/modules/catalog/catalog.service';
import {
  CladdingChoice,
  FinishTier,
  TerrainType,
} from '../../src/modules/estimator/dto/custom-config.dto';
import { EstimatorService } from '../../src/modules/estimator/estimator.service';
import { FieldReportService } from '../../src/modules/field-report/field-report.service';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('TIE Backend Unit Suite (Offline / CI-Safe)', () => {
  let catalogService: CatalogService;
  let estimatorService: EstimatorService;
  let fieldReportService: FieldReportService;

  beforeEach(() => {
    const offlinePrisma = {
      isConnected: false,
    } as unknown as PrismaService;

    catalogService = new CatalogService(offlinePrisma);
    estimatorService = new EstimatorService(offlinePrisma);
    fieldReportService = new FieldReportService(offlinePrisma);
  });

  describe('CatalogService', () => {
    it('returns all 8 Housing Solutions aligned with @tie/shared shape', async () => {
      const solutions = await catalogService.getSolutions();
      expect(solutions).toHaveLength(8);
      const first = solutions[0];
      expect(first).toEqual(
        expect.objectContaining({
          slug: 'starter-home',
          title: 'Starter Home',
          buyerPersona: expect.any(String),
          idealPlans: expect.any(Array),
          recommendedBudget: expect.objectContaining({
            min: expect.any(Number),
            max: expect.any(Number),
          }),
          keyBenefits: expect.any(Array),
          heroImageUrl: expect.any(String),
        })
      );
    });

    it('resolves Housing Solution by slug and throws 404 on unknown slug', async () => {
      const starter = await catalogService.getSolutionBySlug('starter-home');
      expect(starter.slug).toBe('starter-home');
      expect(starter.title).toBe('Starter Home');

      await expect(
        catalogService.getSolutionBySlug('non-existent-solution')
      ).rejects.toThrow(NotFoundException);
    });

    it('filters Standard Plans and resolves detail by slug', async () => {
      const allPlans = await catalogService.getStandards({});
      expect(allPlans).toHaveLength(8);

      const threeBedPlans = await catalogService.getStandards({ minBeds: 3 });
      expect(threeBedPlans.length).toBeGreaterThan(0);
      expect(threeBedPlans.every((p) => p.bedrooms >= 3)).toBe(true);

      const mediumBar = await catalogService.getStandardBySlug('medium-bar');
      expect(mediumBar.slug).toBe('medium-bar');
      expect(mediumBar.sqft).toBeGreaterThan(0);
      expect(mediumBar.floorPlanUrl).toBeTruthy();
    });

    it('rejects malformed spatial bbox and incomplete radius queries with 400 BadRequestException', async () => {
      await expect(
        catalogService.getPortfolio({ bbox: '-75.0,41.0,-73.0' })
      ).rejects.toThrow(BadRequestException);

      await expect(
        catalogService.getPortfolio({ bbox: 'abc,def,ghi,jkl' })
      ).rejects.toThrow(BadRequestException);

      await expect(
        catalogService.getPortfolio({ bbox: '-73.0,42.0,-75.0,41.0' })
      ).rejects.toThrow(BadRequestException);

      await expect(
        catalogService.getPortfolio({ bbox: '-75.0,-95.0,-73.0,42.0' })
      ).rejects.toThrow(BadRequestException);

      await expect(
        catalogService.getPortfolio({ lat: 42.0, lng: -74.0 })
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('EstimatorService', () => {
    it('supports both @tie/web camelCase/slug DTO and legacy snake_case/id DTO identically', async () => {
      const camelResult = await estimatorService.calculateProForma({
        standardPlanSlug: 'medium-bar',
        customConfig: {
          terrain: TerrainType.SLOPED,
          finishTier: FinishTier.SIGNATURE,
          cladding: CladdingChoice.PINE,
          addons: ['wraparoundDeck', 'detachedSauna'],
        },
      });

      const snakeResult = await estimatorService.calculateProForma({
        standardPlanId: 'medium-bar',
        customConfig: {
          terrain: TerrainType.SLOPED,
          finish_tier: FinishTier.SIGNATURE,
          cladding: CladdingChoice.PINE,
          addons: ['deck_400sqft', 'detached_cedar_sauna'],
        },
      });

      expect(camelResult.grandTotalCost).toBeGreaterThan(0);
      expect(camelResult.grandTotalCost).toBe(snakeResult.grandTotalCost);
      expect(camelResult.costItems.length).toBeGreaterThanOrEqual(5);
      expect(camelResult.total_cost).toBe(camelResult.grandTotalCost);
    });
  });

  describe('FieldReportService', () => {
    it('returns 6-stage FieldReportProject shape for exact code and "latest"', async () => {
      const report = await fieldReportService.getByProjectCode('TIE-FR-CATSKILLS-0482');
      expect(report.reportCode).toBe('TIE-FR-CATSKILLS-0482');
      expect(report.stages).toHaveLength(6);

      const latest = await fieldReportService.getByProjectCode('latest');
      expect(latest.stages).toHaveLength(6);

      await expect(
        fieldReportService.getByProjectCode('UNKNOWN-CODE-999')
      ).rejects.toThrow(NotFoundException);
    });
  });
});
