import { Module } from '@nestjs/common';
import { MlScoringService } from './ml-scoring.service';

@Module({
  providers: [MlScoringService],
  exports: [MlScoringService],
})
export class MlScoringModule {}
