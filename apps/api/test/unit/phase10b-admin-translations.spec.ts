import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { AdminTranslationsService } from '../../src/modules/admin/admin-translations.service';
import { GeminiTranslationProvider } from '../../src/modules/translation/providers/gemini-translation.provider';
import { NoopTranslationProvider } from '../../src/modules/translation/providers/noop-translation.provider';
import { TranslationService } from '../../src/modules/translation/translation.service';

describe('Phase 10B Unit — AdminTranslationsService & 2-Way Admin Translation Guards', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    jest.restoreAllMocks();
  });

  it('rejects overwriting verified translation (409) unless force=true', async () => {
    process.env.TRANSLATION_PROVIDER = 'gemini';
    process.env.GEMINI_API_KEY = 'unit-test-dummy-key';

    const prismaMock = {
      isConnected: true,
      portfolioProject: {
        findUnique: jest.fn().mockResolvedValue({
          slug: 'break-house',
          title: 'Break House',
          location: 'New York',
          country: 'US',
          pageModulesJson: [
            {
              _type: 'textBlock',
              blockText: [{ _type: 'block', children: [{ _type: 'span', text: 'Wooded cabin.' }] }],
            },
          ],
        }),
      },
      contentTranslation: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'tr-1',
          entitySlug: 'break-house',
          locale: 'vi',
          isVerified: true,
        }),
        upsert: jest.fn(),
      },
    } as any;

    const translationService = new TranslationService(
      prismaMock,
      new NoopTranslationProvider(),
      new GeminiTranslationProvider()
    );

    await expect(
      translationService.translatePortfolioForAdmin({
        slug: 'break-house',
        targetLocale: 'vi',
        force: false,
      })
    ).rejects.toThrow(ConflictException);
  });

  it('returns lean list metadata without raw payloadJson and pairs source/target 1-to-1 in getTranslationById', async () => {
    const prismaMock = {
      isConnected: true,
      contentTranslation: {
        count: jest.fn().mockResolvedValue(1),
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'tr-uuid-1',
            entityType: 'portfolio',
            entitySlug: 'break-house',
            locale: 'vi',
            sourceLocale: 'en',
            sourceHash: 'abc123',
            provider: 'gemini',
            modelName: 'gemini-flash-lite-latest',
            isVerified: false,
            payloadJson: { strings: { 'Wooded bluff cabin.': 'Nhà gỗ trên gò cây xanh.' } },
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ]),
        findUnique: jest.fn().mockResolvedValue({
          id: 'tr-uuid-1',
          entityType: 'portfolio',
          entitySlug: 'break-house',
          locale: 'vi',
          sourceLocale: 'en',
          sourceHash: 'abc123',
          provider: 'gemini',
          modelName: 'gemini-flash-lite-latest',
          isVerified: false,
          payloadJson: { strings: { 'Wooded bluff cabin.': 'Nhà gỗ trên gò cây xanh.' } },
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      },
      portfolioProject: {
        count: jest.fn().mockResolvedValue(93),
        findMany: jest.fn().mockResolvedValue([
          { slug: 'break-house', title: 'Break House', country: 'US', location: 'New York' },
        ]),
        findUnique: jest.fn().mockResolvedValue({
          slug: 'break-house',
          title: 'Break House',
          location: 'New York',
          country: 'US',
          pageModulesJson: [
            {
              _type: 'textBlock',
              blockText: [{ _type: 'block', children: [{ _type: 'span', text: 'Wooded bluff cabin.' }] }],
            },
          ],
        }),
      },
    } as any;

    const translationService = new TranslationService(
      prismaMock,
      new NoopTranslationProvider(),
      new GeminiTranslationProvider()
    );
    const adminTranslations = new AdminTranslationsService(prismaMock, translationService);

    const list = await adminTranslations.listTranslations({ page: 1, limit: 10 });
    expect(list.items).toHaveLength(1);
    expect((list.items[0] as any).payloadJson).toBeUndefined();
    expect(list.items[0].stringCount).toBe(1);

    const detail = await adminTranslations.getTranslationById('tr-uuid-1');
    expect(detail.entries).toEqual([
      {
        key: 'Wooded bluff cabin.',
        sourceText: 'Wooded bluff cabin.',
        translatedText: 'Nhà gỗ trên gò cây xanh.',
      },
    ]);
  });

  it('preserves media assets and links on PATCH updateTranslation and rejects non-string values (400)', async () => {
    const existingRow = {
      id: 'tr-vn-1',
      entityType: 'portfolio',
      entitySlug: 'vn-quin-pavilion-ba-vi',
      locale: 'vi',
      sourceLocale: 'vi',
      sourceHash: 'hash-vn',
      provider: 'manual',
      modelName: null,
      isVerified: false,
      payloadJson: {
        title: 'Quin Pavilion',
        readableLocation: 'Ba Vì, Hà Nội',
        pageModules: [
          {
            _type: 'textBlock',
            blockText: [
              {
                _type: 'block',
                markDefs: [{ _key: 'ref1', _type: 'link', href: 'https://archdaily.com' }],
                children: [
                  { _type: 'span', marks: [], text: 'Xem trên ' },
                  { _type: 'span', marks: ['ref1'], text: 'ArchDaily' },
                ],
              },
            ],
          },
          {
            _type: 'fullWidthMedia',
            media: { image: { asset: { url: '/vn-portfolio/vn-quin-pavilion-ba-vi/interior.jpg' } } },
          },
        ],
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    let savedData: any = null;
    const txMock = {
      contentTranslation: {
        findUnique: jest.fn().mockResolvedValue(existingRow),
        update: jest.fn().mockImplementation(async ({ data }) => {
          savedData = data;
          return { ...existingRow, ...data };
        }),
      },
    };

    const prismaMock = {
      isConnected: true,
      $transaction: jest.fn().mockImplementation(async (cb: any) => cb(txMock)),
      contentTranslation: {
        findUnique: jest.fn().mockImplementation(async () => ({ ...existingRow, ...savedData })),
      },
      portfolioProject: {
        findUnique: jest.fn().mockResolvedValue({
          slug: 'vn-quin-pavilion-ba-vi',
          title: 'Quin Pavilion',
          location: 'Ba Vì, Hà Nội',
          country: 'VN',
          pageModulesJson: [],
        }),
      },
    } as any;

    const translationService = new TranslationService(
      prismaMock,
      new NoopTranslationProvider(),
      new GeminiTranslationProvider()
    );
    const adminTranslations = new AdminTranslationsService(prismaMock, translationService);

    await expect(
      adminTranslations.updateTranslation('tr-vn-1', {
        strings: { badKey: 123 as any },
      })
    ).rejects.toThrow(BadRequestException);

    await adminTranslations.updateTranslation('tr-vn-1', {
      strings: {
        'Xem trên ArchDaily': 'Đọc bài gốc tại ArchDaily',
      },
    });

    expect(savedData.isVerified).toBe(true);
    // Media URL intact
    expect(savedData.payloadJson.pageModules[1].media.image.asset.url).toBe(
      '/vn-portfolio/vn-quin-pavilion-ba-vi/interior.jpg'
    );
    // Inline link mark preserved on ArchDaily
    const spans = savedData.payloadJson.pageModules[0].blockText[0].children;
    expect(spans.some((s: any) => s.text === 'ArchDaily' && s.marks.includes('ref1'))).toBe(true);
  });

  it('throws 404 when deleting a non-existent translation inside transaction', async () => {
    const prismaMock = {
      $transaction: jest.fn().mockImplementation(async (cb: any) =>
        cb({
          contentTranslation: {
            findUnique: jest.fn().mockResolvedValue(null),
            delete: jest.fn(),
          },
        })
      ),
    } as any;

    const translationService = new TranslationService(
      prismaMock,
      new NoopTranslationProvider(),
      new GeminiTranslationProvider()
    );
    const adminTranslations = new AdminTranslationsService(prismaMock, translationService);

    await expect(
      adminTranslations.deleteTranslation('00000000-0000-0000-0000-000000000000')
    ).rejects.toThrow(NotFoundException);
  });

  it('redacts GEMINI_API_KEY from provider error messages', async () => {
    process.env.GEMINI_API_KEY = 'super-secret-unit-key-999';
    jest
      .spyOn(global, 'fetch')
      .mockRejectedValue(
        new Error('Network failure calling https://example.com?key=super-secret-unit-key-999')
      );

    const provider = new GeminiTranslationProvider();
    await expect(
      provider.translateBatch({
        strings: ['Test string'],
        sourceLocale: 'en',
        targetLocale: 'vi',
        entityType: 'portfolio',
      })
    ).rejects.not.toThrow(/super-secret-unit-key-999/);
  });
});
