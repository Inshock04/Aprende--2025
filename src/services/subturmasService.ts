import { supabase } from '../lib/supabase';
import type {
  AlunoAgrupadoResumo,
  AlunoGapRow,
  AlunoPerfilLookup,
  DistribuicaoCriticidade,
  NivelCriticidade,
  ResumoCriticidadeGap,
  SubturmaAutomatica,
  TurmaSubturmaRow,
} from '../types/subturmas';

interface PerfilUsuarioRow {
  id: string;
  name: string | null;
  avatar_url?: string | null;
}

const PESO_CRITICIDADE: Record<NivelCriticidade, number> = {
  baixo: 1,
  medio: 2,
  alto: 3,
};

function isNivelCriticidade(value: unknown): value is NivelCriticidade {
  return value === 'baixo' || value === 'medio' || value === 'alto';
}

function extrairIniciais(nome: string, fallbackId: string): string {
  const partes = nome
    .trim()
    .split(/\s+/)
    .filter((parte) => parte.length > 0);

  if (partes.length >= 2) {
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
  }

  if (partes.length === 1 && partes[0].length >= 2) {
    return partes[0].slice(0, 2).toUpperCase();
  }

  const limpo = fallbackId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return limpo.slice(0, 2) || 'AL';
}

function extrairTopicoFallback(nomeSubturma: string): string {
  const match = nomeSubturma.match(/^Reforço:\s*(.+?)\s*\([^)]+\)\s*$/i);
  return match ? match[1].trim() : nomeSubturma.trim();
}

function calcularResumoCriticidade(gaps: ReadonlyArray<AlunoGapRow>): ResumoCriticidadeGap {
  const distribuicao: DistribuicaoCriticidade = {
    baixo: 0,
    medio: 0,
    alto: 0,
  };

  if (gaps.length === 0) {
    return {
      nivelMedio: 'baixo',
      pontuacaoMedia: 1,
      mediaErros: 0,
      totalErrosAcumulados: 0,
      distribuicao,
    };
  }

  let somaPesos = 0;
  let totalErrosAcumulados = 0;

  for (const gap of gaps) {
    const nivel: NivelCriticidade = isNivelCriticidade(gap.nivel_criticidade)
      ? gap.nivel_criticidade
      : 'baixo';
    distribuicao[nivel] += 1;
    somaPesos += PESO_CRITICIDADE[nivel];
    totalErrosAcumulados += Math.max(0, Number(gap.total_erros) || 0);
  }

  const pontuacaoMedia = Number((somaPesos / gaps.length).toFixed(2));
  const mediaErros = Number((totalErrosAcumulados / gaps.length).toFixed(1));

  let nivelMedio: NivelCriticidade = 'baixo';
  if (pontuacaoMedia >= 2.34) {
    nivelMedio = 'alto';
  } else if (pontuacaoMedia >= 1.5) {
    nivelMedio = 'medio';
  }

  return {
    nivelMedio,
    pontuacaoMedia,
    mediaErros,
    totalErrosAcumulados,
    distribuicao,
  };
}

function compararUrgenciaSubturma(a: SubturmaAutomatica, b: SubturmaAutomatica): number {
  const diffPeso =
    PESO_CRITICIDADE[b.criticidade.nivelMedio] - PESO_CRITICIDADE[a.criticidade.nivelMedio];
  if (diffPeso !== 0) return diffPeso;

  const diffPontuacao = b.criticidade.pontuacaoMedia - a.criticidade.pontuacaoMedia;
  if (diffPontuacao !== 0) return diffPontuacao;

  const diffAlunos = b.totalAlunos - a.totalAlunos;
  if (diffAlunos !== 0) return diffAlunos;

  return new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime();
}

async function buscarPerfisAlunosNoBanco(
  alunoIds: ReadonlyArray<string>,
): Promise<Map<string, AlunoPerfilLookup>> {
  const mapa = new Map<string, AlunoPerfilLookup>();
  if (alunoIds.length === 0) return mapa;

  try {
    const { data, error } = await supabase
      .from('users')
      .select('id, name, avatar_url')
      .in('id', [...alunoIds]);

    if (error || !Array.isArray(data)) {
      return mapa;
    }

    for (const row of data as PerfilUsuarioRow[]) {
      if (row.id && row.name) {
        mapa.set(row.id, {
          id: row.id,
          nome: row.name,
          avatarUrl: row.avatar_url ?? null,
        });
      }
    }
  } catch {
    // Fallback silencioso caso a tabela auxiliar public.users não exista neste projeto
  }

  return mapa;
}

/**
 * Busca todas as subturmas criadas automaticamente pelo banco de dados para uma turma-mãe,
 * agregando os alunos matriculados em `turma_alunos` e a criticidade consolidada em `aluno_gaps`.
 */
export async function fetchSubturmasAutomaticas(
  turmaPaiId: string,
  alunosConhecidos?: ReadonlyArray<AlunoPerfilLookup>,
): Promise<SubturmaAutomatica[]> {
  if (!turmaPaiId.trim()) {
    return [];
  }

  // 1. Busca as subturmas filhas (turma_pai_id = turmaPaiId) já com os vínculos de turma_alunos
  const { data: subturmasRaw, error: subturmasError } = await supabase
    .from('turmas')
    .select(
      `
        id,
        professor_id,
        nome,
        disciplina,
        codigo_acesso,
        turma_pai_id,
        topico_gap_vinculado,
        codigo_habilidade_vinculada,
        criado_em,
        atualizado_em,
        turma_alunos (
          aluno_id,
          criado_em
        )
      `,
    )
    .eq('turma_pai_id', turmaPaiId)
    .order('criado_em', { ascending: false });

  if (subturmasError) {
    throw new Error(`Falha ao carregar subturmas automáticas: ${subturmasError.message}`);
  }

  const subturmas = (subturmasRaw ?? []) as unknown as TurmaSubturmaRow[];
  if (subturmas.length === 0) {
    return [];
  }

  // 2. Coleta códigos de habilidade e IDs únicos de alunos para buscas em lote
  const codigosHabilidades = Array.from(
    new Set(
      subturmas
        .map((sub) => sub.codigo_habilidade_vinculada?.trim())
        .filter((codigo): codigo is string => Boolean(codigo)),
    ),
  );

  const alunoIdsUnicos = Array.from(
    new Set(
      subturmas.flatMap((sub) => (sub.turma_alunos ?? []).map((matricula) => matricula.aluno_id)),
    ),
  );

  // 3. Busca os gaps consolidados da turma-mãe filtrados pelas habilidades das subturmas
  let gapsPorHabilidade = new Map<string, AlunoGapRow[]>();
  if (codigosHabilidades.length > 0) {
    const { data: gapsRaw, error: gapsError } = await supabase
      .from('aluno_gaps')
      .select('aluno_id, turma_id, topico_gap, codigo_habilidade, total_erros, nivel_criticidade')
      .eq('turma_id', turmaPaiId)
      .in('codigo_habilidade', codigosHabilidades);

    if (gapsError) {
      throw new Error(`Falha ao carregar resumo de criticidade dos gaps: ${gapsError.message}`);
    }

    const gaps = (gapsRaw ?? []) as AlunoGapRow[];
    gapsPorHabilidade = gaps.reduce((acc, gap) => {
      const lista = acc.get(gap.codigo_habilidade) ?? [];
      lista.push(gap);
      acc.set(gap.codigo_habilidade, lista);
      return acc;
    }, new Map<string, AlunoGapRow[]>());
  }

  // 4. Monta lookup de perfis de alunos (prioriza prop conhecida, complementa via public.users)
  const mapaPerfis = new Map<string, AlunoPerfilLookup>();
  for (const perfil of alunosConhecidos ?? []) {
    mapaPerfis.set(perfil.id, perfil);
  }

  const idsSemPerfil = alunoIdsUnicos.filter((id) => !mapaPerfis.has(id));
  if (idsSemPerfil.length > 0) {
    const perfisBanco = await buscarPerfisAlunosNoBanco(idsSemPerfil);
    for (const [id, perfil] of perfisBanco.entries()) {
      mapaPerfis.set(id, perfil);
    }
  }

  // 5. Consolida o modelo final pronto para renderização nos cards
  const resultado: SubturmaAutomatica[] = subturmas.map((sub) => {
    const matriculas = sub.turma_alunos ?? [];
    const alunosUnicosMap = new Map<string, AlunoAgrupadoResumo>();

    for (const matricula of matriculas) {
      if (alunosUnicosMap.has(matricula.aluno_id)) continue;

      const perfil = mapaPerfis.get(matricula.aluno_id);
      const nome = perfil?.nome?.trim() || `Aluno ${matricula.aluno_id.slice(0, 6).toUpperCase()}`;

      alunosUnicosMap.set(matricula.aluno_id, {
        id: matricula.aluno_id,
        nome,
        iniciais: extrairIniciais(perfil?.nome ?? '', matricula.aluno_id),
        avatarUrl: perfil?.avatarUrl ?? null,
        matriculadoEm: matricula.criado_em,
      });
    }

    const alunosAgrupados = Array.from(alunosUnicosMap.values());
    const codigoHabilidade = sub.codigo_habilidade_vinculada?.trim() || 'SEM-COD';
    const topicoGap = sub.topico_gap_vinculado?.trim() || extrairTopicoFallback(sub.nome);

    // Filtra os gaps pelos alunos efetivamente agrupados na subturma (ou usa todos da habilidade)
    const gapsHabilidade = gapsPorHabilidade.get(codigoHabilidade) ?? [];
    const gapsDaSubturma =
      alunosUnicosMap.size > 0
        ? gapsHabilidade.filter((gap) => alunosUnicosMap.has(gap.aluno_id))
        : gapsHabilidade;

    const criticidade = calcularResumoCriticidade(
      gapsDaSubturma.length > 0 ? gapsDaSubturma : gapsHabilidade,
    );

    return {
      id: sub.id,
      turmaPaiId: sub.turma_pai_id,
      professorId: sub.professor_id,
      nome: sub.nome,
      disciplina: sub.disciplina,
      codigoAcesso: sub.codigo_acesso,
      topicoGap,
      codigoHabilidade,
      criadoEm: sub.criado_em,
      atualizadoEm: sub.atualizado_em,
      totalAlunos: alunosAgrupados.length,
      alunosAgrupados,
      criticidade,
    };
  });

  return resultado.sort(compararUrgenciaSubturma);
}
