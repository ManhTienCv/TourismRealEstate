export type SupportedLocale = 'vi' | 'en';

export type TranslatableEntityType =
  | 'portfolio'
  | 'guide'
  | 'development'
  | 'land_report'
  | 'standard'
  | 'solution';

export type TranslationProviderName = 'none' | 'gemini';

export interface TranslateBatchInput {
  strings: string[];
  sourceLocale: SupportedLocale;
  targetLocale: SupportedLocale;
  entityType: TranslatableEntityType;
  entityTitle?: string;
}

export interface TranslateBatchOutput {
  translations: string[];
  provider: TranslationProviderName;
  modelName: string | null;
}

export interface TranslationProvider {
  readonly name: TranslationProviderName;
  isConfigured(): boolean;
  translateBatch(input: TranslateBatchInput): Promise<TranslateBatchOutput>;
}

export interface ContentTranslationPayload {
  title?: string;
  readableLocation?: string;
  excerpt?: string;
  subtitle?: string;
  categoryLabel?: string;
  summary?: string;
  pageModules?: unknown[];
  strings?: Record<string, string>;
}

export interface TranslationMeta {
  locale: SupportedLocale;
  sourceLocale: SupportedLocale;
  cached: boolean;
  provider: string;
  modelName: string | null;
  isVerified: boolean;
  fallback: boolean;
  queryMs: number;
}
