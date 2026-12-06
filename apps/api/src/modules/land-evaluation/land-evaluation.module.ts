import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { MlScoringModule } from '../ml-scoring/ml-scoring.module';
import { LandEvaluationController } from './land-evaluation.controller';
import { LandEvaluationService } from './land-evaluation.service';

@Module({
  imports: [AuthModule, MlScoringModule],
  controllers: [LandEvaluationController],
  providers: [LandEvaluationService],
  exports: [LandEvaluationService],
})
export class LandEvaluationModule {}
