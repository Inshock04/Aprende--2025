import { GeminiService } from '../../integrations/gemini/gemini.service';
import { SupabaseService } from '../../integrations/supabase/supabase.service';
export declare class HealthController {
    private readonly geminiService;
    private readonly supabaseService;
    constructor(geminiService: GeminiService, supabaseService: SupabaseService);
    check(): {
        status: string;
        service: string;
        gemini: {
            configured: boolean;
            model: string;
        };
        supabase: {
            configured: boolean;
        };
    };
}
