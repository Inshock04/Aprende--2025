import { Schema } from '@google/genai';
import { DiagnosticoNivelamento, TrilhaPersonalizadaPorGaps } from './nivelamento.types';
export declare const GEMINI_MODEL_NIVELAMENTO = "gemini-2.5-flash";
export interface GeminiStructuredGeneratorInput {
    readonly model: string;
    readonly prompt: string;
    readonly systemInstruction: string;
    readonly responseSchema: Schema;
    readonly temperature: number;
    readonly maxOutputTokens: number;
}
export type GeminiStructuredGeneratorFn = (input: GeminiStructuredGeneratorInput) => Promise<string>;
export interface GerarTrilhaOptions {
    readonly apiKey?: string;
    readonly model?: string;
    readonly nomeAluno?: string;
    readonly temperature?: number;
    readonly maxOutputTokens?: number;
    readonly generateRawJson?: GeminiStructuredGeneratorFn;
}
export declare function gerarTrilhaPersonalizadaPorGaps(diagnostico: DiagnosticoNivelamento, options?: GerarTrilhaOptions): Promise<TrilhaPersonalizadaPorGaps>;
