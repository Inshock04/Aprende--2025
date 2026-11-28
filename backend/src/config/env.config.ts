import { registerAs } from '@nestjs/config';

export interface AppEnvironment {
  nodeEnv: string;
  port: number;
  corsOrigins: string[];
  authRequired: boolean;
  cacheTtlSeconds: number;
  geminiApiKey: string;
  geminiModel: string;
  supabaseUrl: string;
  supabaseServiceRoleKey: string;
}

export const envConfig = registerAs(
  'app',
  (): AppEnvironment => ({
    nodeEnv: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT || '3001', 10),
    corsOrigins: (
      process.env.CORS_ORIGIN || 'http://localhost:3000,http://localhost:5173'
    )
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    authRequired: process.env.AUTH_REQUIRED === 'true',
    cacheTtlSeconds: parseInt(process.env.CACHE_TTL_SECONDS || '3600', 10),
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    supabaseUrl: process.env.SUPABASE_URL || '',
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  }),
);
