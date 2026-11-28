import { QuestaoNivelamento, QuestaoNivelamentoPublica, TopicoGapNivelamento } from './nivelamento.types';
export declare const PROVA_NIVELAMENTO_ID = "diagnostica-matematica-basica-logica-v1";
export declare const PROVA_NIVELAMENTO_TITULO = "Prova Diagn\u00F3stica de Nivelamento \u2014 Matem\u00E1tica B\u00E1sica e L\u00F3gica";
export declare const TOPICOS_NIVELAMENTO_ORDEM: readonly TopicoGapNivelamento[];
export declare const PROVA_NIVELAMENTO_MATEMATICA: readonly QuestaoNivelamento[];
export declare function obterProvaSemGabarito(): readonly QuestaoNivelamentoPublica[];
