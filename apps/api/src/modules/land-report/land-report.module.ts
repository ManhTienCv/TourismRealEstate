import { Module } from '@nestjs/common';
import { TranslationModule } from '../translation/translation.module';
import { LandReportController } from './land-report.controller';
import { LandReportService } from './land-report.service';

@Module({
  imports: [TranslationModule],
  controllers: [LandReportController],
  providers: [LandReportService],
  exports: [LandReportService],
})
export class LandReportModule {}
