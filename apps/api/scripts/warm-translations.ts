import { Prisma, PrismaClient } from '@prisma/client';
import { loadBackendEnv } from '../src/common/env-loader.util';
import {
  computeContentSourceHash,
  extractTranslatableStrings,
} from '../src/modules/translation/portable-text-translator.util';
import { GeminiTranslationProvider } from '../src/modules/translation/providers/gemini-translation.provider';
import type { SupportedLocale } from '../src/modules/translation/translation.types';

interface WarmCliOptions {
  limit: number;
  delayMs: number;
  slugs: string[];
  locale: SupportedLocale;
  dryRun: boolean;
}

function parseArgs(argv: string[]): WarmCliOptions {
  let limit = 10;
  let delayMs = 1500;
  let slugs: string[] = [];
  let locale: SupportedLocale = 'vi';
  let dryRun = false;

  for (const arg of argv) {
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg.startsWith('--limit=')) {
      const n = Number(arg.slice('--limit='.length));
      if (Number.isFinite(n) && n >= 1) limit = Math.min(200, Math.floor(n));
    } else if (arg.startsWith('--delayMs=')) {
      const n = Number(arg.slice('--delayMs='.length));
      if (Number.isFinite(n) && n >= 0) delayMs = Math.min(60000, Math.floor(n));
    } else if (arg.startsWith('--slugs=')) {
      slugs = arg
        .slice('--slugs='.length)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (arg.startsWith('--locale=')) {
      const loc = arg.slice('--locale='.length).trim().toLowerCase();
      if (loc === 'vi' || loc === 'en') locale = loc;
    }
  }

  return { limit, delayMs, slugs, locale, dryRun };
}

function redactSecrets(message: string): string {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  let safe = message.replace(/([?&]key=)[^&\s]+/gi, '$1[REDACTED]');
  if (apiKey.length > 0) {
    safe = safe.split(apiKey).join('[REDACTED]');
  }
  return safe;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runWarmCache(): Promise<void> {
  loadBackendEnv();
  const opts = parseArgs(process.argv.slice(2));
  const prisma = new PrismaClient();
  const provider = new GeminiTranslationProvider();
  const activeProviderName = (process.env.TRANSLATION_PROVIDER || 'none').trim().toLowerCase();

  let translatedCount = 0;
  let skippedCachedCount = 0;
  let skippedEmptyCount = 0;
  let failedCount = 0;
  let consecutiveFailures = 0;
  let stoppedEarlyReason: string | null = null;

  try {
    console.log(
      `[i18n:warm] Mode=${opts.dryRun ? 'DRY-RUN' : 'LIVE'} | locale=${opts.locale} | limit=${opts.limit} | delayMs=${opts.delayMs} | provider=${activeProviderName}`
    );

    if (!opts.dryRun && (activeProviderName !== 'gemini' || !provider.isConfigured())) {
      console.error(
        '[i18n:warm] Aborted: TRANSLATION_PROVIDER must be "gemini" with GEMINI_API_KEY set in local .env (or use --dry-run).'
      );
      process.exitCode = 1;
      return;
    }

    const whereProject: Prisma.PortfolioProjectWhereInput = {
      hidePage: false,
      ...(opts.slugs.length > 0
        ? { slug: { in: opts.slugs } }
        : { country: opts.locale === 'vi' ? 'US' : 'VN' }),
    };

    const projects = await prisma.portfolioProject.findMany({
      where: whereProject,
      orderBy: [{ sortOrder: 'asc' }, { slug: 'asc' }],
      select: {
        slug: true,
        title: true,
        location: true,
        country: true,
        pageModulesJson: true,
      },
    });

    const existingRows = await prisma.contentTranslation.findMany({
      where: {
        entityType: 'portfolio',
        locale: opts.locale,
        entitySlug: { in: projects.map((p) => p.slug) },
      },
      select: {
        entitySlug: true,
        isVerified: true,
        sourceHash: true,
      },
    });
    const existingMap = new Map(existingRows.map((r) => [r.entitySlug, r]));

    const pending: Array<{
      slug: string;
      title: string;
      location: string;
      sourceLocale: SupportedLocale;
      sourceHash: string;
      strings: string[];
    }> = [];

    for (const proj of projects) {
      const sourceLocale: SupportedLocale =
        proj.country === 'VN' || proj.slug.startsWith('vn-') ? 'vi' : 'en';
      if (sourceLocale === opts.locale) continue;

      const strings = extractTranslatableStrings(proj.pageModulesJson);
      if (strings.length === 0) {
        skippedEmptyCount += 1;
        continue;
      }

      const sourceHash = computeContentSourceHash({
        title: proj.title,
        readableLocation: proj.location,
        pageModules: proj.pageModulesJson,
      });

      const cached = existingMap.get(proj.slug);
      if (cached && (cached.isVerified || cached.sourceHash === sourceHash)) {
        skippedCachedCount += 1;
        continue;
      }

      pending.push({
        slug: proj.slug,
        title: proj.title,
        location: proj.location,
        sourceLocale,
        sourceHash,
        strings,
      });
    }

    const batch = pending.slice(0, opts.limit);
    console.log(
      `[i18n:warm] Scanned=${projects.length} | alreadyCached=${skippedCachedCount} | empty=${skippedEmptyCount} | pendingTotal=${pending.length} | selectedBatch=${batch.length}`
    );

    if (opts.dryRun) {
      for (const item of batch) {
        console.log(
          `  [dry-run] would translate portfolio/${item.slug} (${item.sourceLocale}->${opts.locale}, ${item.strings.length} strings)`
        );
      }
      return;
    }

    for (let idx = 0; idx < batch.length; idx++) {
      const item = batch[idx];
      try {
        const startedAt = Date.now();
        const result = await provider.translateBatch({
          strings: item.strings,
          sourceLocale: item.sourceLocale,
          targetLocale: opts.locale,
          entityType: 'portfolio',
          entityTitle: item.title,
        });

        const stringMap: Record<string, string> = {};
        for (let i = 0; i < item.strings.length; i++) {
          stringMap[item.strings[i]] = result.translations[i];
        }

        await prisma.contentTranslation.upsert({
          where: {
            entityType_entitySlug_locale: {
              entityType: 'portfolio',
              entitySlug: item.slug,
              locale: opts.locale,
            },
          },
          update: {
            sourceLocale: item.sourceLocale,
            sourceHash: item.sourceHash,
            provider: result.provider,
            modelName: result.modelName,
            isVerified: false,
            payloadJson: { strings: stringMap } as unknown as Prisma.InputJsonValue,
          },
          create: {
            entityType: 'portfolio',
            entitySlug: item.slug,
            locale: opts.locale,
            sourceLocale: item.sourceLocale,
            sourceHash: item.sourceHash,
            provider: result.provider,
            modelName: result.modelName,
            isVerified: false,
            payloadJson: { strings: stringMap } as unknown as Prisma.InputJsonValue,
          },
        });

        translatedCount += 1;
        consecutiveFailures = 0;
        console.log(
          `  [ok] (${idx + 1}/${batch.length}) ${item.slug} -> ${opts.locale} (${item.strings.length} strings, ${Date.now() - startedAt}ms, model=${result.modelName})`
        );
      } catch (err) {
        failedCount += 1;
        consecutiveFailures += 1;
        const safeMsg = redactSecrets(err instanceof Error ? err.message : 'Unknown error');
        console.warn(`  [warn] (${idx + 1}/${batch.length}) ${item.slug} failed: ${safeMsg}`);

        if (safeMsg.includes('HTTP 429')) {
          stoppedEarlyReason = 'Rate limit HTTP 429 detected — stopping early to protect quota.';
          break;
        }
        if (consecutiveFailures >= 3) {
          stoppedEarlyReason = `Stopped early after ${consecutiveFailures} consecutive translation errors.`;
          break;
        }
      }

      if (idx < batch.length - 1 && opts.delayMs > 0) {
        await sleep(opts.delayMs);
      }
    }

    if (stoppedEarlyReason) {
      console.warn(`[i18n:warm] ${stoppedEarlyReason}`);
    }
    console.log(
      `[i18n:warm] Done: translated=${translatedCount}, alreadyCached=${skippedCachedCount}, failed=${failedCount}`
    );
  } finally {
    await prisma.$disconnect();
  }
}

runWarmCache().catch((err) => {
  const safeMsg = redactSecrets(err instanceof Error ? err.message : 'Unexpected error');
  console.error(`[i18n:warm] Fatal error: ${safeMsg}`);
  process.exitCode = 1;
});
