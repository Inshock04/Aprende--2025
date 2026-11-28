// ============================================================================
// MODELAGEM DE DADOS — DIÁRIO DE CLASSE DIGITAL (CHAMADA + PLANO + REGRAS P3)
// Compatível com LDB (mínimo 75% de frequência) e plano 100% manual docente
// ============================================================================

export type PeriodoLetivo = '1B' | '2B' | 'SEMESTRE';

export type PeriodoAula = '1B' | '2B';

export type StatusFrequencia = 'P' | 'F' | 'FJ';

export type StatusAula = 'LANCADA' | 'PENDENTE' | 'FUTURA';

export type TipoAula = 'REGULAR' | 'EXTRA_REPOSICAO';

export type RegraCalculoPlano = 'media_ponderada' | 'media_aritmetica' | 'soma_pontos';

export type TagProvaBase = 'P1' | 'P2';

export type RegraP3 = 'sem_p3' | 'substitui_menor_p1_p2' | 'exame_final';

export type SituacaoFinalAluno =
  | 'REPROVADO_FALTA'
  | 'APROVADO'
  | 'EM_EXAME_P3'
  | 'REPROVADO_NOTA'
  | 'PENDENTE';

export interface Disciplina {
  id: string;
  anoSemestre: string; // Ex.: '2026 / 1º Semestre'
  nome: string;
  turmaCodigo: string;
  labelCompleto: string; // Ex.: 'Engenharia de Software - Turma A'
  turno: 'Manhã' | 'Tarde' | 'Noite' | 'Integral';
  professorNome: string;
  cargaHoraria: number;
}

export interface Aluno {
  id: string;
  disciplinaId: string;
  numeroChamada: number;
  nomeCompleto: string;
  matricula: string;
  ativo: boolean;
}

export interface GradeHoraria {
  id: string;
  disciplinaId: string;
  /** 1 = Segunda-feira ... 6 = Sábado */
  diaSemana: 1 | 2 | 3 | 4 | 5 | 6;
  /** Ordem da aula no turno (1ª, 2ª, 3ª, 4ª...) */
  numeroAula: number;
  horarioInicio: string; // HH:MM
  horarioFim: string; // HH:MM
}

export interface AulaChamada {
  id: string;
  disciplinaId: string;
  periodo: PeriodoAula;
  data: string; // YYYY-MM-DD
  numeroAula: number;
  horarioInicio: string;
  horarioFim: string;
  tipo: TipoAula;
  status: StatusAula;
  conteudoMinistrado: string;
  justificativaExtra?: string;
  lancadoEm?: string;
}

export interface FrequenciaRegistro {
  id: string;
  aulaChamadaId: string;
  alunoId: string;
  status: StatusFrequencia;
  observacaoJustificativa?: string;
}

export interface PlanoAvaliativoConfig {
  id: string;
  disciplinaId: string;
  periodo: PeriodoLetivo;
  regraCalculo: RegraCalculoPlano;
  criterioTextoLivre: string;
  regraP3: RegraP3;
  permitirP3Aprovados: boolean;
  limitarPosExameMediaCorte: boolean;
  notaMinimaAprovacao: number;
  ultimaAlteracaoEm?: string;
}

export interface PlanoAvaliacaoItem {
  id: string;
  disciplinaId: string;
  periodo: PeriodoLetivo;
  sigla: string;
  nomeDescricao: string;
  dataPrevista: string; // YYYY-MM-DD
  peso: number;
  valorMaximo: number;
  /** Tag opcional vinculando à regra P3 Substitutiva (Regra A) */
  tagProvaBase?: TagProvaBase | null;
  ordem: number;
}

export interface NotaAluno {
  id: string;
  avaliacaoItemId: string;
  alunoId: string;
  nota: number | null;
  observacao?: string;
}

export interface NotaSubstitutivaAluno {
  id: string;
  disciplinaId: string;
  periodo: PeriodoLetivo;
  alunoId: string;
  nota: number | null;
  observacao?: string;
}

export interface ResumoFrequenciaAluno {
  totalAulasLancadas: number;
  totalPresencas: number;
  totalFaltas: number;
  totalFaltasJustificadas: number;
  percentualFrequencia: number;
  /** < 75% (Reprovado por Falta LDB) */
  emRiscoLDB: boolean;
  /** >= 75% e < 80% (Alerta preventivo) */
  proximoLimite: boolean;
}

export interface ResumoNotasAluno {
  mediaParcial: number | null;
  mediaFinal: number | null;
  p3HabilitadaParaAluno: boolean;
  motivoP3Desabilitada?: 'SEM_P3' | 'REPROVADO_FALTA' | 'JA_APROVADO';
  itemSubstituidoPorP3Id: string | null;
  p3DescartadaPorNaoPrejuizo: boolean;
  tetoPosExameAplicado: boolean;
  situacaoFinal: SituacaoFinalAluno;
}

export interface DiarioClasseState {
  disciplinas: Disciplina[];
  alunos: Aluno[];
  gradeHoraria: GradeHoraria[];
  aulasChamada: AulaChamada[];
  frequenciaRegistros: FrequenciaRegistro[];
  planosConfig: PlanoAvaliativoConfig[];
  planoItens: PlanoAvaliacaoItem[];
  notasAluno: NotaAluno[];
  notasSubstitutiva: NotaSubstitutivaAluno[];
}
