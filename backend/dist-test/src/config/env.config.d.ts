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
export declare const envConfig: (() => AppEnvironment) & import("@nestjs/config").ConfigFactoryKeyHost<AppEnvironment>;
