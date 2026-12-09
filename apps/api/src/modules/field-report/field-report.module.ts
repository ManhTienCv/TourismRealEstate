import { Module } from '@nestjs/common';
import { FieldReportController } from './field-report.controller';
import { FieldReportService } from './field-report.service';

@Module({
  controllers: [FieldReportController],
  providers: [FieldReportService],
  exports: [FieldReportService],
})
export class FieldReportModule {}
