import {
  AulaChamada,
  FrequenciaRegistro,
  GradeHoraria,
  PeriodoAula,
  PeriodoLetivo,
  PlanoAvaliacaoItem,
  PlanoAvaliativoConfig,
  ResumoFrequenciaAluno,
  ResumoNotasAluno,
  SituacaoFinalAluno,
} from '../types/diarioClasse';

export interface PeriodoCalendarioMeta {
  inicio1B: string;
  fim1B: string;
  inicio2B: string;
  fim2B: string;
}

export const CALENDARIO_POR_SEMESTRE: Record<string, PeriodoCalendarioMeta> = {
  '2026 / 1º Semestre': {
    inicio1B: '2026-02-09',
    fim1B: '2026-04-24',
    inicio2B: '2026-04-27',
    fim2B: '2026-06-30',
  },
  '2026 / 2º Semestre': {
    inicio1B: '2026-08-03',
    fim1B: '2026-09-30',
    inicio2B: '2026-10-01',
    fim2B: '2026-12-11',
  },
  '2025 / 2º Semestre': {
    inicio1B: '2025-08-04',
    fim1B: '2025-09-30',
    inicio2B: '2025-10-01',
    fim2B: '2025-12-12',
  },
};

export const FERIADOS_ACADEMICOS = new Set<string>([
  '2026-02-16',
  '2026-02-17',
  '2026-04-03',
  '2026-04-21',
  '2026-05-01',
  '2026-06-04',
  '2026-09-07',
  '2026-10-12',
  '2026-11-02',
  '2026-11-20',
  '2025-09-07',
  '2025-10-12',
  '2025-11-02',
  '2025-11-20',
]);

export const PERIODOS_OPCOES: Array<{ value: PeriodoLetivo; label: string }> = [
  { value: '1B', label: '1º Bimestre' },
  { value: '2B', label: '2º Bimestre' },
  { value: 'SEMESTRE', label: 'Semestre Completo' },
];

const DIAS_SEMANA_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function getPeriodoLabel(periodo: PeriodoLetivo): string {
  return PERIODOS_OPCOES.find((p) => p.value === periodo)?.label ?? periodo;
}

export function getIntervaloPeriodo(
  anoSemestre: string,
  periodo: PeriodoLetivo,
): { inicio: string; fim: string } {
  const cal =
    CALENDARIO_POR_SEMESTRE[anoSemestre] ?? CALENDARIO_POR_SEMESTRE['2026 / 1º Semestre'];
  if (periodo === '1B') return { inicio: cal.inicio1B, fim: cal.fim1B };
  if (periodo === '2B') return { inicio: cal.inicio2B, fim: cal.fim2B };
  return { inicio: cal.inicio1B, fim: cal.fim2B };
}

function parseIsoDateLocal(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function toIsoDateLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Gera automaticamente todas as datas de aula a partir da Grade Horária Semanal,
 * respeitando dias letivos, feriados e horários geminados independentes.
 */
export function gerarAulasDaGrade(
  disciplinaId: string,
  anoSemestre: string,
  periodo: PeriodoAula,
  gradeHoraria: GradeHoraria[],
  dataReferenciaHoje: string,
): AulaChamada[] {
  const { inicio, fim } = getIntervaloPeriodo(anoSemestre, periodo);
  const gradeDisc = gradeHoraria.filter((g) => g.disciplinaId === disciplinaId);
  if (gradeDisc.length === 0) return [];

  const aulas: AulaChamada[] = [];
  const cursor = parseIsoDateLocal(inicio);
  const end = parseIsoDateLocal(fim);

  while (cursor <= end) {
    const iso = toIsoDateLocal(cursor);
    const dayOfWeek = cursor.getDay();

    if (dayOfWeek >= 1 && dayOfWeek <= 6 && !FERIADOS_ACADEMICOS.has(iso)) {
      const slotsDoDia = gradeDisc
        .filter((g) => g.diaSemana === dayOfWeek)
        .sort((a, b) => a.numeroAula - b.numeroAula);

      for (const slot of slotsDoDia) {
        aulas.push({
          id: `aula-${disciplinaId}-${periodo}-${iso}-a${slot.numeroAula}`,
          disciplinaId,
          periodo,
          data: iso,
          numeroAula: slot.numeroAula,
          horarioInicio: slot.horarioInicio,
          horarioFim: slot.horarioFim,
          tipo: 'REGULAR',
          status: iso <= dataReferenciaHoje ? 'PENDENTE' : 'FUTURA',
          conteudoMinistrado: '',
        });
      }
    }

    cursor.setDate(cursor.getDate() + 1);
  }

  return aulas;
}

/**
 * Calcula frequência consolidada do aluno conforme LDB (mínimo de 75%):
 * - Considera aulas lançadas (ou com registro explícito)
 * - FJ (Falta Justificada) não penaliza o percentual mínimo de 75%
 */
export function calcularFrequenciaAluno(
  alunoId: string,
  aulasDoPeriodo: AulaChamada[],
  frequenciaPorAulaAluno: Map<string, FrequenciaRegistro>,
): ResumoFrequenciaAluno {
  let totalAulasLancadas = 0;
  let totalPresencas = 0;
  let totalFaltas = 0;
  let totalFaltasJustificadas = 0;

  for (const aula of aulasDoPeriodo) {
    const item = frequenciaPorAulaAluno.get(`${aula.id}::${alunoId}`);
    if (aula.status !== 'LANCADA' && !item) continue;

    totalAulasLancadas += 1;
    const status = item?.status ?? 'P';
    if (status === 'P') totalPresencas += 1;
    else if (status === 'F') totalFaltas += 1;
    else if (status === 'FJ') totalFaltasJustificadas += 1;
  }

  const percentualFrequencia =
    totalAulasLancadas === 0
      ? 100
      : Number((((totalAulasLancadas - totalFaltas) / totalAulasLancadas) * 100).toFixed(1));

  return {
    totalAulasLancadas,
    totalPresencas,
    totalFaltas,
    totalFaltasJustificadas,
    percentualFrequencia,
    emRiscoLDB: percentualFrequencia < 75,
    proximoLimite: percentualFrequencia >= 75 && percentualFrequencia < 80,
  };
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function clamp10(val: number): number {
  return Math.max(0, Math.min(10, val));
}

function computarNotaBase(
  itensPlano: PlanoAvaliacaoItem[],
  notasMap: Map<string, number | null>,
  regraCalculo: PlanoAvaliativoConfig['regraCalculo'],
): number | null {
  if (itensPlano.length === 0) return null;

  const preenchidos = itensPlano
    .map((item) => ({ item, nota: notasMap.get(item.id) ?? null }))
    .filter((entry): entry is { item: PlanoAvaliacaoItem; nota: number } => entry.nota !== null);

  if (preenchidos.length === 0) return null;

  if (regraCalculo === 'soma_pontos') {
    const soma = preenchidos.reduce((acc, entry) => acc + entry.nota, 0);
    return round1(clamp10(soma));
  }

  if (regraCalculo === 'media_aritmetica') {
    const soma = preenchidos.reduce((acc, entry) => acc + entry.nota, 0);
    return round1(clamp10(soma / preenchidos.length));
  }

  // Média Ponderada (Pesos)
  const somaPesos = preenchidos.reduce(
    (acc, entry) => acc + (entry.item.peso > 0 ? entry.item.peso : 1),
    0,
  );
  if (somaPesos <= 0) return null;
  const somaPonderada = preenchidos.reduce(
    (acc, entry) => acc + entry.nota * (entry.item.peso > 0 ? entry.item.peso : 1),
    0,
  );
  return round1(clamp10(somaPonderada / somaPesos));
}

/**
 * Seleciona os itens elegíveis para substituição pela P3 (Regra A):
 * prioriza tagProvaBase ('P1' | 'P2'); caso nenhuma esteja marcada, faz fallback para sigla 'P1'/'P2'.
 */
export function obterItensProvaBase(itensPlano: PlanoAvaliacaoItem[]): PlanoAvaliacaoItem[] {
  const comTag = itensPlano.filter(
    (i) => i.tagProvaBase === 'P1' || i.tagProvaBase === 'P2',
  );
  if (comTag.length > 0) return comTag;

  return itensPlano.filter((i) => {
    const s = i.sigla.trim().toUpperCase();
    return s === 'P1' || s === 'P2';
  });
}

/**
 * Calcula Média Parcial, aplica regras detalhadas de P3 (Sem P3 / Regra A Substitutiva / Regra B Exame Final)
 * e determina a Situação Final automática respeitando a LDB (75% de frequência).
 */
export function calcularNotasAluno(
  itensPlano: PlanoAvaliacaoItem[],
  notasMap: Map<string, number | null>,
  notaP3: number | null,
  config: PlanoAvaliativoConfig,
  resumoFreq: ResumoFrequenciaAluno,
): ResumoNotasAluno {
  const mediaParcial = computarNotaBase(itensPlano, notasMap, config.regraCalculo);

  let p3HabilitadaParaAluno = false;
  let motivoP3Desabilitada: ResumoNotasAluno['motivoP3Desabilitada'];
  let mediaFinal: number | null = mediaParcial;
  let itemSubstituidoPorP3Id: string | null = null;
  let p3DescartadaPorNaoPrejuizo = false;
  let tetoPosExameAplicado = false;

  if (config.regraP3 === 'sem_p3') {
    p3HabilitadaParaAluno = false;
    motivoP3Desabilitada = 'SEM_P3';
  } else if (config.regraP3 === 'substitui_menor_p1_p2') {
    // Regra A — P3 Substitutiva (substitui menor entre P1 e P2 apenas se P3 > min(P1, P2))
    p3HabilitadaParaAluno = true;

    if (notaP3 !== null) {
      const p3Clamp = clamp10(notaP3);
      const provasBase = obterItensProvaBase(itensPlano);

      if (provasBase.length > 0) {
        let alvoMenor = provasBase[0];
        let menorValor = notasMap.get(alvoMenor.id) ?? 0;

        for (const prova of provasBase) {
          const val = notasMap.get(prova.id) ?? 0;
          if (val < menorValor) {
            menorValor = val;
            alvoMenor = prova;
          }
        }

        if (p3Clamp > menorValor) {
          const copiaNotas = new Map(notasMap);
          copiaNotas.set(alvoMenor.id, Math.min(p3Clamp, alvoMenor.valorMaximo));
          const recalculada = computarNotaBase(itensPlano, copiaNotas, config.regraCalculo);

          if (recalculada !== null && (mediaParcial === null || recalculada >= mediaParcial)) {
            mediaFinal = recalculada;
            itemSubstituidoPorP3Id = alvoMenor.id;
          } else {
            p3DescartadaPorNaoPrejuizo = true;
          }
        } else {
          // Trava de não-prejuízo: P3 menor ou igual à menor nota entre P1 e P2 é descartada
          p3DescartadaPorNaoPrejuizo = true;
        }
      }
    }
  } else {
    // Regra B — P3 como Exame Final
    if (resumoFreq.emRiscoLDB) {
      p3HabilitadaParaAluno = false;
      motivoP3Desabilitada = 'REPROVADO_FALTA';
    } else if (
      mediaParcial !== null &&
      mediaParcial >= config.notaMinimaAprovacao &&
      !config.permitirP3Aprovados
    ) {
      p3HabilitadaParaAluno = false;
      motivoP3Desabilitada = 'JA_APROVADO';
    } else {
      p3HabilitadaParaAluno = true;
      if (notaP3 !== null && mediaParcial !== null) {
        const p3Clamp = clamp10(notaP3);
        const mfBruta = round1((mediaParcial + p3Clamp) / 2);

        if (mfBruta < mediaParcial) {
          p3DescartadaPorNaoPrejuizo = true;
          mediaFinal = mediaParcial;
        } else {
          mediaFinal = mfBruta;
        }

        if (
          config.limitarPosExameMediaCorte &&
          mediaParcial < config.notaMinimaAprovacao &&
          mediaFinal > config.notaMinimaAprovacao
        ) {
          mediaFinal = config.notaMinimaAprovacao;
          tetoPosExameAplicado = true;
        }
      }
    }
  }

  // Situação Final Automática
  let situacaoFinal: SituacaoFinalAluno;
  if (resumoFreq.emRiscoLDB) {
    situacaoFinal = 'REPROVADO_FALTA';
  } else if (mediaFinal === null) {
    situacaoFinal = 'PENDENTE';
  } else if (mediaFinal >= config.notaMinimaAprovacao) {
    situacaoFinal = 'APROVADO';
  } else if (
    config.regraP3 !== 'sem_p3' &&
    mediaParcial !== null &&
    mediaParcial < config.notaMinimaAprovacao &&
    notaP3 === null
  ) {
    situacaoFinal = 'EM_EXAME_P3';
  } else {
    situacaoFinal = 'REPROVADO_NOTA';
  }

  return {
    mediaParcial,
    mediaFinal,
    p3HabilitadaParaAluno,
    motivoP3Desabilitada,
    itemSubstituidoPorP3Id,
    p3DescartadaPorNaoPrejuizo,
    tetoPosExameAplicado,
    situacaoFinal,
  };
}

export function getSituacaoFinalLabel(situacao: SituacaoFinalAluno): string {
  switch (situacao) {
    case 'REPROVADO_FALTA':
      return 'Reprovado por Falta';
    case 'APROVADO':
      return 'Aprovado';
    case 'EM_EXAME_P3':
      return 'Em Exame / P3';
    case 'REPROVADO_NOTA':
      return 'Reprovado por Nota';
    default:
      return 'Pendente';
  }
}

export function parseNotaComMaximo(
  raw: string,
  valorMaximo: number,
): { valor: number | null; erro?: string } {
  const normalized = raw.trim().replace(',', '.');
  if (!normalized) return { valor: null };

  const num = Number(normalized);
  if (Number.isNaN(num)) {
    return { valor: null, erro: 'Digite um valor numérico válido.' };
  }
  if (num < 0) {
    return { valor: null, erro: 'A nota não pode ser negativa.' };
  }
  if (num > valorMaximo) {
    return {
      valor: null,
      erro: `Nota acima do máximo permitido (${valorMaximo.toFixed(1).replace('.', ',')}).`,
    };
  }
  return { valor: Math.round(num * 10) / 10 };
}

export function formatarNota(val: number | null | undefined): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  return val.toFixed(1).replace('.', ',');
}

export function formatarDataCurta(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}`;
}

export function formatarDataCompleta(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatarDiaSemanaCurto(iso: string): string {
  const date = parseIsoDateLocal(iso);
  return DIAS_SEMANA_CURTOS[date.getDay()] ?? '';
}
