import { Schema } from '@google/genai';
import { DesafioAvancado, DiagnosticoNivelamento, PlanoDeEstudoGap } from './nivelamento.types';
export declare const SYSTEM_INSTRUCTION_NIVELAMENTO: string;
export declare const TRILHA_PERSONALIZADA_SCHEMA: Schema;
export interface TrilhaGeminiRawResponse {
    readonly diagnostico_geral: string;
    readonly planos_de_estudo: readonly PlanoDeEstudoGap[];
}
export declare const DESAFIOS_AVANCADOS_PADRAO: readonly DesafioAvancado[];
export declare function construirPromptTrilhaPorGaps(diagnostico: DiagnosticoNivelamento, nomeAluno?: string): string;
export declare function validarRespostaTrilhaGemini(raw: unknown): TrilhaGeminiRawResponse;
