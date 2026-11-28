import { GoogleGenAI, Schema } from '@google/genai';
import {
  construirPromptTrilhaPorGaps,
  DESAFIOS_AVANCADOS_PADRAO,
  SYSTEM_INSTRUCTION_NIVELAMENTO,
  TRILHA_PERSONALIZADA_SCHEMA,
  validarRespostaTrilhaGemini,
} from './nivelamento.schema';
import {
  DiagnosticoNivelamento,
  TrilhaPersonalizadaPorGaps,
} from './nivelamento.types';

export const GEMINI_MODEL_NIVELAMENTO = 'gemini-2.5-flash';

export interface GeminiStructuredGeneratorInput {
  readonly model: string;
  readonly prompt: string;
  readonly systemInstruction: string;
  readonly responseSchema: Schema;
  readonly temperature: number;
  readonly maxOutputTokens: number;
}

export type GeminiStructuredGeneratorFn = (
  input: GeminiStructuredGeneratorInput,
) => Promise<string>;

export interface GerarTrilhaOptions {
  readonly apiKey?: string;
  readonly model?: string;
  readonly nomeAluno?: string;
  readonly temperature?: number;
  readonly maxOutputTokens?: number;
  /**
   * Injeção opcional para testes unitários ou integração com clientes customizados.
   */
  readonly generateRawJson?: GeminiStructuredGeneratorFn;
}

async function gerarJsonComGeminiSdk(
  apiKey: string,
  input: GeminiStructuredGeneratorInput,
): Promise<string> {
  const ai = new GoogleGenAI({ apiKey });

  const response = await ai.models.generateContent({
    model: input.model,
    contents: input.prompt,
    config: {
      systemInstruction: input.systemInstruction,
      temperature: input.temperature,
      maxOutputTokens: input.maxOutputTokens,
      responseMimeType: 'application/json',
      responseSchema: input.responseSchema,
    },
  });

  const rawText = response.text;
  if (!rawText) {
    throw new Error('A API do Gemini retornou uma resposta vazia.');
  }

  return rawText;
}

/**
 * Gera a trilha de estudos personalizada via Gemini API (`gemini-2.5-flash`)
 * utilizando Structured Outputs (`responseMimeType: "application/json"` + `responseSchema`).
 *
 * - Envia APENAS os tópicos onde o aluno errou (`diagnostico.gaps_detectados`).
 * - Quando o aluno acerta 100% da prova (`gaps_detectados.length === 0`),
 *   trata o cenário parabenizando e sugerindo desafios avançados sem inventar gaps.
 */
export async function gerarTrilhaPersonalizadaPorGaps(
  diagnostico: DiagnosticoNivelamento,
  options: GerarTrilhaOptions = {},
): Promise<TrilhaPersonalizadaPorGaps> {
  const model = options.model || process.env.GEMINI_MODEL || GEMINI_MODEL_NIVELAMENTO;
  const geradoEm = new Date().toISOString();

  // Caso especial: usuário acertou 100% da prova (nenhum gap detectado)
  if (diagnostico.gabaritou || diagnostico.gaps_detectados.length === 0) {
    const prefixoNome = options.nomeAluno?.trim()
      ? `Parabéns, ${options.nomeAluno.trim()}!`
      : 'Parabéns pelo desempenho impecável!';

    return {
      diagnostico_geral: `${prefixoNome} Você acertou 100% da prova diagnóstica (${diagnostico.total_acertos}/${diagnostico.total_questoes} questões) e demonstrou domínio sólido em Frações e Proporção, Equação de 1º Grau e Porcentagem e Regra de Três. Nenhuma subturma de reforço foi necessária — você está pronto(a) para avançar para desafios de aprofundamento!`,
      planos_de_estudo: [],
      modo_avancado: true,
      desafios_avancados: DESAFIOS_AVANCADOS_PADRAO,
      modelo_utilizado: `${model} (sem chamada externa — 100% dominado)`,
      gerado_em: geradoEm,
    };
  }

  const prompt = construirPromptTrilhaPorGaps(diagnostico, options.nomeAluno);
  const input: GeminiStructuredGeneratorInput = {
    model,
    prompt,
    systemInstruction: SYSTEM_INSTRUCTION_NIVELAMENTO,
    responseSchema: TRILHA_PERSONALIZADA_SCHEMA,
    temperature: options.temperature ?? 0.3,
    maxOutputTokens: options.maxOutputTokens ?? 6144,
  };

  let rawJson: string;
  if (options.generateRawJson) {
    rawJson = await options.generateRawJson(input);
  } else {
    const apiKey = options.apiKey || process.env.GEMINI_API_KEY || '';
    if (!apiKey) {
      throw new Error(
        'GEMINI_API_KEY não configurada. Defina GEMINI_API_KEY no arquivo backend/.env para gerar a trilha personalizada com o Gemini.',
      );
    }
    rawJson = await gerarJsonComGeminiSdk(apiKey, input);
  }

  let parsedUnknown: unknown;
  try {
    parsedUnknown = JSON.parse(rawJson);
  } catch (error) {
    throw new Error(
      `Falha ao interpretar JSON estruturado retornado pelo Gemini: ${
        error instanceof Error ? error.message : 'JSON inválido'
      }`,
    );
  }

  const validado = validarRespostaTrilhaGemini(parsedUnknown);

  return {
    diagnostico_geral: validado.diagnostico_geral,
    planos_de_estudo: validado.planos_de_estudo,
    modo_avancado: false,
    desafios_avancados: [],
    modelo_utilizado: model,
    gerado_em: geradoEm,
  };
}
