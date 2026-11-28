import { useState } from 'react';
import { CalendarX2, FileText, X } from 'lucide-react';
import {
  Aluno,
  AulaChamada,
  FrequenciaRegistro,
  ResumoFrequenciaAluno,
  StatusFrequencia,
} from '../../types/diarioClasse';
import { formatarDataCurta, formatarDiaSemanaCurto } from '../../utils/diarioClasseCalc';

interface ChamadaMapaGridProps {
  aulasFiltradas: AulaChamada[];
  alunos: Aluno[];
  frequenciaPorAulaAluno: Map<string, FrequenciaRegistro>;
  resumosFrequencia: Map<string, ResumoFrequenciaAluno>;
  onToggleCelula: (aulaId: string, alunoId: string) => void;
  onUpdateJustificativaFJ: (aulaId: string, alunoId: string, observacao: string) => void;
  onAbrirAulaNaLista: (aulaId: string) => void;
}

const CELL_STYLES: Record<StatusFrequencia, string> = {
  P: 'bg-[var(--c-good)]/15 text-[var(--c-good)] border-[var(--c-good)]/30 hover:bg-[var(--c-good)]/30',
  F: 'bg-[var(--c-bad)]/20 text-[var(--c-bad)] border-[var(--c-bad)]/40 hover:bg-[var(--c-bad)]/35',
  FJ: 'bg-[var(--c-warn)]/20 text-[var(--c-warn)] border-[var(--c-warn)]/40 hover:bg-[var(--c-warn)]/35',
};

export default function ChamadaMapaGrid({
  aulasFiltradas,
  alunos,
  frequenciaPorAulaAluno,
  resumosFrequencia,
  onToggleCelula,
  onUpdateJustificativaFJ,
  onAbrirAulaNaLista,
}: ChamadaMapaGridProps) {
  const [fjEditTarget, setFjEditTarget] = useState<{
    aulaId: string;
    alunoId: string;
    alunoNome: string;
    dataLabel: string;
    observacao: string;
  } | null>(null);

  if (aulasFiltradas.length === 0) {
    return (
      <div className="bg-[var(--c-surface)] border border-[var(--c-line)] rounded-2xl p-10 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-[var(--c-accent)]/10 text-[var(--c-accent)] flex items-center justify-center mx-auto">
          <CalendarX2 className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-fg">Nenhuma aula para exibir no mapa</h3>
        <p className="text-xs text-muted">
          Ajuste os filtros de Período ou Status de Lançamento para visualizar a matriz de frequência.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-[var(--c-surface)] border border-[var(--c-line)] rounded-2xl overflow-hidden">
      <div className="px-4 md:px-5 py-3.5 border-b border-[var(--c-line)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[var(--c-surface)]">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-bold text-fg">Mapa de Frequência (Grade Matricial)</span>
          <span className="text-muted">
            Clique em qualquer célula para alternar:{' '}
            <strong className="text-[var(--c-good)]">P</strong> →{' '}
            <strong className="text-[var(--c-bad)]">F</strong> →{' '}
            <strong className="text-[var(--c-warn)]">FJ</strong>
          </span>
        </div>
        <span className="text-xs text-muted">
          Clique no cabeçalho da data para abrir a aula na Visão Lista
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-[var(--c-surface)] border-b border-[var(--c-line)]">
              <th className="sticky left-0 z-20 bg-[var(--c-surface)] border-r border-[var(--c-line)] px-3 py-3 text-xs font-extrabold text-muted w-12 text-center">
                Nº
              </th>
              <th className="sticky left-12 z-20 bg-[var(--c-surface)] border-r border-[var(--c-line)] px-4 py-3 text-xs font-extrabold text-muted min-w-[220px]">
                Aluno
              </th>

              {aulasFiltradas.map((aula) => {
                const statusCor =
                  aula.status === 'LANCADA'
                    ? 'bg-[var(--c-good)]'
                    : aula.status === 'PENDENTE'
                      ? 'bg-[var(--c-warn)]'
                      : 'bg-zinc-500';
                return (
                  <th
                    key={aula.id}
                    className="border-r border-[var(--c-line)] px-2 py-2.5 text-center min-w-[76px]"
                    title={`${formatarDataCurta(aula.data)} (${formatarDiaSemanaCurto(aula.data)}) • Aula ${aula.numeroAula} (${aula.horarioInicio})${
                      aula.conteudoMinistrado ? ` — ${aula.conteudoMinistrado}` : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onAbrirAulaNaLista(aula.id)}
                      className="w-full flex flex-col items-center gap-0.5 hover:text-[var(--c-accent)] transition-colors cursor-pointer"
                    >
                      <span className="text-xs font-extrabold text-fg tabular-nums inline-flex items-center gap-1">
                        <span className={`w-1.5 h-1.5 rounded-full ${statusCor}`} />
                        {formatarDataCurta(aula.data)}
                      </span>
                      <span className="text-xs font-bold text-muted tabular-nums">
                        Aula {aula.numeroAula}
                        {aula.tipo === 'EXTRA_REPOSICAO' ? ' • Ex' : ''}
                      </span>
                    </button>
                  </th>
                );
              })}

              <th className="sticky right-[140px] z-20 bg-[var(--c-surface)] border-l border-[var(--c-line)] px-3 py-3 text-xs font-extrabold text-muted text-center w-[70px]">
                Faltas
              </th>
              <th className="sticky right-[70px] z-20 bg-[var(--c-surface)] border-l border-[var(--c-line)] px-3 py-3 text-xs font-extrabold text-muted text-center w-[70px]">
                FJ
              </th>
              <th className="sticky right-0 z-20 bg-[var(--c-surface)] border-l border-[var(--c-line)] px-3 py-3 text-xs font-extrabold text-muted text-center w-[70px]">
                % Freq.
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[var(--c-line)]">
            {alunos.map((aluno) => {
              const resumo = resumosFrequencia.get(aluno.id);
              const totalF = resumo?.totalFaltas ?? 0;
              const totalFJ = resumo?.totalFaltasJustificadas ?? 0;
              const pct = resumo?.percentualFrequencia ?? 100;
              const emRisco = resumo?.emRiscoLDB ?? false;
              const atencao = resumo?.proximoLimite ?? false;

              return (
                <tr key={aluno.id} className="hover:bg-fg/[0.02] transition-colors group">
                  <td className="sticky left-0 z-10 bg-[var(--c-surface)] group-hover:bg-[var(--c-surface-2)] border-r border-[var(--c-line)] px-3 py-2.5 text-xs font-extrabold text-fg-2 text-center tabular-nums">
                    {String(aluno.numeroChamada).padStart(2, '0')}
                  </td>
                  <td className="sticky left-12 z-10 bg-[var(--c-surface)] group-hover:bg-[var(--c-surface-2)] border-r border-[var(--c-line)] px-4 py-2.5 min-w-[220px]">
                    <p className="text-xs font-bold text-fg truncate max-w-[210px]">
                      {aluno.nomeCompleto}
                    </p>
                    <p className="text-xs text-muted tabular-nums">Mat.: {aluno.matricula}</p>
                  </td>

                  {aulasFiltradas.map((aula) => {
                    const item = frequenciaPorAulaAluno.get(`${aula.id}::${aluno.id}`);
                    const statusEfetivo = item?.status ?? (aula.status === 'LANCADA' ? 'P' : null);

                    if (!statusEfetivo) {
                      return (
                        <td
                          key={aula.id}
                          className="border-r border-[var(--c-line)] px-1.5 py-2 text-center"
                        >
                          <button
                            type="button"
                            onClick={() => onToggleCelula(aula.id, aluno.id)}
                            title="Aula ainda não lançada — clique para iniciar lançamento"
                            className="w-11 h-8 rounded-lg border border-dashed border-[var(--c-line)] text-xs font-bold text-muted hover:border-[var(--c-accent)] hover:text-fg transition-colors cursor-pointer"
                          >
                            —
                          </button>
                        </td>
                      );
                    }

                    return (
                      <td
                        key={aula.id}
                        className="border-r border-[var(--c-line)] px-1.5 py-2 text-center"
                      >
                        <div className="inline-flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => onToggleCelula(aula.id, aluno.id)}
                            title={
                              statusEfetivo === 'FJ' && item?.observacaoJustificativa
                                ? `FJ: ${item.observacaoJustificativa}`
                                : 'Clique para alternar P / F / FJ'
                            }
                            className={`w-9 h-8 rounded-lg border text-xs font-extrabold transition-all cursor-pointer ${CELL_STYLES[statusEfetivo]}`}
                          >
                            {statusEfetivo}
                          </button>
                          {statusEfetivo === 'FJ' && (
                            <button
                              type="button"
                              onClick={() =>
                                setFjEditTarget({
                                  aulaId: aula.id,
                                  alunoId: aluno.id,
                                  alunoNome: aluno.nomeCompleto,
                                  dataLabel: `${formatarDataCurta(aula.data)} Aula ${aula.numeroAula}`,
                                  observacao: item?.observacaoJustificativa ?? '',
                                })
                              }
                              title="Editar justificativa/atestado"
                              className="p-1 rounded text-[var(--c-warn)] hover:bg-[var(--c-warn)]/20 cursor-pointer"
                            >
                              <FileText className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </td>
                    );
                  })}

                  <td className="sticky right-[140px] z-10 bg-[var(--c-surface)] group-hover:bg-[var(--c-surface-2)] border-l border-[var(--c-line)] px-2 py-2.5 text-center text-xs font-extrabold tabular-nums">
                    <span className={totalF > 0 ? 'text-[var(--c-bad)]' : 'text-muted'}>
                      {totalF}
                    </span>
                  </td>
                  <td className="sticky right-[70px] z-10 bg-[var(--c-surface)] group-hover:bg-[var(--c-surface-2)] border-l border-[var(--c-line)] px-2 py-2.5 text-center text-xs font-extrabold tabular-nums">
                    <span className={totalFJ > 0 ? 'text-[var(--c-warn)]' : 'text-muted'}>
                      {totalFJ}
                    </span>
                  </td>
                  <td className="sticky right-0 z-10 bg-[var(--c-surface)] group-hover:bg-[var(--c-surface-2)] border-l border-[var(--c-line)] px-2 py-2.5 text-center text-xs font-extrabold tabular-nums">
                    <span
                      className={`inline-block px-2 py-1 rounded-lg ${
                        emRisco
                          ? 'bg-[var(--c-bad)]/20 text-[var(--c-bad)] border border-[var(--c-bad)]/40'
                          : atencao
                            ? 'bg-[var(--c-warn)]/15 text-[var(--c-warn)]'
                            : 'text-[var(--c-good)]'
                      }`}
                    >
                      {pct.toFixed(1).replace('.', ',')}%
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {fjEditTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-[var(--c-surface)] border border-[var(--c-line)] rounded-2xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-fg">Justificativa de Falta (FJ)</h4>
                <p className="text-xs text-muted">
                  {fjEditTarget.alunoNome} • {fjEditTarget.dataLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFjEditTarget(null)}
                className="p-1.5 rounded-lg text-muted hover:text-fg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              autoFocus
              value={fjEditTarget.observacao}
              onChange={(e) =>
                setFjEditTarget((prev) => (prev ? { ...prev, observacao: e.target.value } : null))
              }
              placeholder="Ex.: Atestado médico, declaração de comparecimento..."
              className="w-full bg-[var(--c-app)] border border-[var(--c-line)] rounded-xl px-3.5 py-2.5 text-sm text-fg focus:outline-none focus:border-[var(--c-warn)]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFjEditTarget(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-fg-2 bg-[var(--c-app)] border border-[var(--c-line)] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateJustificativaFJ(
                    fjEditTarget.aulaId,
                    fjEditTarget.alunoId,
                    fjEditTarget.observacao.trim(),
                  );
                  setFjEditTarget(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold text-black bg-[var(--c-warn)] hover:bg-amber-400 cursor-pointer"
              >
                Salvar Justificativa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
