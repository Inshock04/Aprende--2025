export interface GeminiConfig {
    apiKey: string;
    model: string;
    temperature: number;
    maxOutputTokens: number;
}
export declare const geminiConfig: (() => GeminiConfig) & import("@nestjs/config").ConfigFactoryKeyHost<GeminiConfig>;
