import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  applyStringTranslationsToDevelopmentModules,
  applyStringTranslationsToGuideBlocks,
  applyStringTranslationsToLandReportSections,
  applyStringTranslationsToModules,
  applyStringTranslationsToTabbedNav,
  computeContentSourceHash,
  computeStringsSourceHash,
  extractDevelopmentTranslatableStrings,
  extractGuideTranslatableStrings,
  extractLandReportTranslatableStrings,
  extractTranslatableStrings,
  translateStringList,
} from './portable-text-translator.util';
import { GeminiTranslationProvider } from './providers/gemini-translation.provider';
import { NoopTranslationProvider } from './providers/noop-translation.provider';
import type {
  ContentTranslationPayload,
  SupportedLocale,
  TranslatableEntityType,
  TranslationMeta,
  TranslationProvider,
} from './translation.types';

const MAX_STRINGS_PER_CHUNK = 35;
const MAX_CHARS_PER_CHUNK = 7500;

export interface CachedSummaryOverride {
  title?: string;
  excerpt?: string;
  subtitle?: string;
  readableLocation?: string;
  summary?: string;
  categoryLabel?: string;
  strings?: Record<string, string>;
}

export interface ResolveGuideLocalizationInput {
  slug: string;
  title: string;
  excerpt?: string | null;
  contentBlocks: unknown[];
  targetLocale: SupportedLocale;
}

export interface ResolveGuideLocalizationResult {
  title: string;
  excerpt: string | null;
  contentBlocks: unknown[];
  translationMeta: TranslationMeta;
}

export interface ResolveDevelopmentLocalizationInput {
  slug: string;
  title: string;
  readableLocation?: string | null;
  summary?: string | null;
  tabbedNav?: unknown;
  pageModules: unknown[];
  targetLocale: SupportedLocale;
}

export interface ResolveDevelopmentLocalizationResult {
  title: string;
  readableLocation: string;
  summary: string | null;
  tabbedNav: unknown;
  pageModules: unknown[];
  translationMeta: TranslationMeta;
}

export interface ResolveLandReportLocalizationInput {
  canonicalSlug: string;
  title: string;
  subtitle: string;
  categoryLabel: string;
  keyTakeaways: unknown[];
  sections: unknown[];
  targetLocale: SupportedLocale;
}

export interface ResolveLandReportLocalizationResult {
  title: string;
  subtitle: string;
  categoryLabel: string;
  keyTakeaways: string[];
  sections: unknown[];
  translationMeta: TranslationMeta;
}

export interface ResolvePortfolioLocalizationInput {
  slug: string;
  title: string;
  readableLocation: string;
  country?: string | null;
  pageModules: unknown[];
  targetLocale: SupportedLocale;
}

export interface ResolvePortfolioLocalizationResult {
  title: string;
  readableLocation: string;
  pageModules: unknown[];
  translationMeta: TranslationMeta;
}

@Injectable()
export class TranslationService {
  private readonly logger = new Logger(TranslationService.name);
  private readonly inFlight = new Map<string, Promise<ResolvePortfolioLocalizationResult>>();
  private readonly genericInFlight = new Map<
    string,
    Promise<{ stringMap: Record<string, string>; translationMeta: TranslationMeta }>
  >();

  constructor(
    private readonly prisma: PrismaService,
    private readonly noopProvider: NoopTranslationProvider,
    private readonly geminiProvider: GeminiTranslationProvider
  ) {}

  getActiveProvider(): TranslationProvider {
    const configured = (process.env.TRANSLATION_PROVIDER || 'none').trim().toLowerCase();
    if (configured === 'gemini' && this.geminiProvider.isConfigured()) {
      return this.geminiProvider;
    }
    return this.noopProvider;
  }

  getProviderStatus(): {
    activeProvider: 'none' | 'gemini';
    configured: boolean;
    primaryModel: string | null;
    fallbackModel: string | null;
  } {
    const provider = this.getActiveProvider();
    const isGemini = provider.name === 'gemini' && provider.isConfigured();
    return {
      activeProvider: provider.name,
      configured: provider.isConfigured(),
      primaryModel: isGemini
        ? (process.env.GEMINI_TRANSLATION_MODEL || 'gemini-flash-lite-latest').trim()
        : null,
      fallbackModel: isGemini
        ? (process.env.GEMINI_TRANSLATION_FALLBACK_MODEL || 'gemini-3.1-flash-lite').trim()
        : null,
    };
  }

  /**
   * Explicit Admin-triggered 2-way translation (VI <-> EN) for a portfolio project.
   * Refuses to overwrite isVerified=true records unless force=true (409 Conflict).
   */
  async translatePortfolioForAdmin(params: {
    slug: string;
    targetLocale: SupportedLocale;
    force?: boolean;
  }) {
    const cleanSlug = params.slug.trim();
    const project = await this.prisma.portfolioProject.findUnique({
      where: { slug: cleanSlug },
    });
    if (!project) {
      throw new NotFoundException(`Portfolio project "${cleanSlug}" was not found.`);
    }

    const provider = this.getActiveProvider();
    if (provider.name === 'none' || !provider.isConfigured()) {
      throw new BadRequestException(
        'Translation provider is disabled (TRANSLATION_PROVIDER=none) or API key is not configured.'
      );
    }

    const sourceLocale = this.detectSourceLocale(project.slug, project.country);
    if (params.targetLocale === sourceLocale) {
      throw new BadRequestException(
        `Project "${project.slug}" already uses "${sourceLocale}" as its native source language.`
      );
    }

    const existing = await this.prisma.contentTranslation.findUnique({
      where: {
        entityType_entitySlug_locale: {
          entityType: 'portfolio',
          entitySlug: project.slug,
          locale: params.targetLocale,
        },
      },
    });

    if (existing && existing.isVerified && !params.force) {
      throw new ConflictException(
        `Translation for "${project.slug}" (${params.targetLocale}) is already verified. Enable force=true to overwrite.`
      );
    }

    // Prefer curated source-locale translation payload if available (e.g. 13 VN projects rich 8-module source)
    let sourceTitle = project.title;
    let sourceLocation = project.location;
    let sourceModules: unknown[] = Array.isArray(project.pageModulesJson)
      ? (project.pageModulesJson as unknown[])
      : [];

    const sourceRow = await this.prisma.contentTranslation.findUnique({
      where: {
        entityType_entitySlug_locale: {
          entityType: 'portfolio',
          entitySlug: project.slug,
          locale: sourceLocale,
        },
      },
    });
    if (sourceRow) {
      const sourcePayload = (sourceRow.payloadJson || {}) as ContentTranslationPayload;
      if (typeof sourcePayload.title === 'string' && sourcePayload.title.trim()) {
        sourceTitle = sourcePayload.title.trim();
      }
      if (
        typeof sourcePayload.readableLocation === 'string' &&
        sourcePayload.readableLocation.trim()
      ) {
        sourceLocation = sourcePayload.readableLocation.trim();
      }
      if (Array.isArray(sourcePayload.pageModules) && sourcePayload.pageModules.length > 0) {
        sourceModules = sourcePayload.pageModules;
      }
    }

    const extractedStrings = extractTranslatableStrings(sourceModules);
    if (extractedStrings.length === 0) {
      throw new BadRequestException(
        `Portfolio project "${project.slug}" has no translatable text blocks.`
      );
    }

    const sourceHash = computeContentSourceHash({
      title: sourceTitle,
      readableLocation: sourceLocation,
      pageModules: sourceModules,
    });

    const batchResult = await provider.translateBatch({
      strings: extractedStrings,
      sourceLocale,
      targetLocale: params.targetLocale,
      entityType: 'portfolio',
      entityTitle: sourceTitle,
    });

    const stringMap: Record<string, string> = {};
    for (let i = 0; i < extractedStrings.length; i++) {
      stringMap[extractedStrings[i]] = batchResult.translations[i];
    }

    const payloadToStore: ContentTranslationPayload =
      sourceRow && Array.isArray((sourceRow.payloadJson as ContentTranslationPayload)?.pageModules)
        ? {
            title: sourceTitle,
            readableLocation: sourceLocation,
            pageModules: applyStringTranslationsToModules(sourceModules, stringMap),
          }
        : {
            strings: stringMap,
          };

    const saved = await this.prisma.contentTranslation.upsert({
      where: {
        entityType_entitySlug_locale: {
          entityType: 'portfolio',
          entitySlug: project.slug,
          locale: params.targetLocale,
        },
      },
      update: {
        sourceLocale,
        sourceHash,
        provider: batchResult.provider,
        modelName: batchResult.modelName,
        isVerified: false,
        payloadJson: payloadToStore as unknown as Prisma.InputJsonValue,
      },
      create: {
        entityType: 'portfolio',
        entitySlug: project.slug,
        locale: params.targetLocale,
        sourceLocale,
        sourceHash,
        provider: batchResult.provider,
        modelName: batchResult.modelName,
        isVerified: false,
        payloadJson: payloadToStore as unknown as Prisma.InputJsonValue,
      },
    });

    return {
      record: saved,
      translatedStringCount: extractedStrings.length,
    };
  }

  private detectSourceLocale(slug: string, country?: string | null): SupportedLocale {
    if ((country || '').trim().toUpperCase() === 'VN' || slug.startsWith('vn-')) {
      return 'vi';
    }
    return 'en';
  }

  /**
   * Resolves a localized portfolio detail payload:
   * 1. ALWAYS checks PostgreSQL content_translations cache first (works 100% offline even with TRANSLATION_PROVIDER=none).
   * 2. Uses stable SHA-256 sourceHash computed strictly over ordered extracted strings (immune to jsonb key ordering).
   * 3. On cache miss when targetLocale !== sourceLocale and an external provider is enabled, translates once via
   *    single-flight lock, validates strictly, persists to PostgreSQL, and returns gracefully on any error (never 500).
   */
  async resolvePortfolioLocalization(
    input: ResolvePortfolioLocalizationInput
  ): Promise<ResolvePortfolioLocalizationResult> {
    const startedAt = performance.now();
    const sourceLocale = this.detectSourceLocale(input.slug, input.country);
    const sourceHash = computeContentSourceHash({
      title: input.title,
      readableLocation: input.readableLocation,
      pageModules: input.pageModules,
    });

    // 1. Always check PostgreSQL cache first (even when TRANSLATION_PROVIDER=none)
    if (this.prisma.isConnected) {
      try {
        const cached = await this.prisma.contentTranslation.findUnique({
          where: {
            entityType_entitySlug_locale: {
              entityType: 'portfolio',
              entitySlug: input.slug,
              locale: input.targetLocale,
            },
          },
        });

        if (cached && (cached.isVerified || cached.sourceHash === sourceHash)) {
          const payload = (cached.payloadJson || {}) as ContentTranslationPayload;
          const resolvedModules = Array.isArray(payload.pageModules)
            ? payload.pageModules
            : payload.strings && typeof payload.strings === 'object'
              ? applyStringTranslationsToModules(input.pageModules, payload.strings)
              : input.pageModules;

          const queryMs = Number((performance.now() - startedAt).toFixed(2));
          return {
            title:
              typeof payload.title === 'string' && payload.title.trim()
                ? payload.title
                : input.title,
            readableLocation:
              typeof payload.readableLocation === 'string' && payload.readableLocation.trim()
                ? payload.readableLocation
                : input.readableLocation,
            pageModules: resolvedModules,
            translationMeta: {
              locale: input.targetLocale,
              sourceLocale,
              cached: true,
              provider: cached.provider,
              modelName: cached.modelName,
              isVerified: cached.isVerified,
              fallback: false,
              queryMs,
            },
          };
        }
      } catch (err) {
        this.logger.warn(
          `Failed reading content_translations cache for portfolio/${input.slug}/${input.targetLocale}: ${
            err instanceof Error ? err.message : 'unknown error'
          }`
        );
      }
    }

    // 2. Native source locale without DB override -> return original immediately
    if (input.targetLocale === sourceLocale) {
      return {
        title: input.title,
        readableLocation: input.readableLocation,
        pageModules: input.pageModules,
        translationMeta: {
          locale: input.targetLocale,
          sourceLocale,
          cached: false,
          provider: 'native',
          modelName: null,
          isVerified: true,
          fallback: false,
          queryMs: Number((performance.now() - startedAt).toFixed(2)),
        },
      };
    }

    // 3. Cache miss for cross-locale request -> check provider
    const provider = this.getActiveProvider();
    if (provider.name === 'none' || !provider.isConfigured()) {
      return {
        title: input.title,
        readableLocation: input.readableLocation,
        pageModules: input.pageModules,
        translationMeta: {
          locale: input.targetLocale,
          sourceLocale,
          cached: false,
          provider: 'none',
          modelName: null,
          isVerified: false,
          fallback: true,
          queryMs: Number((performance.now() - startedAt).toFixed(2)),
        },
      };
    }

    const extractedStrings = extractTranslatableStrings(input.pageModules);
    if (extractedStrings.length === 0) {
      return {
        title: input.title,
        readableLocation: input.readableLocation,
        pageModules: input.pageModules,
        translationMeta: {
          locale: input.targetLocale,
          sourceLocale,
          cached: false,
          provider: 'none',
          modelName: null,
          isVerified: false,
          fallback: false,
          queryMs: Number((performance.now() - startedAt).toFixed(2)),
        },
      };
    }

    // 4. Single-flight deduplication for concurrent misses on the same slug + locale
    const flightKey = `portfolio:${input.slug}:${input.targetLocale}:${sourceHash}`;
    const existingFlight = this.inFlight.get(flightKey);
    if (existingFlight) {
      return existingFlight;
    }

    const flightPromise = this.translateAndPersistPortfolio({
      input,
      sourceLocale,
      sourceHash,
      extractedStrings,
      provider,
      startedAt,
    }).finally(() => {
      this.inFlight.delete(flightKey);
    });

    this.inFlight.set(flightKey, flightPromise);
    return flightPromise;
  }

  private async translateAndPersistPortfolio(params: {
    input: ResolvePortfolioLocalizationInput;
    sourceLocale: SupportedLocale;
    sourceHash: string;
    extractedStrings: string[];
    provider: TranslationProvider;
    startedAt: number;
  }): Promise<ResolvePortfolioLocalizationResult> {
    const { input, sourceLocale, sourceHash, extractedStrings, provider, startedAt } = params;

    try {
      const batchResult = await provider.translateBatch({
        strings: extractedStrings,
        sourceLocale,
        targetLocale: input.targetLocale,
        entityType: 'portfolio',
        entityTitle: input.title,
      });

      const stringMap: Record<string, string> = {};
      for (let i = 0; i < extractedStrings.length; i++) {
        stringMap[extractedStrings[i]] = batchResult.translations[i];
      }

      const payloadToStore: ContentTranslationPayload = {
        strings: stringMap,
      };

      if (this.prisma.isConnected) {
        try {
          await this.prisma.contentTranslation.upsert({
            where: {
              entityType_entitySlug_locale: {
                entityType: 'portfolio',
                entitySlug: input.slug,
                locale: input.targetLocale,
              },
            },
            update: {
              sourceLocale,
              sourceHash,
              provider: batchResult.provider,
              modelName: batchResult.modelName,
              isVerified: false,
              payloadJson: payloadToStore as unknown as Prisma.InputJsonValue,
            },
            create: {
              entityType: 'portfolio',
              entitySlug: input.slug,
              locale: input.targetLocale,
              sourceLocale,
              sourceHash,
              provider: batchResult.provider,
              modelName: batchResult.modelName,
              isVerified: false,
              payloadJson: payloadToStore as unknown as Prisma.InputJsonValue,
            },
          });
        } catch (dbErr) {
          this.logger.warn(
            `Translated portfolio/${input.slug}/${input.targetLocale} successfully but failed caching to DB: ${
              dbErr instanceof Error ? dbErr.message : 'unknown error'
            }`
          );
        }
      }

      const translatedModules = applyStringTranslationsToModules(input.pageModules, stringMap);
      return {
        title: input.title,
        readableLocation: input.readableLocation,
        pageModules: translatedModules,
        translationMeta: {
          locale: input.targetLocale,
          sourceLocale,
          cached: false,
          provider: batchResult.provider,
          modelName: batchResult.modelName,
          isVerified: false,
          fallback: false,
          queryMs: Number((performance.now() - startedAt).toFixed(2)),
        },
      };
    } catch (err) {
      this.logger.warn(
        `Fallback to original content for portfolio/${input.slug}/${input.targetLocale}: ${
          err instanceof Error ? err.message : 'unknown error'
        }`
      );
      return {
        title: input.title,
        readableLocation: input.readableLocation,
        pageModules: input.pageModules,
        translationMeta: {
          locale: input.targetLocale,
          sourceLocale,
          cached: false,
          provider: provider.name,
          modelName: null,
          isVerified: false,
          fallback: true,
          queryMs: Number((performance.now() - startedAt).toFixed(2)),
        },
      };
    }
  }

  /**
   * Lightweight DB-only batch lookup for list endpoints (Guides, Developments, Land Reports).
   * Strictly reads existing rows in content_translations (< 5 ms) and NEVER triggers live AI calls.
   */
  async getCachedSummaryOverrides(
    entityType: TranslatableEntityType,
    slugs: string[],
    locale: SupportedLocale
  ): Promise<Map<string, CachedSummaryOverride>> {
    const result = new Map<string, CachedSummaryOverride>();
    if (!this.prisma.isConnected || slugs.length === 0) {
      return result;
    }

    const cleanSlugs = Array.from(new Set(slugs.map((s) => s.trim()).filter(Boolean)));
    if (cleanSlugs.length === 0) {
      return result;
    }

    try {
      const rows = await this.prisma.contentTranslation.findMany({
        where: {
          entityType,
          entitySlug: { in: cleanSlugs },
          locale,
        },
        select: {
          entitySlug: true,
          payloadJson: true,
        },
      });

      for (const row of rows) {
        const payload = (row.payloadJson || {}) as ContentTranslationPayload;
        result.set(row.entitySlug, {
          title: typeof payload.title === 'string' ? payload.title : undefined,
          excerpt: typeof payload.excerpt === 'string' ? payload.excerpt : undefined,
          subtitle: typeof payload.subtitle === 'string' ? payload.subtitle : undefined,
          readableLocation:
            typeof payload.readableLocation === 'string' ? payload.readableLocation : undefined,
          summary: typeof payload.summary === 'string' ? payload.summary : undefined,
          categoryLabel:
            typeof payload.categoryLabel === 'string' ? payload.categoryLabel : undefined,
          strings:
            payload.strings && typeof payload.strings === 'object' ? payload.strings : undefined,
        });
      }
    } catch (err) {
      this.logger.warn(
        `Failed reading cached summary overrides for ${entityType}/${locale}: ${
          err instanceof Error ? err.message : 'unknown error'
        }`
      );
    }

    return result;
  }

  /**
   * Splits large string arrays into bounded chunks (strings count + total character budget)
   * and strictly validates each batch response length before assembling the full map.
   */
  async translateStringsInChunks(params: {
    provider: TranslationProvider;
    strings: string[];
    sourceLocale: SupportedLocale;
    targetLocale: SupportedLocale;
    entityType: TranslatableEntityType;
    entityTitle?: string;
  }): Promise<{
    stringMap: Record<string, string>;
    providerName: string;
    modelName: string | null;
  }> {
    const { provider, strings, sourceLocale, targetLocale, entityType, entityTitle } = params;
    const chunks: string[][] = [];
    let currentChunk: string[] = [];
    let currentChars = 0;

    for (const item of strings) {
      const itemLen = item.length;
      if (
        currentChunk.length > 0 &&
        (currentChunk.length >= MAX_STRINGS_PER_CHUNK ||
          currentChars + itemLen > MAX_CHARS_PER_CHUNK)
      ) {
        chunks.push(currentChunk);
        currentChunk = [];
        currentChars = 0;
      }
      currentChunk.push(item);
      currentChars += itemLen;
    }
    if (currentChunk.length > 0) {
      chunks.push(currentChunk);
    }

    const stringMap: Record<string, string> = {};
    let resolvedProvider: string = provider.name;
    let resolvedModel: string | null = null;

    for (const chunk of chunks) {
      const batchResult = await provider.translateBatch({
        strings: chunk,
        sourceLocale,
        targetLocale,
        entityType,
        entityTitle,
      });

      if (
        !Array.isArray(batchResult.translations) ||
        batchResult.translations.length !== chunk.length
      ) {
        throw new Error(
          `Chunk length mismatch for ${entityType} (${batchResult.translations?.length ?? 0} !== ${chunk.length})`
        );
      }

      for (let i = 0; i < chunk.length; i++) {
        const translated = batchResult.translations[i];
        if (typeof translated !== 'string' || translated.trim().length === 0) {
          throw new Error(`Empty translation entry at index ${i} for ${entityType}`);
        }
        stringMap[chunk[i]] = translated.trim();
      }

      resolvedProvider = batchResult.provider;
      resolvedModel = batchResult.modelName;
    }

    return { stringMap, providerName: resolvedProvider, modelName: resolvedModel };
  }

  private lookupMappedText(
    original: string | null | undefined,
    stringMap: Record<string, string>,
    explicitOverride?: string
  ): string {
    if (typeof explicitOverride === 'string' && explicitOverride.trim().length > 0) {
      return explicitOverride.trim();
    }
    if (!original) return '';
    const key = original.trim();
    const mapped = key ? stringMap[key] : undefined;
    return typeof mapped === 'string' && mapped.trim().length > 0 ? mapped : original;
  }

  private async resolveStringMapForEntity(params: {
    entityType: TranslatableEntityType;
    entitySlug: string;
    entityTitle: string;
    extractedStrings: string[];
    sourceLocale: SupportedLocale;
    targetLocale: SupportedLocale;
    buildSummaryPayload: (stringMap: Record<string, string>) => Partial<ContentTranslationPayload>;
  }): Promise<{
    stringMap: Record<string, string>;
    cachedPayload?: ContentTranslationPayload;
    translationMeta: TranslationMeta;
  }> {
    const startedAt = performance.now();
    const {
      entityType,
      entitySlug,
      entityTitle,
      extractedStrings,
      sourceLocale,
      targetLocale,
      buildSummaryPayload,
    } = params;
    const sourceHash = computeStringsSourceHash(extractedStrings);

    // 1. Always check PostgreSQL cache first (works offline when TRANSLATION_PROVIDER=none)
    if (this.prisma.isConnected) {
      try {
        const cached = await this.prisma.contentTranslation.findUnique({
          where: {
            entityType_entitySlug_locale: {
              entityType,
              entitySlug,
              locale: targetLocale,
            },
          },
        });

        if (cached && (cached.isVerified || cached.sourceHash === sourceHash)) {
          const payload = (cached.payloadJson || {}) as ContentTranslationPayload;
          const stringMap =
            payload.strings && typeof payload.strings === 'object' ? payload.strings : {};
          return {
            stringMap,
            cachedPayload: payload,
            translationMeta: {
              locale: targetLocale,
              sourceLocale,
              cached: true,
              provider: cached.provider,
              modelName: cached.modelName,
              isVerified: cached.isVerified,
              fallback: false,
              queryMs: Number((performance.now() - startedAt).toFixed(2)),
            },
          };
        }
      } catch (err) {
        this.logger.warn(
          `Failed reading content_translations cache for ${entityType}/${entitySlug}/${targetLocale}: ${
            err instanceof Error ? err.message : 'unknown error'
          }`
        );
      }
    }

    // 2. Native source locale without DB override -> return original immediately
    if (targetLocale === sourceLocale) {
      return {
        stringMap: {},
        translationMeta: {
          locale: targetLocale,
          sourceLocale,
          cached: false,
          provider: 'native',
          modelName: null,
          isVerified: true,
          fallback: false,
          queryMs: Number((performance.now() - startedAt).toFixed(2)),
        },
      };
    }

    // 3. Offline / unconfigured provider -> fallback cleanly to original
    const provider = this.getActiveProvider();
    if (provider.name === 'none' || !provider.isConfigured()) {
      return {
        stringMap: {},
        translationMeta: {
          locale: targetLocale,
          sourceLocale,
          cached: false,
          provider: 'none',
          modelName: null,
          isVerified: false,
          fallback: true,
          queryMs: Number((performance.now() - startedAt).toFixed(2)),
        },
      };
    }

    if (extractedStrings.length === 0) {
      return {
        stringMap: {},
        translationMeta: {
          locale: targetLocale,
          sourceLocale,
          cached: false,
          provider: 'none',
          modelName: null,
          isVerified: false,
          fallback: false,
          queryMs: Number((performance.now() - startedAt).toFixed(2)),
        },
      };
    }

    // 4. Single-flight deduplication keyed strictly by canonical entityType + entitySlug + locale + hash
    const flightKey = `${entityType}:${entitySlug}:${targetLocale}:${sourceHash}`;
    const existingFlight = this.genericInFlight.get(flightKey);
    if (existingFlight) {
      return existingFlight;
    }

    const flightPromise = (async () => {
      try {
        const chunked = await this.translateStringsInChunks({
          provider,
          strings: extractedStrings,
          sourceLocale,
          targetLocale,
          entityType,
          entityTitle,
        });

        const payloadToStore: ContentTranslationPayload = {
          ...buildSummaryPayload(chunked.stringMap),
          strings: chunked.stringMap,
        };

        if (this.prisma.isConnected) {
          try {
            await this.prisma.contentTranslation.upsert({
              where: {
                entityType_entitySlug_locale: {
                  entityType,
                  entitySlug,
                  locale: targetLocale,
                },
              },
              update: {
                sourceLocale,
                sourceHash,
                provider: chunked.providerName,
                modelName: chunked.modelName,
                isVerified: false,
                payloadJson: payloadToStore as unknown as Prisma.InputJsonValue,
              },
              create: {
                entityType,
                entitySlug,
                locale: targetLocale,
                sourceLocale,
                sourceHash,
                provider: chunked.providerName,
                modelName: chunked.modelName,
                isVerified: false,
                payloadJson: payloadToStore as unknown as Prisma.InputJsonValue,
              },
            });
          } catch (dbErr) {
            this.logger.warn(
              `Translated ${entityType}/${entitySlug}/${targetLocale} successfully but failed caching to DB: ${
                dbErr instanceof Error ? dbErr.message : 'unknown error'
              }`
            );
          }
        }

        return {
          stringMap: chunked.stringMap,
          translationMeta: {
            locale: targetLocale,
            sourceLocale,
            cached: false,
            provider: chunked.providerName,
            modelName: chunked.modelName,
            isVerified: false,
            fallback: false,
            queryMs: Number((performance.now() - startedAt).toFixed(2)),
          },
        };
      } catch (err) {
        this.logger.warn(
          `Fallback to original content for ${entityType}/${entitySlug}/${targetLocale}: ${
            err instanceof Error ? err.message : 'unknown error'
          }`
        );
        return {
          stringMap: {},
          translationMeta: {
            locale: targetLocale,
            sourceLocale,
            cached: false,
            provider: provider.name,
            modelName: null,
            isVerified: false,
            fallback: true,
            queryMs: Number((performance.now() - startedAt).toFixed(2)),
          },
        };
      }
    })().finally(() => {
      this.genericInFlight.delete(flightKey);
    });

    this.genericInFlight.set(flightKey, flightPromise);
    return flightPromise;
  }

  async resolveGuideLocalization(
    input: ResolveGuideLocalizationInput
  ): Promise<ResolveGuideLocalizationResult> {
    const extractedStrings = extractGuideTranslatableStrings({
      title: input.title,
      excerpt: input.excerpt,
      contentBlocks: input.contentBlocks,
    });

    const resolved = await this.resolveStringMapForEntity({
      entityType: 'guide',
      entitySlug: input.slug,
      entityTitle: input.title,
      extractedStrings,
      sourceLocale: 'en',
      targetLocale: input.targetLocale,
      buildSummaryPayload: (stringMap) => ({
        title: this.lookupMappedText(input.title, stringMap),
        excerpt: input.excerpt ? this.lookupMappedText(input.excerpt, stringMap) : undefined,
      }),
    });

    const { stringMap, cachedPayload, translationMeta } = resolved;
    return {
      title: this.lookupMappedText(input.title, stringMap, cachedPayload?.title),
      excerpt: input.excerpt
        ? this.lookupMappedText(input.excerpt, stringMap, cachedPayload?.excerpt)
        : input.excerpt ?? null,
      contentBlocks: applyStringTranslationsToGuideBlocks(input.contentBlocks, stringMap),
      translationMeta,
    };
  }

  async resolveDevelopmentLocalization(
    input: ResolveDevelopmentLocalizationInput
  ): Promise<ResolveDevelopmentLocalizationResult> {
    const extractedStrings = extractDevelopmentTranslatableStrings({
      title: input.title,
      readableLocation: input.readableLocation,
      summary: input.summary,
      tabbedNav: input.tabbedNav,
      pageModules: input.pageModules,
    });

    const resolved = await this.resolveStringMapForEntity({
      entityType: 'development',
      entitySlug: input.slug,
      entityTitle: input.title,
      extractedStrings,
      sourceLocale: 'en',
      targetLocale: input.targetLocale,
      buildSummaryPayload: (stringMap) => ({
        title: this.lookupMappedText(input.title, stringMap),
        readableLocation: input.readableLocation
          ? this.lookupMappedText(input.readableLocation, stringMap)
          : undefined,
        summary: input.summary ? this.lookupMappedText(input.summary, stringMap) : undefined,
      }),
    });

    const { stringMap, cachedPayload, translationMeta } = resolved;
    return {
      title: this.lookupMappedText(input.title, stringMap, cachedPayload?.title),
      readableLocation: this.lookupMappedText(
        input.readableLocation,
        stringMap,
        cachedPayload?.readableLocation
      ),
      summary: input.summary
        ? this.lookupMappedText(input.summary, stringMap, cachedPayload?.summary)
        : input.summary ?? null,
      tabbedNav: applyStringTranslationsToTabbedNav(input.tabbedNav, stringMap),
      pageModules: applyStringTranslationsToDevelopmentModules(input.pageModules, stringMap),
      translationMeta,
    };
  }

  async resolveLandReportLocalization(
    input: ResolveLandReportLocalizationInput
  ): Promise<ResolveLandReportLocalizationResult> {
    const extractedStrings = extractLandReportTranslatableStrings({
      title: input.title,
      subtitle: input.subtitle,
      categoryLabel: input.categoryLabel,
      keyTakeaways: input.keyTakeaways,
      sections: input.sections,
    });

    const resolved = await this.resolveStringMapForEntity({
      entityType: 'land_report',
      entitySlug: input.canonicalSlug,
      entityTitle: input.title,
      extractedStrings,
      sourceLocale: 'en',
      targetLocale: input.targetLocale,
      buildSummaryPayload: (stringMap) => ({
        title: this.lookupMappedText(input.title, stringMap),
        subtitle: this.lookupMappedText(input.subtitle, stringMap),
        categoryLabel: this.lookupMappedText(input.categoryLabel, stringMap),
      }),
    });

    const { stringMap, cachedPayload, translationMeta } = resolved;
    return {
      title: this.lookupMappedText(input.title, stringMap, cachedPayload?.title),
      subtitle: this.lookupMappedText(input.subtitle, stringMap, cachedPayload?.subtitle),
      categoryLabel: this.lookupMappedText(
        input.categoryLabel,
        stringMap,
        cachedPayload?.categoryLabel
      ),
      keyTakeaways: translateStringList(input.keyTakeaways, stringMap),
      sections: applyStringTranslationsToLandReportSections(input.sections, stringMap),
      translationMeta,
    };
  }
}
