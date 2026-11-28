export type TopicoGapNivelamento = 'Frações e Proporção' | 'Equação de 1º Grau' | 'Porcentagem e Regra de Três';
export type AlternativaId = 'a' | 'b' | 'c' | 'd';
export type CriticidadeGapLabel = 'Dominado' | 'Atenção (Criticidade Média)' | 'Gap Crítico (Criticidade Alta)';
export type NivelUrgenciaPlano = 'Média' | 'Alta';
export interface AlternativaQuestao {
    readonly id: AlternativaId;
    readonly texto: string;
}
export interface QuestaoNivelamento {
    readonly id: string;
    readonly enunciado: string;
    readonly alternativas: readonly [
        AlternativaQuestao,
        AlternativaQuestao,
        AlternativaQuestao,
        AlternativaQuestao
    ];
    readonly alternativa_correta: AlternativaId;
    readonly topico_gap: TopicoGapNivelamento;
    readonly explicacao_base: string;
}
export type QuestaoNivelamentoPublica = Omit<QuestaoNivelamento, 'alternativa_correta'>;
export interface RespostaUsuarioItem {
    readonly questao_id: string;
    readonly alternativa_selecionada: string | null;
}
export type RespostasUsuarioNivelamento = Readonly<Record<string, string | null | undefined>> | readonly RespostaUsuarioItem[];
export interface DetalheQuestaoAvaliada {
    readonly questao_id: string;
    readonly topico_gap: TopicoGapNivelamento;
    readonly enunciado: string;
    readonly resposta_usuario: string | null;
    readonly alternativa_correta: AlternativaId;
    readonly acertou: boolean;
    readonly explicacao_base: string;
}
export interface AnaliseTopicoGap {
    readonly topico_gap: TopicoGapNivelamento;
    readonly total_questoes: number;
    readonly total_acertos: number;
    readonly total_erros: number;
    readonly criticidade: CriticidadeGapLabel;
    readonly questoes_erradas: readonly DetalheQuestaoAvaliada[];
}
export interface SubturmaAutomaticaSimulada {
    readonly id: string;
    readonly nome: string;
    readonly topico_gap: TopicoGapNivelamento;
    readonly total_erros: number;
    readonly criticidade: Exclude<CriticidadeGapLabel, 'Dominado'>;
    readonly nivel_urgencia: NivelUrgenciaPlano;
    readonly codigo_acesso_simulado: string;
    readonly motivo_criacao: string;
    readonly criada_automaticamente: true;
    readonly simulada: true;
}
export interface DiagnosticoNivelamento {
    readonly prova_id: string;
    readonly titulo_prova: string;
    readonly avaliado_em: string;
    readonly total_questoes: number;
    readonly total_acertos: number;
    readonly total_erros: number;
    readonly percentual_acerto: number;
    readonly gabaritou: boolean;
    readonly analise_por_topico: readonly AnaliseTopicoGap[];
    readonly gaps_detectados: readonly AnaliseTopicoGap[];
    readonly subturmas_simuladas: readonly SubturmaAutomaticaSimulada[];
    readonly detalhamento_questoes: readonly DetalheQuestaoAvaliada[];
}
export interface QuestaoReforco {
    readonly enunciado: string;
    readonly alternativas: readonly AlternativaQuestao[];
    readonly resposta_correta: AlternativaId;
    readonly comentario_resolucao: string;
}
export interface PlanoDeEstudoGap {
    readonly topico: string;
    readonly nivel_urgencia: string;
    readonly explicacao_didatica: string;
    readonly exemplo_resolvido: string;
    readonly questoes_reforco: readonly QuestaoReforco[];
}
export interface DesafioAvancado {
    readonly titulo: string;
    readonly tema: string;
    readonly descricao: string;
    readonly objetivo: string;
}
export interface TrilhaPersonalizadaPorGaps {
    readonly diagnostico_geral: string;
    readonly planos_de_estudo: readonly PlanoDeEstudoGap[];
    readonly modo_avancado: boolean;
    readonly desafios_avancados: readonly DesafioAvancado[];
    readonly modelo_utilizado: string;
    readonly gerado_em: string;
}
export interface ResultadoCompletoNivelamento {
    readonly diagnostico: DiagnosticoNivelamento;
    readonly trilha: TrilhaPersonalizadaPorGaps;
}
