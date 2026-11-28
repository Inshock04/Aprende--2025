import { Controller, Get } from '@nestjs/common';
import { GeminiService } from '../../integrations/gemini/gemini.service';
import { SupabaseService } from '../../integrations/supabase/supabase.service';

@Controller('health')
export class HealthController {
  constructor(
    private readonly geminiService: GeminiService,
    private readonly supabaseService: SupabaseService,
  ) {}

  @Get()
  check() {
    return {
      status: 'ok',
      service: 'aprende-insights-api',
      gemini: {
        configured: this.geminiService.isConfigured(),
        model: this.geminiService.getModelName(),
      },
      supabase: {
        configured: this.supabaseService.isConfigured(),
      },
    };
  }
}
