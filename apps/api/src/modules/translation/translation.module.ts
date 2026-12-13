import { Module } from '@nestjs/common';
import { GeminiTranslationProvider } from './providers/gemini-translation.provider';
import { NoopTranslationProvider } from './providers/noop-translation.provider';
import { TranslationService } from './translation.service';

@Module({
  providers: [NoopTranslationProvider, GeminiTranslationProvider, TranslationService],
  exports: [TranslationService],
})
export class TranslationModule {}
