export type NivelCriticidade = 'baixo' | 'medio' | 'alto';

export interface TurmaAlunoRow {
  aluno_id: string;
  criado_em: string;
}

export interface TurmaSubturmaRow {
  id: string;
  professor_id: string;
  nome: string;
  disciplina: string;
  codigo_acesso: string;
  turma_pai_id: string;
  topico_gap_vinculado: string | null;
  codigo_habilidade_vinculada: string | null;
  criado_em: string;
  atualizado_em: string;
  turma_alunos: TurmaAlunoRow[] | null;
}

export interface AlunoGapRow {
  aluno_id: string;
  turma_id: string;
  topico_gap: string;
  codigo_habilidade: string;
  total_erros: number;
  nivel_criticidade: NivelCriticidade;
}

export interface AlunoPerfilLookup {
  id: string;
  nome: string;
  avatarUrl?: string | null;
}

export interface AlunoAgrupadoResumo {
  id: string;
  nome: string;
  iniciais: string;
  avatarUrl: string | null;
  matriculadoEm: string;
}

export interface DistribuicaoCriticidade {
  baixo: number;
  medio: number;
  alto: number;
}

export interface ResumoCriticidadeGap {
  nivelMedio: NivelCriticidade;
  pontuacaoMedia: number;
  mediaErros: number;
  totalErrosAcumulados: number;
  distribuicao: DistribuicaoCriticidade;
}

export interface SubturmaAutomatica {
  id: string;
  turmaPaiId: string;
  professorId: string;
  nome: string;
  disciplina: string;
  codigoAcesso: string;
  topicoGap: string;
  codigoHabilidade: string;
  criadoEm: string;
  atualizadoEm: string;
  totalAlunos: number;
  alunosAgrupados: AlunoAgrupadoResumo[];
  criticidade: ResumoCriticidadeGap;
}

export interface GerarAtividadeIAPayload {
  subturmaId: string;
  turmaPaiId: string;
  subturmaNome: string;
  disciplina: string;
  topicoGap: string;
  codigoHabilidade: string;
  totalAlunos: number;
  alunoIds: string[];
  criticidadeMedia: NivelCriticidade;
}
