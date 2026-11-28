import { Module } from '@nestjs/common';
import { GeminiModule } from '../../integrations/gemini/gemini.module';
import { InsightsStorageService } from './insights-storage.service';
import { InsightsController } from './insights.controller';
import { InsightsService } from './insights.service';

@Module({
  imports: [GeminiModule],
  controllers: [InsightsController],
  providers: [InsightsService, InsightsStorageService],
  exports: [InsightsService, InsightsStorageService],
})
export class InsightsModule {}
