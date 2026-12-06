import { Module } from '@nestjs/common';
import { PrismaCoreModule } from './common/prisma-core.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { DevelopmentsModule } from './modules/developments/developments.module';
import { EstimatorModule } from './modules/estimator/estimator.module';
import { FieldReportModule } from './modules/field-report/field-report.module';
import { GuidesModule } from './modules/guides/guides.module';
import { LandReportModule } from './modules/land-report/land-report.module';
import { LeadsModule } from './modules/leads/leads.module';

@Module({
  imports: [
    PrismaCoreModule,
    CatalogModule,
    EstimatorModule,
    FieldReportModule,
    DevelopmentsModule,
    GuidesModule,
    LandReportModule,
    LeadsModule,
  ],
})
export class AppModule {}
