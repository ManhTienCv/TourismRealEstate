import { ValidationPipe } from '@nestjs/common';
import { CatalogService } from '../../src/modules/catalog/catalog.service';
import { PortfolioFilterDto } from '../../src/modules/catalog/dto/portfolio-filter.dto';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('Phase B Unit Suite — Vietnam Portfolio Priority & Filtering', () => {
  const pipe = new ValidationPipe({
    whitelist: true,
    transform: true,
    forbidNonWhitelisted: true,
    transformOptions: { enableImplicitConversion: true },
  });

  it('normalizes PortfolioFilterDto country & regionCode and rejects invalid country values', async () => {
    const vnDto = (await pipe.transform(
      { country: ' vn ', regionCode: ' vn-bavi ' },
      { type: 'query', metatype: PortfolioFilterDto }
    )) as PortfolioFilterDto;
    expect(vnDto.country).toBe('VN');
    expect(vnDto.regionCode).toBe('VN-BAVI');

    const emptyDto = (await pipe.transform(
      { country: '', regionCode: '   ' },
      { type: 'query', metatype: PortfolioFilterDto }
    )) as PortfolioFilterDto;
    expect(emptyDto.country).toBeUndefined();
    expect(emptyDto.regionCode).toBeUndefined();

    await expect(
      pipe.transform(
        { country: 'FR' },
        { type: 'query', metatype: PortfolioFilterDto }
      )
    ).rejects.toThrow();
  });

  it('orders Vietnam projects ahead of US benchmarks and supports country/regionCode filtering via Prisma query', async () => {
    const findManyMock = jest.fn().mockResolvedValue([
      {
        id: 'vn-1',
        slug: 'vn-quin-pavilion-ba-vi',
        title: 'Quin Pavilion',
        location: 'Ba Vì, Hà Nội',
        country: 'VN',
        regionCode: 'VN-BAVI',
        isFeatured: true,
        sortOrder: 1,
        status: 'Completed',
        actualSqft: 3229,
        bedrooms: 2,
        bathrooms: 2,
        heroImageUrl: '/vn-portfolio/vn-quin-pavilion-ba-vi/hero.jpg',
        mobileImageUrl: '/vn-portfolio/vn-quin-pavilion-ba-vi/hero.jpg',
        hidePage: false,
        galleryUrls: ['/vn-portfolio/vn-quin-pavilion-ba-vi/hero.jpg'],
        categoriesJson: [],
        metadataJson: {
          architect: 'Idee architects',
          completedYear: 2023,
          areaM2: 300,
          sourceUrl: 'https://www.archdaily.com/1016762/quin-pavilion-idee-architects',
        },
        latitude: 21.0842,
        longitude: 105.3745,
        standardPlan: { slug: 'dogtrot', name: 'Dogtrot' },
        housingSolution: { slug: 'micro-hospitality', name: 'Micro-Hospitality' },
      },
    ]);

    const mockPrisma = {
      isConnected: true,
      portfolioProject: { findMany: findManyMock },
    } as unknown as PrismaService;

    const service = new CatalogService(mockPrisma);
    const items = (await service.getPortfolio({
      country: 'VN',
      regionCode: 'VN-BAVI',
    })) as Array<Record<string, any>>;

    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          country: 'VN',
          regionCode: 'VN-BAVI',
        }),
        orderBy: [{ sortOrder: 'asc' }, { orderRank: 'asc' }, { createdAt: 'desc' }],
      })
    );
    expect(items).toHaveLength(1);
    expect(items[0]).toEqual(
      expect.objectContaining({
        slug: 'vn-quin-pavilion-ba-vi',
        country: 'VN',
        regionCode: 'VN-BAVI',
        isFeatured: true,
        sortOrder: 1,
        completedYear: 2023,
        areaM2: 300,
        architect: 'Idee architects',
        sourceUrl: 'https://www.archdaily.com/1016762/quin-pavilion-idee-architects',
      })
    );
  });
});
