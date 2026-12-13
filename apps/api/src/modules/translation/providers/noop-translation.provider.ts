import { Injectable } from '@nestjs/common';
import type {
  TranslateBatchInput,
  TranslateBatchOutput,
  TranslationProvider,
} from '../translation.types';

@Injectable()
export class NoopTranslationProvider implements TranslationProvider {
  readonly name = 'none' as const;

  isConfigured(): boolean {
    return false;
  }

  async translateBatch(_input: TranslateBatchInput): Promise<TranslateBatchOutput> {
    throw new Error('Translation provider is disabled (TRANSLATION_PROVIDER=none).');
  }
}
