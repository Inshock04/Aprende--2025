import { registerAs } from '@nestjs/config';

export interface GeminiConfig {
  apiKey: string;
  model: string;
  temperature: number;
  maxOutputTokens: number;
}

/**
 * 📌 ONDE MEXER (Configuração do Modelo Gemini):
 * - gemini-2.5-flash (padrão): Melhor custo-benefício e baixa latência (~1-2s). Recomendado para insights em tempo real.
 * - gemini-2.5-pro: Alternativa com raciocínio mais profundo para relatórios complexos de turmas inteiras.
 * - temperature: Valores baixos (0.1 a 0.3) mantêm as análises pedagógicas consistentes e reduzem variação em sugestões de nota.
 */
export const geminiConfig = registerAs(
  'gemini',
  (): GeminiConfig => ({
    apiKey: process.env.GEMINI_API_KEY || '',
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    temperature: Number(process.env.GEMINI_TEMPERATURE ?? 0.2),
    maxOutputTokens: Number(process.env.GEMINI_MAX_OUTPUT_TOKENS ?? 4096),
  }),
);
