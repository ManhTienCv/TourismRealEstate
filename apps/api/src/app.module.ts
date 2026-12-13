import { Module } from '@nestjs/common';
import { PrismaCoreModule } from './common/prisma-core.module';
import { AdminModule } from './modules/admin/admin.module';
import { AuthModule } from './modules/auth/auth.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { DevelopmentsModule } from './modules/developments/developments.module';
import { EstimatorModule } from './modules/estimator/estimator.module';
import { FieldReportModule } from './modules/field-report/field-report.module';
import { GuidesModule } from './modules/guides/guides.module';
import { LandEvaluationModule } from './modules/land-evaluation/land-evaluation.module';
import { LandReportModule } from './modules/land-report/land-report.module';
import { LeadsModule } from './modules/leads/leads.module';
import { MlScoringModule } from './modules/ml-scoring/ml-scoring.module';
import { SpacePlansModule } from './modules/space-plans/space-plans.module';
import { TranslationModule } from './modules/translation/translation.module';

@Module({
  imports: [
    PrismaCoreModule,
    AuthModule,
    AdminModule,
    SpacePlansModule,
    CatalogModule,
    EstimatorModule,
    FieldReportModule,
    DevelopmentsModule,
    GuidesModule,
    LandReportModule,
    LeadsModule,
    MlScoringModule,
    LandEvaluationModule,
    TranslationModule,
  ],
})
export class AppModule {}
