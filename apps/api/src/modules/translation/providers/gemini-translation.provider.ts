import { Injectable, Logger } from '@nestjs/common';
import { buildEditorialTranslationPrompt } from '../translation.glossary';
import type {
  TranslateBatchInput,
  TranslateBatchOutput,
  TranslationProvider,
} from '../translation.types';

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_PRIMARY_MODEL = 'gemini-flash-lite-latest';
const DEFAULT_FALLBACK_MODEL = 'gemini-3.1-flash-lite';
const DEFAULT_TIMEOUT_MS = 15000;
const MAX_STRINGS_PER_BATCH = 25;

@Injectable()
export class GeminiTranslationProvider implements TranslationProvider {
  readonly name = 'gemini' as const;
  private readonly logger = new Logger(GeminiTranslationProvider.name);

  private getApiKey(): string {
    return (process.env.GEMINI_API_KEY || '').trim();
  }

  private getPrimaryModel(): string {
    return (process.env.GEMINI_TRANSLATION_MODEL || DEFAULT_PRIMARY_MODEL).trim();
  }

  private getFallbackModel(): string {
    return (process.env.GEMINI_TRANSLATION_FALLBACK_MODEL || DEFAULT_FALLBACK_MODEL).trim();
  }

  private getTimeoutMs(): number {
    const parsed = Number(process.env.TRANSLATION_TIMEOUT_MS);
    if (Number.isFinite(parsed) && parsed >= 1000 && parsed <= 60000) {
      return Math.round(parsed);
    }
    return DEFAULT_TIMEOUT_MS;
  }

  isConfigured(): boolean {
    return this.getApiKey().length > 0;
  }

  async translateBatch(input: TranslateBatchInput): Promise<TranslateBatchOutput> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not configured.');
    }

    if (input.strings.length === 0) {
      return {
        translations: [],
        provider: this.name,
        modelName: this.getPrimaryModel(),
      };
    }

    const primaryModel = this.getPrimaryModel();
    const fallbackModel = this.getFallbackModel();
    const modelsToTry =
      fallbackModel && fallbackModel !== primaryModel
        ? [primaryModel, fallbackModel]
        : [primaryModel];

    const allTranslated: string[] = [];
    let usedModel = primaryModel;

    for (let offset = 0; offset < input.strings.length; offset += MAX_STRINGS_PER_BATCH) {
      const chunk = input.strings.slice(offset, offset + MAX_STRINGS_PER_BATCH);
      let chunkResult: string[] | null = null;
      let lastError: Error | null = null;

      for (const model of modelsToTry) {
        try {
          chunkResult = await this.callGeminiModel({
            apiKey,
            model,
            input: { ...input, strings: chunk },
          });
          usedModel = model;
          break;
        } catch (err) {
          lastError = err instanceof Error ? err : new Error('Unknown Gemini translation error');
          this.logger.warn(
            `Gemini translation failed on model=${model} (entity=${input.entityType}, target=${input.targetLocale}): ${lastError.message}`
          );
        }
      }

      if (!chunkResult) {
        throw lastError || new Error('All Gemini translation models failed.');
      }

      allTranslated.push(...chunkResult);
    }

    return {
      translations: allTranslated,
      provider: this.name,
      modelName: usedModel,
    };
  }

  private async callGeminiModel(params: {
    apiKey: string;
    model: string;
    input: TranslateBatchInput;
  }): Promise<string[]> {
    const { apiKey, model, input } = params;
    const prompt = buildEditorialTranslationPrompt({
      sourceLocale: input.sourceLocale,
      targetLocale: input.targetLocale,
      entityType: input.entityType,
      entityTitle: input.entityTitle,
      strings: input.strings,
    });

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.getTimeoutMs());

    try {
      const url = `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.25,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} from Gemini API`);
      }

      const data = (await response.json()) as {
        candidates?: Array<{
          content?: {
            parts?: Array<{ text?: string }>;
          };
        }>;
      };

      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (!rawText) {
        throw new Error('Empty response text from Gemini API');
      }

      const cleaned = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      const parsed = JSON.parse(cleaned) as unknown;
      if (!Array.isArray(parsed) || parsed.length !== input.strings.length) {
        throw new Error(
          `Translation array length mismatch (expected ${input.strings.length}, got ${Array.isArray(parsed) ? parsed.length : typeof parsed})`
        );
      }

      const validated: string[] = [];
      for (let i = 0; i < parsed.length; i++) {
        const item = parsed[i];
        if (typeof item !== 'string' || item.trim().length === 0) {
          throw new Error(`Invalid or empty translation at index ${i}`);
        }
        validated.push(item.trim());
      }

      return validated;
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error(`Gemini request timed out after ${this.getTimeoutMs()}ms`);
      }
      const rawMsg = err instanceof Error ? err.message : 'Gemini request failed';
      const redacted = rawMsg
        .replace(/([?&]key=)[^&\s]+/gi, '$1[REDACTED]')
        .replace(apiKey, '[REDACTED]');
      throw new Error(redacted);
    } finally {
      clearTimeout(timeoutId);
    }
  }
}
