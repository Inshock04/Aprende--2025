"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DESAFIOS_AVANCADOS_COMPACTOS = exports.PLANO_ESTUDO_CARDS_SCHEMA = exports.SYSTEM_INSTRUCTION_DIAGNOSTICO_MOBILE = exports.LIMITES_MOBILE_PLANO = void 0;
exports.truncarTextoLimpo = truncarTextoLimpo;
exports.montarPromptCompactoPorGaps = montarPromptCompactoPorGaps;
exports.sanitizarPlanoParaMobile = sanitizarPlanoParaMobile;
const genai_1 = require("@google/genai");
exports.LIMITES_MOBILE_PLANO = {
    RESUMO_MAX_CHARS: 220,
    TOPICO_MAX_CHARS: 65,
    MAX_PARAGRAFOS_EXPLICACAO: 3,
    PARAGRAFO_MAX_CHARS: 210,
    EXEMPLO_TITULO_MAX_CHARS: 80,
    EXEMPLO_MAX_PASSOS: 3,
    EXEMPLO_PASSO_MAX_CHARS: 140,
    EXEMPLO_CONCLUSAO_MAX_CHARS: 140,
    QUESTOES_POR_GAP: 2,
    ENUNCIADO_MAX_CHARS: 220,
    ALTERNATIVA_MAX_CHARS: 80,
    COMENTARIO_MAX_CHARS: 180,
};
exports.SYSTEM_INSTRUCTION_DIAGNOSTICO_MOBILE = [
    'Você é o tutor pedagógico de alta performance da plataforma Aprende+.',
    'Gere conteúdo ultra-objetivo e estruturado em blocos curtos pensados para leitura rápida no celular (mobile-first).',
    'Regras rígidas de concisão (Anti-Excesso de Informação):',
    `- resumoCurto: máximo ${exports.LIMITES_MOBILE_PLANO.RESUMO_MAX_CHARS} caracteres, acolhedor e direto.`,
    `- explicacaoParagrafos: exatamente 2 ou 3 parágrafos curtos (máximo ${exports.LIMITES_MOBILE_PLANO.PARAGRAFO_MAX_CHARS} caracteres cada), sem jargão acadêmico pesado.`,
    `- exemploPratico: 1 exemplo objetivo do cotidiano com até ${exports.LIMITES_MOBILE_PLANO.EXEMPLO_MAX_PASSOS} passos curtos e 1 conclusão direta.`,
    '- questoesReforco: exatamente 2 questões inéditas de múltipla escolha por gap, cada uma com 4 alternativas curtas (a, b, c, d), respostaCorreta verificada e comentarioCurto objetivo.',
    '- Nunca gere cards para tópicos que não estejam na lista de gaps recebida.',
    '- Não use emojis.',
].join('\n');
exports.PLANO_ESTUDO_CARDS_SCHEMA = {
    type: genai_1.Type.OBJECT,
    properties: {
        resumoCurto: {
            type: genai_1.Type.STRING,
            description: `Feedback direto e acolhedor em até ${exports.LIMITES_MOBILE_PLANO.RESUMO_MAX_CHARS} caracteres.`,
        },
        cards: {
            type: genai_1.Type.ARRAY,
            description: 'Exatamente 1 card compacto para cada gap de aprendizagem informado.',
            items: {
                type: genai_1.Type.OBJECT,
                properties: {
                    topico: {
                        type: genai_1.Type.STRING,
                        description: 'Nome exato do tópico do gap.',
                    },
                    urgencia: {
                        type: genai_1.Type.STRING,
                        enum: ['ALTA', 'MEDIA'],
                        description: 'Urgência do reforço.',
                    },
                    explicacaoParagrafos: {
                        type: genai_1.Type.ARRAY,
                        description: `Entre 2 e ${exports.LIMITES_MOBILE_PLANO.MAX_PARAGRAFOS_EXPLICACAO} parágrafos curtos (até ${exports.LIMITES_MOBILE_PLANO.PARAGRAFO_MAX_CHARS} chars cada).`,
                        items: { type: genai_1.Type.STRING },
                    },
                    exemploPratico: {
                        type: genai_1.Type.OBJECT,
                        description: '1 exemplo prático objetivo em até 3 passos curtos.',
                        properties: {
                            titulo: { type: genai_1.Type.STRING },
                            passos: {
                                type: genai_1.Type.ARRAY,
                                items: { type: genai_1.Type.STRING },
                            },
                            conclusao: { type: genai_1.Type.STRING },
                        },
                        required: ['titulo', 'passos', 'conclusao'],
                    },
                    questoesReforco: {
                        type: genai_1.Type.ARRAY,
                        description: 'Exatamente 2 novas questões inéditas de múltipla escolha.',
                        items: {
                            type: genai_1.Type.OBJECT,
                            properties: {
                                enunciado: { type: genai_1.Type.STRING },
                                alternativas: {
                                    type: genai_1.Type.ARRAY,
                                    items: {
                                        type: genai_1.Type.OBJECT,
                                        properties: {
                                            id: {
                                                type: genai_1.Type.STRING,
                                                enum: ['a', 'b', 'c', 'd'],
                                            },
                                            texto: { type: genai_1.Type.STRING },
                                        },
                                        required: ['id', 'texto'],
                                    },
                                },
                                respostaCorreta: {
                                    type: genai_1.Type.STRING,
                                    enum: ['a', 'b', 'c', 'd'],
                                },
                                comentarioCurto: { type: genai_1.Type.STRING },
                            },
                            required: [
                                'enunciado',
                                'alternativas',
                                'respostaCorreta',
                                'comentarioCurto',
                            ],
                        },
                    },
                },
                required: [
                    'topico',
                    'urgencia',
                    'explicacaoParagrafos',
                    'exemploPratico',
                    'questoesReforco',
                ],
            },
        },
    },
    required: ['resumoCurto', 'cards'],
};
exports.DESAFIOS_AVANCADOS_COMPACTOS = [
    {
        titulo: 'Sistemas Lineares Aplicados',
        tema: 'Álgebra',
        descricaoCurta: 'Resolva problemas práticos com duas incógnitas usando substituição e escalonamento.',
    },
    {
        titulo: 'Juros Compostos na Prática',
        tema: 'Financeira',
        descricaoCurta: 'Compare descontos sucessivos e crescimento exponencial em cenários reais.',
    },
];
function truncarTextoLimpo(texto, maxChars) {
    const limpo = texto.replace(/\s+/g, ' ').trim();
    if (limpo.length <= maxChars) {
        return limpo;
    }
    const corte = limpo.slice(0, Math.max(maxChars - 3, 1));
    const ultimoEspaco = corte.lastIndexOf(' ');
    const base = ultimoEspaco > maxChars * 0.6 ? corte.slice(0, ultimoEspaco) : corte;
    return `${base.trimEnd()}...`;
}
function montarPromptCompactoPorGaps(gapsDetectados) {
    const payloadCompacto = gapsDetectados.map((gap) => ({
        topico: gap.topicoGap,
        habilidade: gap.codigoHabilidade,
        erros: `${gap.totalErros}/${gap.totalQuestoes}`,
        urgencia: gap.nivelCriticidade === 'alto' ? 'ALTA' : 'MEDIA',
        amostraErros: gap.questoesErradas.slice(0, 2).map((q) => ({
            enunciado: truncarTextoLimpo(q.enunciadoCurto, 140),
            marcou: q.alternativaEscolhida,
            correta: q.alternativaCorreta,
        })),
    }));
    return [
        'Gere o plano de estudo em cards compactos para mobile usando EXCLUSIVAMENTE os gaps do JSON abaixo.',
        `Quantidade exata de cards exigida: ${gapsDetectados.length}.`,
        'JSON de gaps:',
        JSON.stringify(payloadCompacto),
    ].join('\n');
}
function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function isAlternativaCurtaId(value) {
    return value === 'a' || value === 'b' || value === 'c' || value === 'd';
}
function sanitizarAlternativas(raw) {
    if (!Array.isArray(raw) || raw.length === 0) {
        throw new Error('Questão de reforço sem alternativas válidas.');
    }
    const idsPadrao = ['a', 'b', 'c', 'd'];
    return raw.slice(0, 4).map((item, idx) => {
        if (!isRecord(item) || typeof item.texto !== 'string') {
            throw new Error(`Alternativa inválida no índice ${idx}.`);
        }
        const idNorm = typeof item.id === 'string' ? item.id.trim().toLowerCase() : '';
        const idFinal = isAlternativaCurtaId(idNorm)
            ? idNorm
            : (idsPadrao[idx] ?? 'a');
        return {
            id: idFinal,
            texto: truncarTextoLimpo(item.texto, exports.LIMITES_MOBILE_PLANO.ALTERNATIVA_MAX_CHARS),
        };
    });
}
function sanitizarQuestoesReforco(raw) {
    if (!Array.isArray(raw) || raw.length === 0) {
        throw new Error('Card retornado sem questões de reforço.');
    }
    return raw
        .slice(0, exports.LIMITES_MOBILE_PLANO.QUESTOES_POR_GAP)
        .map((item, idx) => {
        if (!isRecord(item) ||
            typeof item.enunciado !== 'string' ||
            typeof item.comentarioCurto !== 'string') {
            throw new Error(`Questão de reforço inválida no índice ${idx}.`);
        }
        const respNorm = typeof item.respostaCorreta === 'string'
            ? item.respostaCorreta.trim().toLowerCase()
            : '';
        if (!isAlternativaCurtaId(respNorm)) {
            throw new Error(`respostaCorreta inválida na questão de reforço ${idx + 1}.`);
        }
        return {
            enunciado: truncarTextoLimpo(item.enunciado, exports.LIMITES_MOBILE_PLANO.ENUNCIADO_MAX_CHARS),
            alternativas: sanitizarAlternativas(item.alternativas),
            respostaCorreta: respNorm,
            comentarioCurto: truncarTextoLimpo(item.comentarioCurto, exports.LIMITES_MOBILE_PLANO.COMENTARIO_MAX_CHARS),
        };
    });
}
function sanitizarPlanoParaMobile(raw) {
    if (!isRecord(raw)) {
        throw new Error('Resposta do Gemini não é um objeto JSON.');
    }
    if (typeof raw.resumoCurto !== 'string' || !raw.resumoCurto.trim()) {
        throw new Error('Campo "resumoCurto" ausente na resposta do Gemini.');
    }
    if (!Array.isArray(raw.cards)) {
        throw new Error('Campo "cards" ausente na resposta do Gemini.');
    }
    const cards = raw.cards.map((item, idx) => {
        if (!isRecord(item) || typeof item.topico !== 'string') {
            throw new Error(`Card inválido no índice ${idx}.`);
        }
        const urgencia = item.urgencia === 'ALTA' ? 'ALTA' : 'MEDIA';
        const paragrafosRaw = Array.isArray(item.explicacaoParagrafos)
            ? item.explicacaoParagrafos.filter((p) => typeof p === 'string' && p.trim().length > 0)
            : [];
        if (paragrafosRaw.length === 0) {
            throw new Error(`Card ${idx} sem parágrafos de explicação.`);
        }
        const explicacaoParagrafos = paragrafosRaw
            .slice(0, exports.LIMITES_MOBILE_PLANO.MAX_PARAGRAFOS_EXPLICACAO)
            .map((p) => truncarTextoLimpo(p, exports.LIMITES_MOBILE_PLANO.PARAGRAFO_MAX_CHARS));
        if (!isRecord(item.exemploPratico)) {
            throw new Error(`Card ${idx} sem exemploPratico.`);
        }
        const passosRaw = Array.isArray(item.exemploPratico.passos)
            ? item.exemploPratico.passos.filter((s) => typeof s === 'string' && s.trim().length > 0)
            : [];
        const tituloExemplo = typeof item.exemploPratico.titulo === 'string'
            ? item.exemploPratico.titulo
            : 'Exemplo Prático';
        const conclusaoExemplo = typeof item.exemploPratico.conclusao === 'string'
            ? item.exemploPratico.conclusao
            : '';
        return {
            topico: truncarTextoLimpo(item.topico, exports.LIMITES_MOBILE_PLANO.TOPICO_MAX_CHARS),
            urgencia,
            explicacaoParagrafos,
            exemploPratico: {
                titulo: truncarTextoLimpo(tituloExemplo, exports.LIMITES_MOBILE_PLANO.EXEMPLO_TITULO_MAX_CHARS),
                passos: passosRaw
                    .slice(0, exports.LIMITES_MOBILE_PLANO.EXEMPLO_MAX_PASSOS)
                    .map((s) => truncarTextoLimpo(s, exports.LIMITES_MOBILE_PLANO.EXEMPLO_PASSO_MAX_CHARS)),
                conclusao: truncarTextoLimpo(conclusaoExemplo, exports.LIMITES_MOBILE_PLANO.EXEMPLO_CONCLUSAO_MAX_CHARS),
            },
            questoesReforco: sanitizarQuestoesReforco(item.questoesReforco),
        };
    });
    return {
        resumoCurto: truncarTextoLimpo(raw.resumoCurto, exports.LIMITES_MOBILE_PLANO.RESUMO_MAX_CHARS),
        cards,
        modoAvancado: false,
        desafiosAvancados: [],
    };
}
//# sourceMappingURL=diagnostico.schema.js.map