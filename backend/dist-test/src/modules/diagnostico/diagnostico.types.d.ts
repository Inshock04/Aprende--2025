export type NivelCriticidadeBanco = 'baixo' | 'medio' | 'alto';
export type StatusPlanoIaResumo = 'PROCESSANDO' | 'CONCLUIDO';
export type StatusGeracaoPlano = 'GERANDO' | 'PRONTO' | 'ERRO';
export type StatusAprovacaoPlano = 'PENDENTE_APROVACAO' | 'DISPONIVEL';
export type AlternativaCurtaId = 'a' | 'b' | 'c' | 'd';
export interface QuestaoBancoDiagnostico {
    readonly id: string;
    readonly atividade_id: string;
    readonly enunciado: string;
    readonly topico_gap: string;
    readonly codigo_habilidade: string;
    readonly alternativa_correta: string;
    readonly explicacao_base: string | null;
}
export interface QuestaoErradaCompacta {
    readonly questaoId: string;
    readonly enunciadoCurto: string;
    readonly alternativaEscolhida: string;
    readonly alternativaCorreta: string;
}
export interface GapDetectadoCompacto {
    readonly topicoGap: string;
    readonly codigoHabilidade: string;
    readonly totalErros: number;
    readonly totalQuestoes: number;
    readonly nivelCriticidade: NivelCriticidadeBanco;
    readonly questoesErradas: readonly QuestaoErradaCompacta[];
}
export interface SubturmaAlocadaResumo {
    readonly id: string;
    readonly nome: string;
    readonly codigoAcesso: string;
    readonly topicoGap: string;
    readonly codigoHabilidade: string;
    readonly criadaAutomaticamente: boolean;
}
export interface ResumoDesempenhoDiagnostico {
    readonly alunoId: string;
    readonly atividadeId: string;
    readonly acertos: number;
    readonly total: number;
    readonly percentualAcerto: number;
    readonly gapsDetectados: readonly GapDetectadoCompacto[];
    readonly subturmasAlocadas: readonly SubturmaAlocadaResumo[];
    readonly statusPlanoIa: StatusPlanoIaResumo;
    readonly statusAprovacaoEsperado: StatusAprovacaoPlano;
    readonly persistidoNoBanco: boolean;
    readonly tempoProcessamentoMs: number;
}
export interface AlternativaCardCompacta {
    readonly id: AlternativaCurtaId;
    readonly texto: string;
}
export interface QuestaoReforcoCard {
    readonly enunciado: string;
    readonly alternativas: readonly AlternativaCardCompacta[];
    readonly respostaCorreta: AlternativaCurtaId;
    readonly comentarioCurto: string;
}
export interface ExemploPraticoCard {
    readonly titulo: string;
    readonly passos: readonly string[];
    readonly conclusao: string;
}
export interface CardPlanoEstudoGap {
    readonly topico: string;
    readonly urgencia: 'ALTA' | 'MEDIA';
    readonly explicacaoParagrafos: readonly string[];
    readonly exemploPratico: ExemploPraticoCard;
    readonly questoesReforco: readonly QuestaoReforcoCard[];
}
export interface DesafioAvancadoCard {
    readonly titulo: string;
    readonly tema: string;
    readonly descricaoCurta: string;
}
export interface PlanoEstudoCardsPayload {
    readonly resumoCurto: string;
    readonly cards: readonly CardPlanoEstudoGap[];
    readonly modoAvancado: boolean;
    readonly desafiosAvancados: readonly DesafioAvancadoCard[];
}
export interface ConsultaPlanoEstudoResponse {
    readonly alunoId: string;
    readonly atividadeId: string;
    readonly statusGeracao: StatusGeracaoPlano;
    readonly statusAprovacao: StatusAprovacaoPlano;
    readonly modeloIa: string | null;
    readonly erroMensagem: string | null;
    readonly atualizadoEm: string;
    readonly plano: PlanoEstudoCardsPayload | null;
}
