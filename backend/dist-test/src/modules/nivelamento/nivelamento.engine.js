"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.classificarCriticidadePorErros = classificarCriticidadePorErros;
exports.avaliarProvaNivelamento = avaliarProvaNivelamento;
const nivelamento_seed_1 = require("./nivelamento.seed");
function normalizarRespostas(respostasUsuario) {
    const mapa = new Map();
    if (Array.isArray(respostasUsuario)) {
        for (const item of respostasUsuario) {
            const respostaLimpa = typeof item.alternativa_selecionada === 'string'
                ? item.alternativa_selecionada.trim().toLowerCase()
                : null;
            mapa.set(item.questao_id, respostaLimpa || null);
        }
        return mapa;
    }
    for (const [questaoId, valor] of Object.entries(respostasUsuario)) {
        const respostaLimpa = typeof valor === 'string' ? valor.trim().toLowerCase() : null;
        mapa.set(questaoId, respostaLimpa || null);
    }
    return mapa;
}
function classificarCriticidadePorErros(totalErros) {
    if (totalErros <= 0) {
        return 'Dominado';
    }
    if (totalErros === 1) {
        return 'Atenção (Criticidade Média)';
    }
    return 'Gap Crítico (Criticidade Alta)';
}
function gerarSlugTopico(topico) {
    return topico
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}
function gerarCodigoSubturma(topico) {
    const siglas = {
        'Frações e Proporção': 'FRAC',
        'Equação de 1º Grau': 'EQ1G',
        'Porcentagem e Regra de Três': 'PORC',
    };
    return `REF-${siglas[topico]}-AUTO`;
}
function simularSubturmaParaGap(analise) {
    if (analise.total_erros <= 0 || analise.criticidade === 'Dominado') {
        return null;
    }
    const nivelUrgencia = analise.total_erros >= 2 ? 'Alta' : 'Média';
    return {
        id: `subturma-auto-${gerarSlugTopico(analise.topico_gap)}`,
        nome: `Subturma Automática: Reforço em ${analise.topico_gap}`,
        topico_gap: analise.topico_gap,
        total_erros: analise.total_erros,
        criticidade: analise.criticidade,
        nivel_urgencia: nivelUrgencia,
        codigo_acesso_simulado: gerarCodigoSubturma(analise.topico_gap),
        motivo_criacao: analise.total_erros >= 2
            ? `Aluno errou ${analise.total_erros} de ${analise.total_questoes} questões em "${analise.topico_gap}" — alocado automaticamente para reforço prioritário.`
            : `Aluno errou ${analise.total_erros} de ${analise.total_questoes} questões em "${analise.topico_gap}" — alocado automaticamente para revisão guiada.`,
        criada_automaticamente: true,
        simulada: true,
    };
}
function avaliarProvaNivelamento(respostasUsuario, questoes = nivelamento_seed_1.PROVA_NIVELAMENTO_MATEMATICA) {
    const respostasNormalizadas = normalizarRespostas(respostasUsuario);
    const detalhamentoQuestoes = questoes.map((questao) => {
        const respostaUsuario = respostasNormalizadas.get(questao.id) ?? null;
        const acertou = respostaUsuario === questao.alternativa_correta;
        return {
            questao_id: questao.id,
            topico_gap: questao.topico_gap,
            enunciado: questao.enunciado,
            resposta_usuario: respostaUsuario,
            alternativa_correta: questao.alternativa_correta,
            acertou,
            explicacao_base: questao.explicacao_base,
        };
    });
    const analisePorTopico = nivelamento_seed_1.TOPICOS_NIVELAMENTO_ORDEM.map((topico) => {
        const questoesDoTopico = detalhamentoQuestoes.filter((item) => item.topico_gap === topico);
        const questoesErradas = questoesDoTopico.filter((item) => !item.acertou);
        const totalQuestoes = questoesDoTopico.length;
        const totalErros = questoesErradas.length;
        const totalAcertos = totalQuestoes - totalErros;
        return {
            topico_gap: topico,
            total_questoes: totalQuestoes,
            total_acertos: totalAcertos,
            total_erros: totalErros,
            criticidade: classificarCriticidadePorErros(totalErros),
            questoes_erradas: questoesErradas,
        };
    });
    const gapsDetectados = analisePorTopico
        .filter((analise) => analise.total_erros > 0)
        .sort((a, b) => b.total_erros - a.total_erros);
    const subturmasSimuladas = gapsDetectados
        .map(simularSubturmaParaGap)
        .filter((subturma) => subturma !== null);
    const totalQuestoes = detalhamentoQuestoes.length;
    const totalAcertos = detalhamentoQuestoes.filter((q) => q.acertou).length;
    const totalErros = totalQuestoes - totalAcertos;
    const percentualAcerto = totalQuestoes > 0
        ? Math.round((totalAcertos / totalQuestoes) * 1000) / 10
        : 0;
    return {
        prova_id: nivelamento_seed_1.PROVA_NIVELAMENTO_ID,
        titulo_prova: nivelamento_seed_1.PROVA_NIVELAMENTO_TITULO,
        avaliado_em: new Date().toISOString(),
        total_questoes: totalQuestoes,
        total_acertos: totalAcertos,
        total_erros: totalErros,
        percentual_acerto: percentualAcerto,
        gabaritou: totalErros === 0 && totalQuestoes > 0,
        analise_por_topico: analisePorTopico,
        gaps_detectados: gapsDetectados,
        subturmas_simuladas: subturmasSimuladas,
        detalhamento_questoes: detalhamentoQuestoes,
    };
}
//# sourceMappingURL=nivelamento.engine.js.map