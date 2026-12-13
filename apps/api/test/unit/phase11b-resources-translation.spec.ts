import {
  applyStringTranslationsToDevelopmentModules,
  applyStringTranslationsToGuideBlocks,
  applyStringTranslationsToLandReportSections,
  applyStringTranslationsToTabbedNav,
  computeStringsSourceHash,
  extractDevelopmentTranslatableStrings,
  extractGuideTranslatableStrings,
  extractLandReportTranslatableStrings,
  translateStringList,
} from '../../src/modules/translation/portable-text-translator.util';
import { NoopTranslationProvider } from '../../src/modules/translation/providers/noop-translation.provider';
import { TranslationService } from '../../src/modules/translation/translation.service';
import type { TranslationProvider } from '../../src/modules/translation/translation.types';

describe('Phase 11B Unit — Resources Translation Utils & Safe Chunking', () => {
  it('extracts and applies Guide PortableText translations while preserving image URLs and marks', () => {
    const blocks = [
      {
        _type: 'block',
        _key: 'b1',
        style: 'h4',
        children: [{ _type: 'span', _key: 's1', marks: ['strong'], text: 'Site Feasibility' }],
      },
      {
        _type: 'image',
        _key: 'img1',
        asset: { url: 'https://cdn.example.com/site.jpg' },
        caption: 'Forested ridge parcel',
      },
    ];

    const strings = extractGuideTranslatableStrings({
      title: 'Rural Land Basics',
      excerpt: 'How to evaluate rural terrain.',
      contentBlocks: blocks,
    });
    expect(strings).toEqual([
      'Rural Land Basics',
      'How to evaluate rural terrain.',
      'Site Feasibility',
      'Forested ridge parcel',
    ]);

    const translated = applyStringTranslationsToGuideBlocks(blocks, {
      'Site Feasibility': 'Đánh giá Khả thi Khu đất',
      'Forested ridge parcel': 'Thửa đất sườn đồi phủ rừng',
    });

    expect((translated[0] as any).children[0].text).toBe('Đánh giá Khả thi Khu đất');
    expect((translated[0] as any).children[0].marks).toEqual(['strong']);
    expect((translated[1] as any).asset.url).toBe('https://cdn.example.com/site.jpg');
    expect((translated[1] as any).caption).toBe('Thửa đất sườn đồi phủ rừng');
  });

  it('skips raw custom HTML claudeDesignBlock in Developments while translating standard modules and tabbedNav', () => {
    const rawHtml = '<style>.hero{color:#0C310A}</style><div class="hero">Custom HTML</div>';
    const modules = [
      {
        _type: 'claudeDesignBlock',
        styles: '.hero{color:red}',
        body: rawHtml,
      },
      {
        _type: 'textBlock',
        blockText: [
          {
            _type: 'block',
            children: [{ _type: 'span', text: 'Site Overview' }],
          },
        ],
      },
    ];
    const tabbedNav = {
      active: true,
      tabs: [{ title: 'Overview', scrollTarget: '#overview' }],
    };

    const strings = extractDevelopmentTranslatableStrings({
      title: 'Barbara Drive',
      readableLocation: 'Callicoon, NY',
      summary: 'Forested hillside lot.',
      tabbedNav,
      pageModules: modules,
    });

    expect(strings).toContain('Barbara Drive');
    expect(strings).toContain('Overview');
    expect(strings).toContain('Site Overview');
    expect(strings.join(' ')).not.toContain('Custom HTML');

    const map = {
      Overview: 'Tổng quan',
      'Site Overview': 'Tổng quan Khu đất',
    };
    const nextModules = applyStringTranslationsToDevelopmentModules(modules, map);
    const nextNav = applyStringTranslationsToTabbedNav(tabbedNav, map) as typeof tabbedNav;

    expect((nextModules[0] as any).body).toBe(rawHtml);
    expect((nextModules[0] as any).styles).toBe('.hero{color:red}');
    expect((nextModules[1] as any).blockText[0].children[0].text).toBe('Tổng quan Khu đất');
    expect(nextNav.tabs[0].title).toBe('Tổng quan');
  });

  it('extracts and translates LandReport takeaways and structured sections', () => {
    const input = {
      title: 'Evaluating Ridge Lots',
      subtitle: 'Utility setbacks lower site-prep budgets.',
      categoryLabel: 'SITE FEASIBILITY',
      keyTakeaways: ['Utility proximity reduces trenching costs.'],
      sections: [
        {
          heading: '1. Overview',
          paragraphs: ['Ridge bench evaluation notes.'],
        },
      ],
    };

    const strings = extractLandReportTranslatableStrings(input);
    expect(strings).toHaveLength(6);
    expect(computeStringsSourceHash(strings)).toHaveLength(64);

    const map: Record<string, string> = {
      'Utility proximity reduces trenching costs.': 'Gần lưới điện giúp giảm chi phí đào rãnh hạ tầng.',
      '1. Overview': '1. Tổng quan',
      'Ridge bench evaluation notes.': 'Ghi chú đánh giá mặt bằng sườn đồi.',
    };
    expect(translateStringList(input.keyTakeaways, map)).toEqual([
      'Gần lưới điện giúp giảm chi phí đào rãnh hạ tầng.',
    ]);
    const translatedSections = applyStringTranslationsToLandReportSections(input.sections, map);
    expect(translatedSections[0].heading).toBe('1. Tổng quan');
    expect(translatedSections[0].paragraphs?.[0]).toBe('Ghi chú đánh giá mặt bằng sườn đồi.');
  });

  it('chunks long string arrays safely and NEVER persists partial DB rows when a chunk fails', async () => {
    const mockPrisma: any = {
      isConnected: true,
      contentTranslation: {
        findUnique: jest.fn().mockResolvedValue(null),
        upsert: jest.fn().mockResolvedValue({}),
      },
    };

    // Mock Gemini provider that succeeds on chunk 1 (35 items) and mismatches length on chunk 2 (10 items)
    let callCount = 0;
    const flakyProvider: TranslationProvider = {
      name: 'gemini',
      isConfigured: () => true,
      translateBatch: jest.fn(async (input) => {
        callCount += 1;
        if (callCount === 1) {
          return {
            translations: input.strings.map((s) => `VI:${s}`),
            provider: 'gemini' as const,
            modelName: 'gemini-flash-lite-latest',
          };
        }
        // Corrupt length mismatch on 2nd chunk
        return {
          translations: ['ONLY_ONE_ITEM'],
          provider: 'gemini' as const,
          modelName: 'gemini-flash-lite-latest',
        };
      }),
    };

    const prevProvider = process.env.TRANSLATION_PROVIDER;
    process.env.TRANSLATION_PROVIDER = 'gemini';
    try {
      const service = new TranslationService(
        mockPrisma,
        new NoopTranslationProvider(),
        flakyProvider as any
      );

      const blocks = Array.from({ length: 43 }, (_, idx) => ({
        _type: 'block',
        _key: `b-${idx}`,
        children: [{ _type: 'span', text: `Long guide paragraph number ${idx + 1}` }],
      }));

      const res = await service.resolveGuideLocalization({
        slug: 'long-article-chunk-fail',
        title: 'Long Guide Title',
        excerpt: 'Long guide excerpt',
        contentBlocks: blocks,
        targetLocale: 'vi',
      });

      // 45 strings total -> chunk 1 (35) + chunk 2 (10) -> chunk 2 fails -> graceful fallback, 0 DB writes
      expect(callCount).toBe(2);
      expect(res.translationMeta.fallback).toBe(true);
      expect(res.title).toBe('Long Guide Title');
      expect(mockPrisma.contentTranslation.upsert).not.toHaveBeenCalled();
    } finally {
      if (prevProvider === undefined) {
        delete process.env.TRANSLATION_PROVIDER;
      } else {
        process.env.TRANSLATION_PROVIDER = prevProvider;
      }
    }
  });

  it('persists full chunked translation when all chunks pass length validation', async () => {
    const mockPrisma: any = {
      isConnected: true,
      contentTranslation: {
        findUnique: jest.fn().mockResolvedValue(null),
        upsert: jest.fn().mockResolvedValue({}),
      },
    };

    let callCount = 0;
    const healthyProvider: TranslationProvider = {
      name: 'gemini',
      isConfigured: () => true,
      translateBatch: jest.fn(async (input) => {
        callCount += 1;
        return {
          translations: input.strings.map((s) => `VI:${s}`),
          provider: 'gemini' as const,
          modelName: 'gemini-flash-lite-latest',
        };
      }),
    };

    const prevProvider = process.env.TRANSLATION_PROVIDER;
    process.env.TRANSLATION_PROVIDER = 'gemini';
    try {
      const service = new TranslationService(
        mockPrisma,
        new NoopTranslationProvider(),
        healthyProvider as any
      );

      const res = await service.resolveLandReportLocalization({
        canonicalSlug: 'lr-canonical-test',
        title: 'Ridge Assessment',
        subtitle: 'Utility access study',
        categoryLabel: 'SITE FEASIBILITY',
        keyTakeaways: ['Takeaway alpha'],
        sections: [
          {
            heading: 'Section One',
            paragraphs: Array.from({ length: 36 }, (_, i) => `Paragraph line ${i + 1}`),
          },
        ],
        targetLocale: 'vi',
      });

      expect(callCount).toBe(2);
      expect(res.translationMeta.fallback).toBe(false);
      expect(res.title).toBe('VI:Ridge Assessment');
      expect(res.keyTakeaways).toEqual(['VI:Takeaway alpha']);
      expect(mockPrisma.contentTranslation.upsert).toHaveBeenCalledTimes(1);
      expect(mockPrisma.contentTranslation.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            entityType_entitySlug_locale: {
              entityType: 'land_report',
              entitySlug: 'lr-canonical-test',
              locale: 'vi',
            },
          },
        })
      );
    } finally {
      if (prevProvider === undefined) {
        delete process.env.TRANSLATION_PROVIDER;
      } else {
        process.env.TRANSLATION_PROVIDER = prevProvider;
      }
    }
  });
});
