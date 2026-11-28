import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  MessageSquarePlus,
  MessageSquareText,
  Save,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react';
import {
  Aluno,
  Disciplina,
  NotaAluno,
  PeriodoLetivo,
  PlanoAvaliacaoItem,
  PlanoAvaliativoConfig,
  ResumoFrequenciaAluno,
  SituacaoFinalAluno,
} from '../../types/diarioClasse';
import {
  calcularNotasAluno,
  formatarDataCurta,
  formatarNota,
  getSituacaoFinalLabel,
  parseNotaComMaximo,
} from '../../utils/diarioClasseCalc';
import PlanoAvaliativoConfigurator from './PlanoAvaliativoConfigurator';
import { LinhaExportacaoDiario } from '../../utils/diarioClasseExport';

interface NotasGridProps {
  disciplina: Disciplina;
  periodo: PeriodoLetivo;
  alunos: Aluno[];
  config: PlanoAvaliativoConfig;
  itensPlano: PlanoAvaliacaoItem[];
  notasPorItemAluno: Map<string, NotaAluno>;
  p3PorAluno: Map<string, number | null>;
  resumosFrequencia: Map<string, ResumoFrequenciaAluno>;
  onChangeConfig: (patch: Partial<PlanoAvaliativoConfig>) => void;
  onAddItemPlano: () => void;
  onEditItemPlano: (item: PlanoAvaliacaoItem) => void;
  onRemoveItemPlano: (itemId: string) => void;
  onMoveItemPlano: (itemId: string, direction: -1 | 1) => void;
  onChangeNota: (itemId: string, alunoId: string, nota: number | null) => void;
  onChangeObservacaoNota: (itemId: string, alunoId: string, observacao: string) => void;
  onChangeP3: (alunoId: string, nota: number | null) => void;
  onSalvarNotas: () => void;
  onExportarExcel: (linhas: LinhaExportacaoDiario[]) => void;
  onExportarCSV: (linhas: LinhaExportacaoDiario[]) => void;
}

const SITUACAO_BADGE: Record<SituacaoFinalAluno, string> = {
  REPROVADO_FALTA: 'bg-[var(--c-bad)]/15 text-[var(--c-bad)] border-[var(--c-bad)]/35',
  APROVADO: 'bg-[var(--c-good)]/15 text-[var(--c-good)] border-[var(--c-good)]/35',
  EM_EXAME_P3: 'bg-[var(--c-warn)]/15 text-[var(--c-warn)] border-[var(--c-warn)]/35',
  REPROVADO_NOTA: 'bg-[var(--c-bad)]/15 text-[var(--c-bad)] border-[var(--c-bad)]/35',
  PENDENTE: 'bg-zinc-700/30 text-fg-2 border-zinc-600/40',
};

function formatarPesoHeader(peso: number): string {
  return Number.isInteger(peso) ? String(peso) : peso.toString().replace('.', ',');
}

interface NotaCellInputProps {
  value: number | null;
  valorMaximo: number;
  disabled?: boolean;
  substituida?: boolean;
  ariaLabel: string;
  registerRef: (el: HTMLInputElement | null) => void;
  onCommit: (val: number | null) => void;
  onNavigateVertical: (direction: 1 | -1) => void;
  onValidationError?: (msg: string | null) => void;
  highlightLow?: boolean;
}

function NotaCellInput({
  value,
  valorMaximo,
  disabled = false,
  substituida = false,
  ariaLabel,
  registerRef,
  onCommit,
  onNavigateVertical,
  onValidationError,
  highlightLow,
}: NotaCellInputProps) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState('');
  const [erroLocal, setErroLocal] = useState<string | null>(null);

  const displayValue = editing ? text : value !== null ? value.toFixed(1) : '';

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setEditing(true);
    setText(value !== null ? value.toFixed(1) : '');
    setErroLocal(null);
    requestAnimationFrame(() => e.target.select());
  };

  const handleChange = (raw: string) => {
    setText(raw);
    const { erro } = parseNotaComMaximo(raw, valorMaximo);
    setErroLocal(erro ?? null);
    onValidationError?.(erro ?? null);
  };

  const commitCurrent = () => {
    if (!editing) return;
    const { valor, erro } = parseNotaComMaximo(text, valorMaximo);
    if (erro) {
      setErroLocal(erro);
      onValidationError?.(erro);
      setEditing(false);
      setText(value !== null ? value.toFixed(1) : '');
      return;
    }
    setErroLocal(null);
    onValidationError?.(null);
    setEditing(false);
    onCommit(valor);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      commitCurrent();
      onNavigateVertical(1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      commitCurrent();
      onNavigateVertical(-1);
    } else if (e.key === 'Escape') {
      setErroLocal(null);
      onValidationError?.(null);
      setEditing(false);
      setText(value !== null ? value.toFixed(1) : '');
      e.currentTarget.blur();
    }
  };

  return (
    <input
      ref={registerRef}
      type="text"
      inputMode="decimal"
      disabled={disabled}
      value={displayValue}
      aria-label={ariaLabel}
      placeholder="—"
      title={erroLocal ?? `Nota de 0,0 até ${formatarNota(valorMaximo)}`}
      onFocus={handleFocus}
      onChange={(e) => handleChange(e.target.value)}
      onBlur={commitCurrent}
      onKeyDown={handleKeyDown}
      className={`w-16 text-center bg-[var(--c-app)] border rounded-lg px-2 py-1.5 text-xs font-bold tabular-nums focus:outline-none transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
        erroLocal
          ? 'border-[var(--c-bad)] text-[var(--c-bad)] ring-1 ring-[var(--c-bad)]/40'
          : substituida
            ? 'border-[var(--c-accent)]/40 text-muted line-through focus:no-underline focus:text-fg focus:border-[var(--c-accent)]'
            : highlightLow
              ? 'border-[var(--c-bad)]/45 text-[var(--c-bad)] focus:border-[var(--c-accent)]'
              : 'border-[var(--c-line)] text-fg focus:border-[var(--c-accent)]'
      }`}
    />
  );
}

export default function NotasGrid({
  alunos,
  config,
  itensPlano,
  notasPorItemAluno,
  p3PorAluno,
  resumosFrequencia,
  onChangeConfig,
  onAddItemPlano,
  onEditItemPlano,
  onRemoveItemPlano,
  onMoveItemPlano,
  onChangeNota,
  onChangeObservacaoNota,
  onChangeP3,
  onSalvarNotas,
  onExportarExcel,
  onExportarCSV,
}: NotasGridProps) {
  const cellRefs = useRef<Map<string, HTMLInputElement>>(new Map());
  const [erroDigitacao, setErroDigitacao] = useState<string | null>(null);
  const [obsModal, setObsModal] = useState<{
    itemId: string;
    sigla: string;
    alunoId: string;
    alunoNome: string;
    observacao: string;
  } | null>(null);

  const registerCellRef = (colKey: string, rowIdx: number) => (el: HTMLInputElement | null) => {
    const key = `${colKey}::${rowIdx}`;
    if (el) cellRefs.current.set(key, el);
    else cellRefs.current.delete(key);
  };

  const navigateVertical = (colKey: string, fromRow: number, direction: 1 | -1) => {
    let nextRow = fromRow + direction;
    while (nextRow >= 0 && nextRow < alunos.length) {
      const target = cellRefs.current.get(`${colKey}::${nextRow}`);
      if (target && !target.disabled) {
        target.focus();
        return;
      }
      nextRow += direction;
    }
  };

  const { linhas, linhasExportacao, resumoTurma } = useMemo(() => {
    let somaMedias = 0;
    let qtdComMedia = 0;
    let aprovados = 0;
    let emExameP3 = 0;
    let reprovadosNota = 0;
    let reprovadosFalta = 0;

    const rows = alunos.map((aluno) => {
      const notasMap = new Map<string, number | null>();
      const obsMap = new Map<string, string>();
      for (const item of itensPlano) {
        const reg = notasPorItemAluno.get(`${item.id}::${aluno.id}`);
        notasMap.set(item.id, reg?.nota ?? null);
        if (reg?.observacao) obsMap.set(item.id, reg.observacao);
      }

      const resumoFreq = resumosFrequencia.get(aluno.id) ?? {
        totalAulasLancadas: 0,
        totalPresencas: 0,
        totalFaltas: 0,
        totalFaltasJustificadas: 0,
        percentualFrequencia: 100,
        emRiscoLDB: false,
        proximoLimite: false,
      };

      const notaP3 = p3PorAluno.get(aluno.id) ?? null;
      const resumoNotas = calcularNotasAluno(
        itensPlano,
        notasMap,
        notaP3,
        config,
        resumoFreq,
      );

      if (resumoNotas.mediaFinal !== null) {
        somaMedias += resumoNotas.mediaFinal;
        qtdComMedia += 1;
      }

      if (resumoNotas.situacaoFinal === 'REPROVADO_FALTA') reprovadosFalta += 1;
      else if (resumoNotas.situacaoFinal === 'APROVADO') aprovados += 1;
      else if (resumoNotas.situacaoFinal === 'EM_EXAME_P3') emExameP3 += 1;
      else if (resumoNotas.situacaoFinal === 'REPROVADO_NOTA') reprovadosNota += 1;

      return {
        aluno,
        notasMap,
        obsMap,
        notaP3,
        resumoNotas,
        resumoFreq,
      };
    });

    const mediaGeral =
      qtdComMedia > 0 ? Math.round((somaMedias / qtdComMedia) * 10) / 10 : null;

    const exportLines: LinhaExportacaoDiario[] = rows.map((r) => ({
      aluno: r.aluno,
      notasPorItem: r.notasMap,
      notaP3: r.notaP3,
      resumoNotas: r.resumoNotas,
      resumoFreq: r.resumoFreq,
    }));

    return {
      linhas: rows,
      linhasExportacao: exportLines,
      resumoTurma: {
        mediaGeral,
        aprovados,
        emExameP3,
        reprovadosNota,
        reprovadosFalta,
      },
    };
  }, [alunos, itensPlano, notasPorItemAluno, p3PorAluno, resumosFrequencia, config]);

  const mostrarColunaP3 = config.regraP3 !== 'sem_p3';

  return (
    <div className="space-y-4">
      {/* Barra de Resumo da Turma (5 Indicadores) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-[var(--c-surface)] border border-[var(--c-line)] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-muted">
              Média Geral
            </p>
            <p className="text-2xl font-extrabold text-fg tabular-nums mt-1">
              {formatarNota(resumoTurma.mediaGeral)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[var(--c-accent)]/15 text-[var(--c-accent)] flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-[var(--c-surface)] border border-[var(--c-line)] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-muted">
              Aprovados
            </p>
            <p className="text-2xl font-extrabold text-[var(--c-good)] tabular-nums mt-1">
              {resumoTurma.aprovados}
              <span className="text-xs font-semibold text-muted ml-1">/ {alunos.length}</span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[var(--c-good)]/15 text-[var(--c-good)] flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-[var(--c-surface)] border border-[var(--c-line)] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-muted">
              Em Exame / P3
            </p>
            <p className="text-2xl font-extrabold text-[var(--c-warn)] tabular-nums mt-1">
              {resumoTurma.emExameP3}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[var(--c-warn)]/15 text-[var(--c-warn)] flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-[var(--c-surface)] border border-[var(--c-line)] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-muted">
              Reprov. por Nota
            </p>
            <p className="text-2xl font-extrabold text-[var(--c-bad)] tabular-nums mt-1">
              {resumoTurma.reprovadosNota}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[var(--c-bad)]/15 text-[var(--c-bad)] flex items-center justify-center shrink-0">
            <XCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-[var(--c-surface)] border border-[var(--c-line)] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-muted">
              Reprov. Falta (&lt;75%)
            </p>
            <p className="text-2xl font-extrabold text-[var(--c-bad)] tabular-nums mt-1">
              {resumoTurma.reprovadosFalta}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[var(--c-bad)]/15 text-[var(--c-bad)] flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Etapa 1: Configuração do Plano de Provas */}
      <PlanoAvaliativoConfigurator
        config={config}
        itensPlano={itensPlano}
        onChangeConfig={onChangeConfig}
        onAddItem={onAddItemPlano}
        onEditItem={onEditItemPlano}
        onRemoveItem={onRemoveItemPlano}
        onMoveItem={onMoveItemPlano}
      />

      {erroDigitacao && (
        <div
          role="alert"
          className="px-4 py-2.5 rounded-xl bg-[var(--c-bad)]/15 border border-[var(--c-bad)]/40 text-xs font-bold text-[var(--c-bad)] flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{erroDigitacao}</span>
        </div>
      )}

      {/* Etapa 2: Grade de Lançamento Manual de Notas */}
      <div className="bg-[var(--c-surface)] border border-[var(--c-line)] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[var(--c-surface)] border-b border-[var(--c-line)]">
                <th className="sticky left-0 z-20 bg-[var(--c-surface)] border-r border-[var(--c-line)] px-3 py-3 text-xs font-extrabold text-muted w-12 text-center">
                  Nº
                </th>
                <th className="sticky left-12 z-20 bg-[var(--c-surface)] border-r border-[var(--c-line)] px-4 py-3 text-xs font-extrabold text-muted min-w-[220px]">
                  Nome do Aluno
                </th>

                {itensPlano.map((item) => (
                  <th
                    key={item.id}
                    title={item.nomeDescricao}
                    className="border-r border-[var(--c-line)] px-3 py-2.5 text-center min-w-[148px] align-top"
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-[var(--c-accent)]/15 text-[var(--c-accent)] border border-[var(--c-accent)]/30 text-xs font-extrabold">
                        {item.sigla}
                      </span>
                      <span className="text-xs font-bold text-fg-2 tabular-nums">
                        {config.regraCalculo === 'media_ponderada'
                          ? `Peso ${formatarPesoHeader(item.peso)}`
                          : `Máx ${formatarNota(item.valorMaximo)}`}
                      </span>
                    </div>
                    <p
                      className="text-xs font-semibold text-fg-2 mt-1 line-clamp-1 max-w-[140px] mx-auto"
                      title={item.nomeDescricao}
                    >
                      {item.nomeDescricao}
                    </p>
                    <p className="text-xs text-muted tabular-nums mt-0.5">
                      {formatarDataCurta(item.dataPrevista)}
                      {item.tagProvaBase ? ` • Base ${item.tagProvaBase}` : ''}
                    </p>
                  </th>
                ))}

                <th className="border-r border-[var(--c-line)] px-3 py-3 text-center text-xs font-extrabold text-fg-2 min-w-[88px]">
                  MP
                </th>

                {mostrarColunaP3 && (
                  <th className="border-r border-[var(--c-line)] px-3 py-3 text-center text-xs font-extrabold text-[var(--c-warn)] min-w-[116px]">
                    P3{' '}
                    <span className="block text-xs font-semibold text-muted normal-case">
                      {config.regraP3 === 'substitui_menor_p1_p2'
                        ? '(Subst. P1/P2)'
                        : '(Exame Final)'}
                    </span>
                  </th>
                )}

                <th className="border-r border-[var(--c-line)] px-3 py-3 text-center text-xs font-extrabold text-fg min-w-[88px]">
                  MF
                </th>

                <th className="border-r border-[var(--c-line)] px-3 py-3 text-center text-xs font-extrabold text-muted min-w-[116px]">
                  Freq. / Faltas
                </th>

                <th className="px-3 py-3 text-center text-xs font-extrabold text-fg-2 min-w-[152px]">
                  Situação Final
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[var(--c-line)]">
              {linhas.map(
                ({ aluno, notasMap, obsMap, notaP3, resumoNotas, resumoFreq }, rowIdx) => {
                  const mf = resumoNotas.mediaFinal;
                  const mp = resumoNotas.mediaParcial;

                  return (
                    <tr key={aluno.id} className="hover:bg-fg/[0.02] transition-colors group">
                      <td className="sticky left-0 z-10 bg-[var(--c-surface)] group-hover:bg-[var(--c-surface-2)] border-r border-[var(--c-line)] px-3 py-2.5 text-xs font-extrabold text-fg-2 text-center tabular-nums">
                        {String(aluno.numeroChamada).padStart(2, '0')}
                      </td>
                      <td className="sticky left-12 z-10 bg-[var(--c-surface)] group-hover:bg-[var(--c-surface-2)] border-r border-[var(--c-line)] px-4 py-2.5 min-w-[220px]">
                        <p className="text-xs font-bold text-fg truncate max-w-[210px]">
                          {aluno.nomeCompleto}
                        </p>
                        <p className="text-xs text-muted tabular-nums">
                          Mat.: {aluno.matricula}
                        </p>
                      </td>

                      {itensPlano.map((item) => {
                        const val = notasMap.get(item.id) ?? null;
                        const obs = obsMap.get(item.id) ?? '';
                        const foiSubstituida = resumoNotas.itemSubstituidoPorP3Id === item.id;

                        return (
                          <td
                            key={item.id}
                            className="border-r border-[var(--c-line)] px-2.5 py-2 text-center align-middle"
                          >
                            <div className="inline-flex flex-col items-center gap-1">
                              <div className="inline-flex items-center gap-1">
                                <NotaCellInput
                                  value={val}
                                  valorMaximo={item.valorMaximo}
                                  substituida={foiSubstituida}
                                  ariaLabel={`Nota de ${aluno.nomeCompleto} em ${item.sigla}`}
                                  registerRef={registerCellRef(`item-${item.id}`, rowIdx)}
                                  onCommit={(novaNota) =>
                                    onChangeNota(item.id, aluno.id, novaNota)
                                  }
                                  onNavigateVertical={(dir) =>
                                    navigateVertical(`item-${item.id}`, rowIdx, dir)
                                  }
                                  onValidationError={setErroDigitacao}
                                  highlightLow={
                                    !foiSubstituida &&
                                    val !== null &&
                                    config.regraCalculo !== 'soma_pontos' &&
                                    val < config.notaMinimaAprovacao
                                  }
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setObsModal({
                                      itemId: item.id,
                                      sigla: item.sigla,
                                      alunoId: aluno.id,
                                      alunoNome: aluno.nomeCompleto,
                                      observacao: obs,
                                    })
                                  }
                                  title={
                                    obs
                                      ? `Observação: ${obs}`
                                      : 'Adicionar observação nesta nota'
                                  }
                                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                    obs
                                      ? 'text-[var(--c-accent)] bg-[var(--c-accent)]/15 hover:bg-[var(--c-accent)]/25'
                                      : 'text-muted hover:text-fg-2 hover:bg-fg/5'
                                  }`}
                                >
                                  {obs ? (
                                    <MessageSquareText className="w-3.5 h-3.5" />
                                  ) : (
                                    <MessageSquarePlus className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>

                              {foiSubstituida && (
                                <span
                                  title={`Nota original ${formatarNota(val)} substituída por P3 (${formatarNota(notaP3)})`}
                                  className="px-1.5 py-0.5 rounded bg-[var(--c-accent)]/15 text-[var(--c-accent)] border border-[var(--c-accent)]/30 text-xs font-extrabold tabular-nums"
                                >
                                  Sub. P3 ({formatarNota(notaP3)})
                                </span>
                              )}
                            </div>
                          </td>
                        );
                      })}

                      {/* Média Parcial (MP) */}
                      <td className="border-r border-[var(--c-line)] px-3 py-2 text-center tabular-nums">
                        <span
                          className={`text-xs font-extrabold ${
                            mp === null
                              ? 'text-muted'
                              : mp >= config.notaMinimaAprovacao
                                ? 'text-fg-2'
                                : 'text-[var(--c-warn)]'
                          }`}
                        >
                          {formatarNota(mp)}
                        </span>
                      </td>

                      {/* Coluna P3 */}
                      {mostrarColunaP3 && (
                        <td className="border-r border-[var(--c-line)] px-2.5 py-2 text-center">
                          {resumoNotas.p3HabilitadaParaAluno ? (
                            <div className="inline-flex flex-col items-center gap-1">
                              <NotaCellInput
                                value={notaP3}
                                valorMaximo={10.0}
                                ariaLabel={`Nota P3 de ${aluno.nomeCompleto}`}
                                registerRef={registerCellRef('p3', rowIdx)}
                                onCommit={(novaP3) => onChangeP3(aluno.id, novaP3)}
                                onNavigateVertical={(dir) => navigateVertical('p3', rowIdx, dir)}
                                onValidationError={setErroDigitacao}
                              />
                              {resumoNotas.p3DescartadaPorNaoPrejuizo && notaP3 !== null && (
                                <span
                                  title="Trava de não-prejuízo: P3 não superou a nota anterior e foi descartada"
                                  className="text-xs font-bold text-muted"
                                >
                                  Descartada
                                </span>
                              )}
                              {resumoNotas.tetoPosExameAplicado && (
                                <span
                                  title={`Nota limitada ao teto de aprovação (${formatarNota(config.notaMinimaAprovacao)})`}
                                  className="text-xs font-bold text-[var(--c-warn)]"
                                >
                                  Teto {formatarNota(config.notaMinimaAprovacao)}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs font-semibold text-muted">
                              {resumoNotas.motivoP3Desabilitada === 'REPROVADO_FALTA'
                                ? 'Freq. < 75%'
                                : 'Dispensado'}
                            </span>
                          )}
                        </td>
                      )}

                      {/* Média Final (MF) */}
                      <td className="border-r border-[var(--c-line)] px-3 py-2 text-center tabular-nums">
                        {mf === null ? (
                          <span className="text-xs font-bold text-muted">—</span>
                        ) : (
                          <span
                            className={`inline-flex items-center justify-center min-w-[54px] px-2.5 py-1 rounded-lg text-xs font-extrabold border ${
                              mf >= config.notaMinimaAprovacao
                                ? 'bg-[var(--c-good)]/15 text-[var(--c-good)] border-[var(--c-good)]/30'
                                : 'bg-[var(--c-bad)]/15 text-[var(--c-bad)] border-[var(--c-bad)]/30'
                            }`}
                          >
                            {formatarNota(mf)}
                          </span>
                        )}
                      </td>

                      {/* Frequência (%) e Faltas (Read-only da Chamada) */}
                      <td className="border-r border-[var(--c-line)] px-3 py-2 text-center tabular-nums">
                        <div className="inline-flex flex-col items-center leading-tight">
                          <span
                            className={`text-xs font-extrabold px-2 py-0.5 rounded ${
                              resumoFreq.emRiscoLDB
                                ? 'bg-[var(--c-bad)]/15 text-[var(--c-bad)] border border-[var(--c-bad)]/30'
                                : resumoFreq.proximoLimite
                                  ? 'text-[var(--c-warn)]'
                                  : 'text-[var(--c-good)]'
                            }`}
                          >
                            {resumoFreq.percentualFrequencia.toFixed(1).replace('.', ',')}%
                          </span>
                          <span className="text-xs text-muted mt-0.5">
                            {resumoFreq.totalFaltas}{' '}
                            {resumoFreq.totalFaltas === 1 ? 'falta' : 'faltas'}
                          </span>
                        </div>
                      </td>

                      {/* Situação Final (Badge Automático) */}
                      <td className="px-3 py-2 text-center">
                        <span
                          className={`inline-flex items-center justify-center px-2.5 py-1 rounded-lg text-xs font-extrabold border whitespace-nowrap ${
                            SITUACAO_BADGE[resumoNotas.situacaoFinal]
                          }`}
                        >
                          {getSituacaoFinalLabel(resumoNotas.situacaoFinal)}
                        </span>
                      </td>
                    </tr>
                  );
                },
              )}
            </tbody>
          </table>
        </div>

        {/* Rodapé de Ações: Salvar Notas + Exportar Diário (CSV) */}
        <div className="p-4 md:p-5 bg-[var(--c-surface)] border-t border-[var(--c-line)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="text-xs text-muted">
            {config.ultimaAlteracaoEm ? (
              <p className="inline-flex items-center gap-1.5 text-[var(--c-good)] font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Último salvamento em{' '}
                  {new Date(config.ultimaAlteracaoEm).toLocaleString('pt-BR')}
                </span>
              </p>
            ) : (
              <p>As médias parciais, regras de P3 e situação final são recalculadas ao vivo.</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onExportarExcel(linhasExportacao)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[var(--c-good)]/15 border border-[var(--c-good)]/40 text-[var(--c-good)] hover:bg-[var(--c-good)] hover:text-fg transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Exportar Excel</span>
            </button>

            <button
              type="button"
              onClick={() => onExportarCSV(linhasExportacao)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[var(--c-app)] border border-[var(--c-line)] text-fg-2 hover:text-fg hover:border-zinc-500 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-muted" />
              <span>Exportar CSV</span>
            </button>

            <button
              type="button"
              onClick={onSalvarNotas}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-[var(--c-accent)] hover:bg-[var(--c-accent-hover)] text-white shadow-lg transition-all cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Salvar Notas</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modal de Observação da Nota por Célula */}
      {obsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-[var(--c-surface)] border border-[var(--c-line)] rounded-2xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-fg">
                  Observação da Nota ({obsModal.sigla})
                </h4>
                <p className="text-xs text-muted">{obsModal.alunoNome}</p>
              </div>
              <button
                type="button"
                onClick={() => setObsModal(null)}
                className="p-1.5 rounded-lg text-muted hover:text-fg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <textarea
              rows={3}
              autoFocus
              value={obsModal.observacao}
              onChange={(e) =>
                setObsModal((prev) => (prev ? { ...prev, observacao: e.target.value } : null))
              }
              placeholder="Ex.: Entregou com atraso, Faltou no seminário, Revisão de questão 3..."
              className="w-full bg-[var(--c-app)] border border-[var(--c-line)] rounded-xl px-3.5 py-2.5 text-sm text-fg placeholder:text-muted focus:outline-none focus:border-[var(--c-accent)] resize-none"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setObsModal(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-fg-2 bg-[var(--c-app)] border border-[var(--c-line)] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeObservacaoNota(
                    obsModal.itemId,
                    obsModal.alunoId,
                    obsModal.observacao.trim(),
                  );
                  setObsModal(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[var(--c-accent)] hover:bg-[var(--c-accent-hover)] cursor-pointer"
              >
                Salvar Observação
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
