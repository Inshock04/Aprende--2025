"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GEMINI_MODEL_NIVELAMENTO = void 0;
exports.gerarTrilhaPersonalizadaPorGaps = gerarTrilhaPersonalizadaPorGaps;
const genai_1 = require("@google/genai");
const nivelamento_schema_1 = require("./nivelamento.schema");
exports.GEMINI_MODEL_NIVELAMENTO = 'gemini-2.5-flash';
async function gerarJsonComGeminiSdk(apiKey, input) {
    const ai = new genai_1.GoogleGenAI({ apiKey });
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
async function gerarTrilhaPersonalizadaPorGaps(diagnostico, options = {}) {
    const model = options.model || process.env.GEMINI_MODEL || exports.GEMINI_MODEL_NIVELAMENTO;
    const geradoEm = new Date().toISOString();
    if (diagnostico.gabaritou || diagnostico.gaps_detectados.length === 0) {
        const prefixoNome = options.nomeAluno?.trim()
            ? `Parabéns, ${options.nomeAluno.trim()}!`
            : 'Parabéns pelo desempenho impecável!';
        return {
            diagnostico_geral: `${prefixoNome} Você acertou 100% da prova diagnóstica (${diagnostico.total_acertos}/${diagnostico.total_questoes} questões) e demonstrou domínio sólido em Frações e Proporção, Equação de 1º Grau e Porcentagem e Regra de Três. Nenhuma subturma de reforço foi necessária — você está pronto(a) para avançar para desafios de aprofundamento!`,
            planos_de_estudo: [],
            modo_avancado: true,
            desafios_avancados: nivelamento_schema_1.DESAFIOS_AVANCADOS_PADRAO,
            modelo_utilizado: `${model} (sem chamada externa — 100% dominado)`,
            gerado_em: geradoEm,
        };
    }
    const prompt = (0, nivelamento_schema_1.construirPromptTrilhaPorGaps)(diagnostico, options.nomeAluno);
    const input = {
        model,
        prompt,
        systemInstruction: nivelamento_schema_1.SYSTEM_INSTRUCTION_NIVELAMENTO,
        responseSchema: nivelamento_schema_1.TRILHA_PERSONALIZADA_SCHEMA,
        temperature: options.temperature ?? 0.3,
        maxOutputTokens: options.maxOutputTokens ?? 6144,
    };
    let rawJson;
    if (options.generateRawJson) {
        rawJson = await options.generateRawJson(input);
    }
    else {
        const apiKey = options.apiKey || process.env.GEMINI_API_KEY || '';
        if (!apiKey) {
            throw new Error('GEMINI_API_KEY não configurada. Defina GEMINI_API_KEY no arquivo backend/.env para gerar a trilha personalizada com o Gemini.');
        }
        rawJson = await gerarJsonComGeminiSdk(apiKey, input);
    }
    let parsedUnknown;
    try {
        parsedUnknown = JSON.parse(rawJson);
    }
    catch (error) {
        throw new Error(`Falha ao interpretar JSON estruturado retornado pelo Gemini: ${error instanceof Error ? error.message : 'JSON inválido'}`);
    }
    const validado = (0, nivelamento_schema_1.validarRespostaTrilhaGemini)(parsedUnknown);
    return {
        diagnostico_geral: validado.diagnostico_geral,
        planos_de_estudo: validado.planos_de_estudo,
        modo_avancado: false,
        desafios_avancados: [],
        modelo_utilizado: model,
        gerado_em: geradoEm,
    };
}
//# sourceMappingURL=nivelamento.gemini.js.map