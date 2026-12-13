import { Module } from '@nestjs/common';
import { TranslationModule } from '../translation/translation.module';
import { DevelopmentsController } from './developments.controller';
import { DevelopmentsService } from './developments.service';

@Module({
  imports: [TranslationModule],
  controllers: [DevelopmentsController],
  providers: [DevelopmentsService],
  exports: [DevelopmentsService],
})
export class DevelopmentsModule {}
