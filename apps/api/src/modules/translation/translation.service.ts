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
  applyStringTranslationsToModules,
  computeContentSourceHash,
  extractTranslatableStrings,
} from './portable-text-translator.util';
import { GeminiTranslationProvider } from './providers/gemini-translation.provider';
import { NoopTranslationProvider } from './providers/noop-translation.provider';
import type {
  ContentTranslationPayload,
  SupportedLocale,
  TranslationMeta,
  TranslationProvider,
} from './translation.types';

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
}
