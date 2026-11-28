import { ConfigService } from '@nestjs/config';
import { Schema } from '@google/genai';
export declare class GeminiService {
    private readonly configService;
    private readonly logger;
    private readonly config;
    private readonly ai;
    constructor(configService: ConfigService);
    isConfigured(): boolean;
    getModelName(): string;
    generateStructuredInsight<T>(prompt: string, responseSchema: Schema, systemInstruction?: string): Promise<T>;
}
