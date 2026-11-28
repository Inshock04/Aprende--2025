import { CriticidadeGapLabel, DiagnosticoNivelamento, QuestaoNivelamento, RespostasUsuarioNivelamento } from './nivelamento.types';
export declare function classificarCriticidadePorErros(totalErros: number): CriticidadeGapLabel;
export declare function avaliarProvaNivelamento(respostasUsuario: RespostasUsuarioNivelamento, questoes?: readonly QuestaoNivelamento[]): DiagnosticoNivelamento;
