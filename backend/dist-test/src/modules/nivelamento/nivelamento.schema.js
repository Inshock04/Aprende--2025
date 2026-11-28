"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DESAFIOS_AVANCADOS_PADRAO = exports.TRILHA_PERSONALIZADA_SCHEMA = exports.SYSTEM_INSTRUCTION_NIVELAMENTO = void 0;
exports.construirPromptTrilhaPorGaps = construirPromptTrilhaPorGaps;
exports.validarRespostaTrilhaGemini = validarRespostaTrilhaGemini;
const genai_1 = require("@google/genai");
exports.SYSTEM_INSTRUCTION_NIVELAMENTO = [
    'Você é um tutor pedagógico especialista em Matemática Básica e Lógica da plataforma Aprende+.',
    'Seu papel é ajudar alunos do ensino fundamental II e médio a superar lacunas específicas de aprendizagem com clareza, acolhimento e exemplos práticos do cotidiano.',
    'Regras obrigatórias:',
    '- Escreva sempre em português do Brasil claro, humano e direto, evitando jargão acadêmico excessivo.',
    '- Gere exatamente 1 plano de estudo para cada tópico de gap informado no prompt — nunca crie planos para tópicos já dominados.',
    '- Para cada plano de estudo, crie exatamente 2 questões de múltipla escolha inéditas e matematicamente verificadas, com exatamente 4 alternativas ("a", "b", "c", "d") e uma única resposta correta.',
    '- O campo resposta_correta deve corresponder exatamente ao id ("a", "b", "c" ou "d") da alternativa correta.',
].join('\n');
exports.TRILHA_PERSONALIZADA_SCHEMA = {
    type: genai_1.Type.OBJECT,
    properties: {
        diagnostico_geral: {
            type: genai_1.Type.STRING,
            description: 'Feedback acolhedor, encorajador e direto analisando o desempenho geral do aluno na prova diagnóstica.',
        },
        planos_de_estudo: {
            type: genai_1.Type.ARRAY,
            description: 'Exatamente 1 plano de estudo personalizado para cada tópico onde o aluno apresentou erro.',
            items: {
                type: genai_1.Type.OBJECT,
                properties: {
                    topico: {
                        type: genai_1.Type.STRING,
                        description: 'Nome exato do tópico de gap detectado.',
                    },
                    nivel_urgencia: {
                        type: genai_1.Type.STRING,
                        description: 'Classificação de urgência baseada nos erros (ex: "Alta — Gap Crítico" ou "Média — Atenção").',
                    },
                    explicacao_didatica: {
                        type: genai_1.Type.STRING,
                        description: 'Explicação clara e passo a passo focada diretamente no erro cometido, em linguagem acessível.',
                    },
                    exemplo_resolvido: {
                        type: genai_1.Type.STRING,
                        description: 'Um exemplo prático do cotidiano resolvido passo a passo e comentado.',
                    },
                    questoes_reforco: {
                        type: genai_1.Type.ARRAY,
                        description: 'Exatamente 2 novas questões inéditas de múltipla escolha sobre este gap específico.',
                        items: {
                            type: genai_1.Type.OBJECT,
                            properties: {
                                enunciado: {
                                    type: genai_1.Type.STRING,
                                    description: 'Enunciado completo e objetivo da questão.',
                                },
                                alternativas: {
                                    type: genai_1.Type.ARRAY,
                                    description: 'Exatamente 4 alternativas identificadas de a até d.',
                                    items: {
                                        type: genai_1.Type.OBJECT,
                                        properties: {
                                            id: {
                                                type: genai_1.Type.STRING,
                                                enum: ['a', 'b', 'c', 'd'],
                                            },
                                            texto: {
                                                type: genai_1.Type.STRING,
                                            },
                                        },
                                        required: ['id', 'texto'],
                                    },
                                },
                                resposta_correta: {
                                    type: genai_1.Type.STRING,
                                    enum: ['a', 'b', 'c', 'd'],
                                    description: 'ID da alternativa correta ("a", "b", "c" ou "d").',
                                },
                                comentario_resolucao: {
                                    type: genai_1.Type.STRING,
                                    description: 'Passo a passo curto explicando por que a alternativa correta resolve a questão.',
                                },
                            },
                            required: [
                                'enunciado',
                                'alternativas',
                                'resposta_correta',
                                'comentario_resolucao',
                            ],
                        },
                    },
                },
                required: [
                    'topico',
                    'nivel_urgencia',
                    'explicacao_didatica',
                    'exemplo_resolvido',
                    'questoes_reforco',
                ],
            },
        },
    },
    required: ['diagnostico_geral', 'planos_de_estudo'],
};
exports.DESAFIOS_AVANCADOS_PADRAO = [
    {
        titulo: 'Sistemas de Equações Lineares na Prática',
        tema: 'Álgebra Aplicada',
        descricao: 'Resolva problemas com duas incógnitas simultâneas usando substituição e escalonamento em cenários reais de orçamento e produção.',
        objetivo: 'Avançar de equações de 1º grau para modelagem com múltiplas variáveis.',
    },
    {
        titulo: 'Porcentagens Sucessivas e Juros Compostos',
        tema: 'Matemática Financeira',
        descricao: 'Compare descontos acumulados, aumentos percentuais consecutivos e crescimento exponencial em investimentos de curto e longo prazo.',
        objetivo: 'Aprofundar o raciocínio proporcional e evitar armadilhas clássicas de porcentagem.',
    },
    {
        titulo: 'Proporcionalidade Composta e Desafios Olímpicos',
        tema: 'Lógica e OBMEP',
        descricao: 'Enfrente problemas com grandezas direta e inversamente proporcionais combinadas, inspirados em questões de nível 2 e 3 da OBMEP.',
        objetivo: 'Desenvolver pensamento estratégico e resolução de problemas não rotineiros.',
    },
];
function construirPromptTrilhaPorGaps(diagnostico, nomeAluno) {
    const saudacaoContexto = nomeAluno?.trim()
        ? `Aluno(a): ${nomeAluno.trim()}`
        : 'Aluno(a): Estudante da plataforma Aprende+';
    const topicosDominados = diagnostico.analise_por_topico
        .filter((item) => item.total_erros === 0)
        .map((item) => item.topico_gap);
    const resumoGaps = diagnostico.gaps_detectados.map((gap, index) => {
        const urgencia = gap.total_erros >= 2 ? 'Alta (Gap Crítico)' : 'Média (Atenção)';
        const errosDetalhados = gap.questoes_erradas
            .map((erro, idxErro) => `    ${idxErro + 1}. Enunciado: "${erro.enunciado}"\n` +
            `       - Resposta marcada pelo aluno: ${erro.resposta_usuario ?? 'em branco'}\n` +
            `       - Gabarito correto: ${erro.alternativa_correta}\n` +
            `       - Conceito avaliado: ${erro.explicacao_base}`)
            .join('\n');
        return [
            `Gap ${index + 1}: ${gap.topico_gap}`,
            `  - Criticidade: ${gap.criticidade}`,
            `  - Nível de urgência sugerido: ${urgencia}`,
            `  - Erros neste tópico: ${gap.total_erros} de ${gap.total_questoes}`,
            '  - Questões erradas:',
            errosDetalhados,
        ].join('\n');
    });
    return [
        'Gere uma trilha de estudos personalizada em JSON com base EXCLUSIVA nos gaps detectados abaixo.',
        '',
        saudacaoContexto,
        `Prova: ${diagnostico.titulo_prova}`,
        `Desempenho geral: ${diagnostico.total_acertos}/${diagnostico.total_questoes} acertos (${diagnostico.percentual_acerto}%).`,
        topicosDominados.length > 0
            ? `Tópicos já dominados (NÃO incluir em planos_de_estudo, apenas reconheça positivamente no diagnostico_geral): ${topicosDominados.join(', ')}.`
            : 'Nenhum tópico foi 100% dominado ainda — incentive o aluno com foco passo a passo.',
        '',
        'GAPS DETECTADOS PARA CRIAR PLANOS DE ESTUDO (enviar apenas estes tópicos):',
        ...resumoGaps,
        '',
        'Instruções obrigatórias de saída:',
        `- Retorne exatamente ${diagnostico.gaps_detectados.length} item(ns) em "planos_de_estudo", seguindo exatamente os tópicos de gap listados acima.`,
        '- Em cada plano, escreva "explicacao_didatica" passo a passo e sem jargões pesados.',
        '- Em cada plano, escreva "exemplo_resolvido" com um cenário prático totalmente comentado.',
        '- Em cada plano, inclua exatamente 2 objetos em "questoes_reforco", inéditos (diferentes da prova diagnóstica), com 4 alternativas ("a", "b", "c", "d"), "resposta_correta" verificada e "comentario_resolucao".',
    ].join('\n');
}
function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function isAlternativaId(value) {
    return value === 'a' || value === 'b' || value === 'c' || value === 'd';
}
function validarAlternativas(raw) {
    if (!Array.isArray(raw) || raw.length === 0) {
        throw new Error('Questão de reforço retornada sem alternativas válidas.');
    }
    return raw.map((item, idx) => {
        if (!isRecord(item) || typeof item.texto !== 'string') {
            throw new Error(`Alternativa inválida na posição ${idx}.`);
        }
        const idNormalizado = typeof item.id === 'string' ? item.id.trim().toLowerCase() : '';
        const fallbackIds = ['a', 'b', 'c', 'd'];
        const idFinal = isAlternativaId(idNormalizado)
            ? idNormalizado
            : (fallbackIds[idx] ?? 'a');
        return {
            id: idFinal,
            texto: item.texto.trim(),
        };
    });
}
function validarQuestoesReforco(raw) {
    if (!Array.isArray(raw) || raw.length === 0) {
        throw new Error('Plano de estudo retornado sem questões de reforço.');
    }
    return raw.map((item, idx) => {
        if (!isRecord(item) ||
            typeof item.enunciado !== 'string' ||
            typeof item.comentario_resolucao !== 'string') {
            throw new Error(`Questão de reforço inválida na posição ${idx}.`);
        }
        const respostaNormalizada = typeof item.resposta_correta === 'string'
            ? item.resposta_correta.trim().toLowerCase()
            : '';
        if (!isAlternativaId(respostaNormalizada)) {
            throw new Error(`Resposta correta inválida ("${String(item.resposta_correta)}") na questão de reforço ${idx + 1}.`);
        }
        return {
            enunciado: item.enunciado.trim(),
            alternativas: validarAlternativas(item.alternativas),
            resposta_correta: respostaNormalizada,
            comentario_resolucao: item.comentario_resolucao.trim(),
        };
    });
}
function validarRespostaTrilhaGemini(raw) {
    if (!isRecord(raw)) {
        throw new Error('Resposta estruturada do Gemini não é um objeto JSON.');
    }
    if (typeof raw.diagnostico_geral !== 'string' ||
        !raw.diagnostico_geral.trim()) {
        throw new Error('Campo "diagnostico_geral" ausente ou vazio na resposta do Gemini.');
    }
    if (!Array.isArray(raw.planos_de_estudo)) {
        throw new Error('Campo "planos_de_estudo" ausente na resposta do Gemini.');
    }
    const planos = raw.planos_de_estudo.map((item, idx) => {
        if (!isRecord(item) ||
            typeof item.topico !== 'string' ||
            typeof item.nivel_urgencia !== 'string' ||
            typeof item.explicacao_didatica !== 'string' ||
            typeof item.exemplo_resolvido !== 'string') {
            throw new Error(`Plano de estudo inválido na posição ${idx}.`);
        }
        return {
            topico: item.topico.trim(),
            nivel_urgencia: item.nivel_urgencia.trim(),
            explicacao_didatica: item.explicacao_didatica.trim(),
            exemplo_resolvido: item.exemplo_resolvido.trim(),
            questoes_reforco: validarQuestoesReforco(item.questoes_reforco),
        };
    });
    return {
        diagnostico_geral: raw.diagnostico_geral.trim(),
        planos_de_estudo: planos,
    };
}
//# sourceMappingURL=nivelamento.schema.js.map