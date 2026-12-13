import {
  applyStringTranslationsToModules,
  computeContentSourceHash,
  extractTranslatableStrings,
} from '../../src/modules/translation/portable-text-translator.util';
import { GeminiTranslationProvider } from '../../src/modules/translation/providers/gemini-translation.provider';
import { NoopTranslationProvider } from '../../src/modules/translation/providers/noop-translation.provider';
import { TranslationService } from '../../src/modules/translation/translation.service';

describe('Phase 10A Unit — TranslationModule, Stable Hash & Offline Fallback', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    jest.restoreAllMocks();
  });

  it('produces identical SHA-256 sourceHash regardless of PostgreSQL jsonb object key ordering', () => {
    const modulesA = [
      {
        _type: 'textBlock',
        isHeadline: false,
        blockText: [
          {
            _type: 'block',
            style: 'h5',
            markDefs: [],
            children: [{ _type: 'span', marks: [], text: 'Modern cabin on a wooded bluff.' }],
          },
          {
            _type: 'dataTable',
            rows: [
              { _type: 'row', label: 'Bedrooms', text: '3' },
              { _type: 'row', label: 'Environment', text: 'Forest' },
            ],
          },
        ],
      },
    ];

    // Identical content with shuffled object property order (simulating PostgreSQL jsonb normalization)
    const modulesB = [
      {
        blockText: [
          {
            children: [{ text: 'Modern cabin on a wooded bluff.', marks: [], _type: 'span' }],
            markDefs: [],
            style: 'h5',
            _type: 'block',
          },
          {
            rows: [
              { text: '3', label: 'Bedrooms', _type: 'row' },
              { text: 'Forest', label: 'Environment', _type: 'row' },
            ],
            _type: 'dataTable',
          },
        ],
        isHeadline: false,
        _type: 'textBlock',
      },
    ];

    const hashA = computeContentSourceHash({
      title: 'Break House',
      readableLocation: 'New York',
      pageModules: modulesA,
    });
    const hashB = computeContentSourceHash({
      title: 'Break House',
      readableLocation: 'New York',
      pageModules: modulesB,
    });
    const hashModified = computeContentSourceHash({
      title: 'Break House',
      readableLocation: 'New York',
      pageModules: [
        {
          _type: 'textBlock',
          blockText: [
            {
              _type: 'block',
              children: [{ _type: 'span', text: 'Updated cabin on a wooded bluff.' }],
            },
          ],
        },
      ],
    });

    expect(hashA).toBe(hashB);
    expect(hashA).not.toBe(hashModified);
  });

  it('extracts unique translatable strings, skips pure numbers, and preserves inline links when applying overlay', () => {
    const modules = [
      {
        _type: 'textBlock',
        blockText: [
          {
            _type: 'block',
            style: 'normal',
            markDefs: [{ _key: 'lnk1', _type: 'link', href: '/standards/medium-bar' }],
            children: [
              { _type: 'span', marks: [], text: 'Built from our ' },
              { _type: 'span', marks: ['lnk1'], text: 'Medium Bar' },
              { _type: 'span', marks: [], text: ' standard.' },
            ],
          },
          {
            _type: 'dataTable',
            rows: [
              { _type: 'row', label: 'Bedrooms', text: '3' },
              { _type: 'row', label: 'Size', text: '1,800 Sqft' },
            ],
          },
        ],
      },
    ];

    const extracted = extractTranslatableStrings(modules);
    expect(extracted).toEqual(['Built from our Medium Bar standard.', 'Bedrooms', 'Size']);

    const translated = applyStringTranslationsToModules(modules, {
      'Built from our Medium Bar standard.': 'Phát triển từ mẫu tiêu chuẩn Medium Bar của TIE.',
      Bedrooms: 'Số phòng ngủ',
      Size: 'Diện tích sàn',
    });

    const firstBlock = translated[0].blockText?.[0];
    expect(firstBlock?.children?.some((s) => s.text === 'Medium Bar' && s.marks?.includes('lnk1'))).toBe(
      true
    );
    expect(translated[0].blockText?.[1].rows?.[0]).toMatchObject({
      label: 'Số phòng ngủ',
      text: '3',
    });
    // Ensure input was not mutated
    expect(modules[0].blockText[1].rows[0].label).toBe('Bedrooms');
  });

  it('still reads and returns cached PostgreSQL translations when TRANSLATION_PROVIDER=none', async () => {
    process.env.TRANSLATION_PROVIDER = 'none';
    const sampleModules = [
      {
        _type: 'textBlock',
        blockText: [
          {
            _type: 'block',
            children: [{ _type: 'span', text: 'Mountain cabin overlooking a creek.' }],
          },
        ],
      },
    ];
    const expectedHash = computeContentSourceHash({
      title: 'Dalewood Road',
      readableLocation: 'Southern Vermont',
      pageModules: sampleModules,
    });

    const prismaMock = {
      isConnected: true,
      contentTranslation: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'ct-1',
          entityType: 'portfolio',
          entitySlug: 'dalewood-road',
          locale: 'vi',
          sourceLocale: 'en',
          sourceHash: expectedHash,
          provider: 'gemini',
          modelName: 'gemini-flash-lite-latest',
          isVerified: false,
          payloadJson: {
            strings: {
              'Mountain cabin overlooking a creek.': 'Nhà gỗ trên sườn núi nhìn ra dòng suối.',
            },
          },
        }),
        upsert: jest.fn(),
      },
    } as any;

    const noopProvider = new NoopTranslationProvider();
    const geminiProvider = new GeminiTranslationProvider();
    const geminiSpy = jest.spyOn(geminiProvider, 'translateBatch');

    const service = new TranslationService(prismaMock, noopProvider, geminiProvider);
    const result = await service.resolvePortfolioLocalization({
      slug: 'dalewood-road',
      title: 'Dalewood Road',
      readableLocation: 'Southern Vermont',
      country: 'US',
      pageModules: sampleModules,
      targetLocale: 'vi',
    });

    expect(result.translationMeta.cached).toBe(true);
    expect(result.translationMeta.fallback).toBe(false);
    expect((result.pageModules[0] as any).blockText[0].children[0].text).toBe(
      'Nhà gỗ trên sườn núi nhìn ra dòng suối.'
    );
    expect(geminiSpy).not.toHaveBeenCalled();
  });

  it('deduplicates concurrent cache misses with single-flight lock and persists once', async () => {
    process.env.TRANSLATION_PROVIDER = 'gemini';
    process.env.GEMINI_API_KEY = 'unit-test-dummy-key';

    const sampleModules = [
      {
        _type: 'textBlock',
        blockText: [
          {
            _type: 'block',
            children: [{ _type: 'span', text: 'Bright woodland home.' }],
          },
        ],
      },
    ];

    const prismaMock = {
      isConnected: true,
      contentTranslation: {
        findUnique: jest.fn().mockResolvedValue(null),
        upsert: jest.fn().mockResolvedValue({}),
      },
    } as any;

    const noopProvider = new NoopTranslationProvider();
    const geminiProvider = new GeminiTranslationProvider();
    const translateSpy = jest.spyOn(geminiProvider, 'translateBatch').mockImplementation(
      async () =>
        new Promise((resolve) =>
          setTimeout(
            () =>
              resolve({
                translations: ['Ngôi nhà ngập tràn ánh sáng giữa rừng cây.'],
                provider: 'gemini',
                modelName: 'gemini-flash-lite-latest',
              }),
            25
          )
        )
    );

    const service = new TranslationService(prismaMock, noopProvider, geminiProvider);
    const payload = {
      slug: 'woodland-test',
      title: 'Woodland Test',
      readableLocation: 'New York',
      country: 'US',
      pageModules: sampleModules,
      targetLocale: 'vi' as const,
    };

    const [r1, r2, r3] = await Promise.all([
      service.resolvePortfolioLocalization(payload),
      service.resolvePortfolioLocalization(payload),
      service.resolvePortfolioLocalization(payload),
    ]);

    expect(translateSpy).toHaveBeenCalledTimes(1);
    expect(prismaMock.contentTranslation.upsert).toHaveBeenCalledTimes(1);
    expect((r1.pageModules[0] as any).blockText[0].children[0].text).toBe(
      'Ngôi nhà ngập tràn ánh sáng giữa rừng cây.'
    );
    expect((r2.pageModules[0] as any).blockText[0].children[0].text).toBe(
      'Ngôi nhà ngập tràn ánh sáng giữa rừng cây.'
    );
    expect((r3.pageModules[0] as any).blockText[0].children[0].text).toBe(
      'Ngôi nhà ngập tràn ánh sáng giữa rừng cây.'
    );
  });

  it('falls back gracefully without caching errors when provider fails (429 / timeout)', async () => {
    process.env.TRANSLATION_PROVIDER = 'gemini';
    process.env.GEMINI_API_KEY = 'unit-test-dummy-key';

    const sampleModules = [
      {
        _type: 'textBlock',
        blockText: [
          {
            _type: 'block',
            children: [{ _type: 'span', text: 'Original English paragraph.' }],
          },
        ],
      },
    ];

    const prismaMock = {
      isConnected: true,
      contentTranslation: {
        findUnique: jest.fn().mockResolvedValue(null),
        upsert: jest.fn(),
      },
    } as any;

    const noopProvider = new NoopTranslationProvider();
    const geminiProvider = new GeminiTranslationProvider();
    jest.spyOn(geminiProvider, 'translateBatch').mockRejectedValue(new Error('HTTP 429'));

    const service = new TranslationService(prismaMock, noopProvider, geminiProvider);
    const result = await service.resolvePortfolioLocalization({
      slug: 'rate-limited-test',
      title: 'Rate Limited Test',
      readableLocation: 'New York',
      country: 'US',
      pageModules: sampleModules,
      targetLocale: 'vi',
    });

    expect(result.translationMeta.fallback).toBe(true);
    expect((result.pageModules[0] as any).blockText[0].children[0].text).toBe(
      'Original English paragraph.'
    );
    expect(prismaMock.contentTranslation.upsert).not.toHaveBeenCalled();
  });

  it('automatically switches to fallback Gemini model when primary model fails', async () => {
    process.env.GEMINI_API_KEY = 'unit-test-dummy-key';
    process.env.GEMINI_TRANSLATION_MODEL = 'gemini-flash-lite-latest';
    process.env.GEMINI_TRANSLATION_FALLBACK_MODEL = 'gemini-3.1-flash-lite';

    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
      } as any)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: JSON.stringify(['Cabin ADU hiện đại giữa rừng thông.']) }],
              },
            },
          ],
        }),
      } as any);

    const provider = new GeminiTranslationProvider();
    const out = await provider.translateBatch({
      strings: ['Modern ADU cabin in a pine forest.'],
      sourceLocale: 'en',
      targetLocale: 'vi',
      entityType: 'portfolio',
      entityTitle: 'Pine Cabin',
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(out.modelName).toBe('gemini-3.1-flash-lite');
    expect(out.translations).toEqual(['Cabin ADU hiện đại giữa rừng thông.']);
  });
});
