import { Module } from '@nestjs/common';
import { LandReportController } from './land-report.controller';
import { LandReportService } from './land-report.service';

@Module({
  controllers: [LandReportController],
  providers: [LandReportService],
  exports: [LandReportService],
})
export class LandReportModule {}
