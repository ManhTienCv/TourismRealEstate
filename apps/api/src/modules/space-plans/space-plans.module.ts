import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { SpacePlansController } from './space-plans.controller';
import { SpacePlansService } from './space-plans.service';

@Module({
  imports: [AuthModule],
  controllers: [SpacePlansController],
  providers: [SpacePlansService],
  exports: [SpacePlansService],
})
export class SpacePlansModule {}
