import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { TranslationModule } from '../translation/translation.module';
import { AdminTranslationsService } from './admin-translations.service';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

@Module({
  imports: [AuthModule, TranslationModule],
  controllers: [AdminController],
  providers: [AdminService, AdminTranslationsService],
})
export class AdminModule {}
