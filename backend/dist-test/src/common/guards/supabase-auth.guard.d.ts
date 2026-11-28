import { CanActivate, ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseService } from '../../integrations/supabase/supabase.service';
export declare class SupabaseAuthGuard implements CanActivate {
    private readonly supabaseService;
    private readonly configService;
    constructor(supabaseService: SupabaseService, configService: ConfigService);
    canActivate(context: ExecutionContext): Promise<boolean>;
}
