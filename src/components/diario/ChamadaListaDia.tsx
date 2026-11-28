import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CalendarPlus,
  CalendarX2,
  CheckCheck,
  FileText,
  Save,
} from 'lucide-react';
import {
  Aluno,
  AulaChamada,
  FrequenciaRegistro,
  ResumoFrequenciaAluno,
  StatusFrequencia,
} from '../../types/diarioClasse';
import {
  formatarDataCompleta,
  formatarDataCurta,
  formatarDiaSemanaCurto,
} from '../../utils/diarioClasseCalc';

interface ChamadaListaDiaProps {
  aulasFiltradas: AulaChamada[];
  aulaSelecionadaId: string | null;
  onSelectAula: (aulaId: string | null) => void;
  onCriarChamadaNaData: (dataIso: string) => void;
  alunos: Aluno[];
  frequenciaPorAulaAluno: Map<string, FrequenciaRegistro>;
  resumosFrequencia: Map<string, ResumoFrequenciaAluno>;
  onSalvarChamada: (
    aulaId: string,
    conteudoMinistrado: string,
    registros: Array<{ alunoId: string; status: StatusFrequencia; observacaoJustificativa?: string }>,
  ) => void;
}

interface DraftAlunoFreq {
  status: StatusFrequencia;
  observacao: string;
}

type FiltroDataSimples = 'NOVAS' | 'TODAS' | 'FEITAS';

export default function ChamadaListaDia({
  aulasFiltradas,
  aulaSelecionadaId,
  onSelectAula,
  onCriarChamadaNaData,
  alunos,
  frequenciaPorAulaAluno,
  resumosFrequencia,
  onSalvarChamada,
}: ChamadaListaDiaProps) {
  const [filtroData, setFiltroData] = useState<FiltroDataSimples>('NOVAS');
  const [dataBusca, setDataBusca] = useState('');

  const aulaAtual = useMemo(
    () =>
      aulaSelecionadaId
        ? aulasFiltradas.find((a) => a.id === aulaSelecionadaId) ?? null
        : null,
    [aulasFiltradas, aulaSelecionadaId],
  );

  const [draftFreq, setDraftFreq] = useState<Record<string, DraftAlunoFreq>>({});
  const [conteudo, setConteudo] = useState('');
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!aulaAtual) return;
    const inicial: Record<string, DraftAlunoFreq> = {};
    for (const aluno of alunos) {
      const item = frequenciaPorAulaAluno.get(`${aulaAtual.id}::${aluno.id}`);
      inicial[aluno.id] = {
        status: item?.status ?? 'P',
        observacao: item?.observacaoJustificativa ?? '',
      };
    }
    setDraftFreq(inicial);
    setConteudo(aulaAtual.conteudoMinistrado || '');
    setDirty(false);
  }, [aulaAtual?.id, aulaAtual?.conteudoMinistrado, alunos, frequenciaPorAulaAluno]);

  // Agrupa aulas por data (YYYY-MM-DD) para exibição simplificada
  const gruposPorData = useMemo(() => {
    const filtradas = aulasFiltradas.filter((a) => {
      if (dataBusca && a.data !== dataBusca) return false;
      if (dataBusca) return true;
      if (filtroData === 'NOVAS') return a.status === 'PENDENTE' || a.status === 'FUTURA';
      if (filtroData === 'FEITAS') return a.status === 'LANCADA';
      return true;
    });

    const map = new Map<string, AulaChamada[]>();
    for (const aula of filtradas) {
      const list = map.get(aula.data) ?? [];
      list.push(aula);
      map.set(aula.data, list);
    }

    const entries = Array.from(map.entries()).map(([data, aulas]) => ({
      data,
      aulas: aulas.sort((a, b) => a.numeroAula - b.numeroAula),
    }));

    // Em "Já feitas", mostra as mais recentes primeiro para facilitar edição
    if (filtroData === 'FEITAS' && !dataBusca) {
      entries.sort((a, b) => b.data.localeCompare(a.data));
    } else {
      entries.sort((a, b) => a.data.localeCompare(b.data));
    }

    return entries;
  }, [aulasFiltradas, filtroData, dataBusca]);

  const aulasMesmoDia = useMemo(() => {
    if (!aulaAtual) return [];
    return aulasFiltradas
      .filter((a) => a.data === aulaAtual.data)
      .sort((a, b) => a.numeroAula - b.numeroAula);
  }, [aulasFiltradas, aulaAtual]);

  const totaisAula = useMemo(() => {
    let p = 0;
    let f = 0;
    let fj = 0;
    for (const aluno of alunos) {
      const st = draftFreq[aluno.id]?.status ?? 'P';
      if (st === 'P') p += 1;
      else if (st === 'F') f += 1;
      else fj += 1;
    }
    return { p, f, fj };
  }, [alunos, draftFreq]);

  const handleSetStatus = (alunoId: string, status: StatusFrequencia) => {
    setDraftFreq((prev) => ({
      ...prev,
      [alunoId]: {
        status,
        observacao: status === 'FJ' ? (prev[alunoId]?.observacao ?? '') : '',
      },
    }));
    setDirty(true);
  };

  const handleSetObservacao = (alunoId: string, observacao: string) => {
    setDraftFreq((prev) => ({
      ...prev,
      [alunoId]: {
        status: prev[alunoId]?.status ?? 'FJ',
        observacao,
      },
    }));
    setDirty(true);
  };

  const handleMarcarTodosPresentes = () => {
    const proximo: Record<string, DraftAlunoFreq> = {};
    for (const aluno of alunos) {
      proximo[aluno.id] = { status: 'P', observacao: '' };
    }
    setDraftFreq(proximo);
    setDirty(true);
  };

  const handleSalvar = () => {
    if (!aulaAtual) return;
    const registros = alunos.map((aluno) => {
      const item = draftFreq[aluno.id] ?? { status: 'P' as StatusFrequencia, observacao: '' };
      return {
        alunoId: aluno.id,
        status: item.status,
        observacaoJustificativa: item.status === 'FJ' ? item.observacao.trim() : undefined,
      };
    });
    onSalvarChamada(aulaAtual.id, conteudo.trim(), registros);
    setDirty(false);
  };

  // ============================================================================
  // PASSO 3A: SELEÇÃO SIMPLIFICADA DE DATA
  // ============================================================================
  if (!aulaAtual) {
    const pendentesCount = aulasFiltradas.filter((a) => a.status === 'PENDENTE').length;
    const feitasCount = aulasFiltradas.filter((a) => a.status === 'LANCADA').length;

    return (
      <div className="bg-[var(--c-surface)] border border-[var(--c-line)] rounded-2xl p-4 md:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-fg">Selecione a data</h3>
            <p className="text-xs text-muted">
              Clique em uma data para fazer uma nova chamada ou editar uma chamada já salva.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex bg-[var(--c-app)] border border-[var(--c-line)] rounded-xl p-1 gap-1">
              <button
                type="button"
                onClick={() => {
                  setDataBusca('');
                  setFiltroData('NOVAS');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  filtroData === 'NOVAS' && !dataBusca
                    ? 'bg-[var(--c-accent)] text-white'
                    : 'text-muted hover:text-fg'
                }`}
              >
                Novas {pendentesCount > 0 ? `(${pendentesCount})` : ''}
              </button>
              <button
                type="button"
                onClick={() => {
                  setDataBusca('');
                  setFiltroData('FEITAS');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  filtroData === 'FEITAS' && !dataBusca
                    ? 'bg-[var(--c-accent)] text-white'
                    : 'text-muted hover:text-fg'
                }`}
              >
                Já feitas ({feitasCount})
              </button>
              <button
                type="button"
                onClick={() => {
                  setDataBusca('');
                  setFiltroData('TODAS');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  filtroData === 'TODAS' && !dataBusca
                    ? 'bg-[var(--c-accent)] text-white'
                    : 'text-muted hover:text-fg'
                }`}
              >
                Todas
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="relative">
                <Calendar className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  aria-label="Escolher data no calendário"
                  value={dataBusca}
                  onChange={(e) => setDataBusca(e.target.value)}
                  className="bg-[var(--c-app)] border border-[var(--c-line)] rounded-xl pl-8 pr-3 py-1.5 text-xs font-semibold text-fg focus:outline-none focus:border-[var(--c-accent)] cursor-pointer"
                />
              </div>
              {dataBusca && (
                <button
                  type="button"
                  onClick={() => setDataBusca('')}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-[var(--c-app)] border border-[var(--c-line)] text-fg-2 hover:text-fg cursor-pointer"
                >
                  Limpar
                </button>
              )}
            </div>
          </div>
        </div>

        {gruposPorData.length === 0 ? (
          <div className="bg-[var(--c-app)] border border-[var(--c-line)] rounded-2xl p-8 text-center space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-[var(--c-accent)]/10 text-[var(--c-accent)] flex items-center justify-center mx-auto">
              <CalendarX2 className="w-5 h-5" />
            </div>
            {dataBusca ? (
              <>
                <p className="text-sm font-bold text-fg">
                  Nenhuma aula prevista para {formatarDataCompleta(dataBusca)}
                </p>
                <button
                  type="button"
                  onClick={() => onCriarChamadaNaData(dataBusca)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[var(--c-accent)] hover:bg-[var(--c-accent-hover)] text-white transition-colors cursor-pointer"
                >
                  <CalendarPlus className="w-4 h-4" />
                  <span>Fazer chamada nesta data</span>
                </button>
              </>
            ) : (
              <p className="text-xs text-muted">
                Nenhuma data encontrada neste filtro.
              </p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {gruposPorData.map((grupo) => {
              const temPendente = grupo.aulas.some((a) => a.status === 'PENDENTE');
              const todasSalvas = grupo.aulas.every((a) => a.status === 'LANCADA');

              return (
                <div
                  key={grupo.data}
                  className={`bg-[var(--c-app)] border rounded-2xl p-3.5 space-y-2.5 transition-colors ${
                    temPendente
                      ? 'border-[var(--c-warn)]/40'
                      : todasSalvas
                        ? 'border-[var(--c-good)]/30'
                        : 'border-[var(--c-line)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-fg tabular-nums">
                        {formatarDataCurta(grupo.data)}
                      </span>
                      <span className="text-xs font-semibold text-muted">
                        {formatarDiaSemanaCurto(grupo.data)}
                      </span>
                    </div>

                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                        todasSalvas
                          ? 'bg-[var(--c-good)]/15 text-[var(--c-good)]'
                          : temPendente
                            ? 'bg-[var(--c-warn)]/15 text-[var(--c-warn)]'
                            : 'bg-zinc-800 text-muted'
                      }`}
                    >
                      {todasSalvas ? 'Salva' : temPendente ? 'Pendente' : 'Futura'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {grupo.aulas.map((aula) => {
                      const salva = aula.status === 'LANCADA';
                      return (
                        <button
                          key={aula.id}
                          type="button"
                          onClick={() => onSelectAula(aula.id)}
                          className={`flex-1 min-w-[96px] px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-between gap-1.5 ${
                            salva
                              ? 'bg-[var(--c-surface)] border-[var(--c-good)]/30 text-fg-2 hover:border-[var(--c-good)] hover:text-fg'
                              : 'bg-[var(--c-surface)] border-[var(--c-line)] text-white hover:border-[var(--c-accent)] hover:bg-[var(--c-accent)]/10'
                          }`}
                        >
                          <span>Aula {aula.numeroAula}</span>
                          <span
                            className={`text-xs font-semibold ${
                              salva ? 'text-[var(--c-good)]' : 'text-[var(--c-accent)]'
                            }`}
                          >
                            {salva ? 'Editar' : 'Fazer'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // PASSO 4: LISTA DE CHAMADA DA DATA SELECIONADA
  // ============================================================================
  const ehEdicao = aulaAtual.status === 'LANCADA';

  return (
    <div className="bg-[var(--c-surface)] border border-[var(--c-line)] rounded-2xl overflow-hidden">
      {/* Cabeçalho simples da chamada */}
      <div className="p-4 md:p-5 border-b border-[var(--c-line)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onSelectAula(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[var(--c-app)] border border-[var(--c-line)] text-fg-2 hover:text-fg hover:border-zinc-500 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Outras datas</span>
            </button>

            <h3 className="text-base font-extrabold text-fg tabular-nums">
              {formatarDataCompleta(aulaAtual.data)} ({formatarDiaSemanaCurto(aulaAtual.data)}) — Aula{' '}
              {aulaAtual.numeroAula}
            </h3>

            <span
              className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                ehEdicao
                  ? 'bg-[var(--c-good)]/15 text-[var(--c-good)] border-[var(--c-good)]/30'
                  : 'bg-[var(--c-warn)]/15 text-[var(--c-warn)] border-[var(--c-warn)]/30'
              }`}
            >
              {ehEdicao ? 'Chamada salva • Editando' : 'Nova chamada'}
            </span>

            {dirty && (
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[var(--c-accent)]/15 text-[var(--c-accent)]">
                Não salvo
              </span>
            )}
          </div>

          {aulasMesmoDia.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-muted mr-1">Aulas deste dia:</span>
              {aulasMesmoDia.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => onSelectAula(a.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    a.id === aulaAtual.id
                      ? 'bg-[var(--c-accent)] text-white'
                      : 'bg-[var(--c-app)] border border-[var(--c-line)] text-fg-2 hover:text-fg'
                  }`}
                >
                  Aula {a.numeroAula} ({a.horarioInicio})
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 bg-[var(--c-app)] border border-[var(--c-line)] rounded-xl px-3 py-2 text-xs font-bold tabular-nums">
            <span className="text-[var(--c-good)]">P: {totaisAula.p}</span>
            <span className="text-zinc-600">|</span>
            <span className="text-[var(--c-bad)]">F: {totaisAula.f}</span>
            <span className="text-zinc-600">|</span>
            <span className="text-[var(--c-warn)]">FJ: {totaisAula.fj}</span>
          </div>

          <button
            type="button"
            onClick={handleMarcarTodosPresentes}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[var(--c-good)]/15 text-[var(--c-good)] border border-[var(--c-good)]/30 hover:bg-[var(--c-good)] hover:text-fg transition-all cursor-pointer"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Todos Presentes</span>
          </button>
        </div>
      </div>

      {/* Lista simplificada de alunos */}
      <div className="divide-y divide-[var(--c-line)]">
        {alunos.map((aluno) => {
          const itemDraft = draftFreq[aluno.id] ?? {
            status: 'P' as StatusFrequencia,
            observacao: '',
          };
          const resumo = resumosFrequencia.get(aluno.id);
          const emRiscoLDB = resumo?.emRiscoLDB ?? false;

          return (
            <div
              key={aluno.id}
              className={`px-4 md:px-5 py-3 transition-colors ${
                itemDraft.status === 'F'
                  ? 'bg-[var(--c-bad)]/[0.05]'
                  : itemDraft.status === 'FJ'
                    ? 'bg-[var(--c-warn)]/[0.05]'
                    : 'hover:bg-fg/[0.02]'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-[var(--c-app)] border border-[var(--c-line)] flex items-center justify-center text-xs font-extrabold text-fg-2 tabular-nums shrink-0">
                    {String(aluno.numeroChamada).padStart(2, '0')}
                  </span>

                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="text-sm font-bold text-fg truncate">
                      {aluno.nomeCompleto}
                    </span>
                    {emRiscoLDB && (
                      <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-[var(--c-bad)]/15 text-[var(--c-bad)] tabular-nums">
                        {resumo?.percentualFrequencia.toFixed(0)}% freq.
                      </span>
                    )}
                  </div>
                </div>

                {/* Toggle P / F / FJ */}
                <div
                  role="group"
                  aria-label={`Frequência de ${aluno.nomeCompleto}`}
                  className="inline-flex items-center gap-1 bg-[var(--c-app)] border border-[var(--c-line)] rounded-xl p-1 shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => handleSetStatus(aluno.id, 'P')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                      itemDraft.status === 'P'
                        ? 'bg-[var(--c-good)] text-fg'
                        : 'text-muted hover:text-fg'
                    }`}
                  >
                    P
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetStatus(aluno.id, 'F')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                      itemDraft.status === 'F'
                        ? 'bg-[var(--c-bad)] text-fg'
                        : 'text-muted hover:text-fg'
                    }`}
                  >
                    F
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetStatus(aluno.id, 'FJ')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                      itemDraft.status === 'FJ'
                        ? 'bg-[var(--c-warn)] text-black'
                        : 'text-muted hover:text-fg'
                    }`}
                  >
                    FJ
                  </button>
                </div>
              </div>

              {itemDraft.status === 'FJ' && (
                <div className="mt-2.5 pl-11">
                  <div className="relative max-w-md">
                    <FileText className="w-3.5 h-3.5 text-[var(--c-warn)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={itemDraft.observacao}
                      onChange={(e) => handleSetObservacao(aluno.id, e.target.value)}
                      placeholder="Justificativa / atestado (opcional)..."
                      className="w-full bg-[var(--c-app)] border border-[var(--c-warn)]/40 rounded-xl pl-9 pr-3 py-1.5 text-xs text-fg placeholder:text-muted focus:outline-none focus:border-[var(--c-warn)]"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Rodapé simples */}
      <div className="p-4 md:p-5 bg-[var(--c-surface)] border-t border-[var(--c-line)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <input
          type="text"
          value={conteudo}
          onChange={(e) => {
            setConteudo(e.target.value);
            setDirty(true);
          }}
          placeholder="Conteúdo da aula (opcional)..."
          className="flex-1 bg-[var(--c-app)] border border-[var(--c-line)] rounded-xl px-4 py-2.5 text-sm text-fg placeholder:text-muted focus:outline-none focus:border-[var(--c-accent)]"
        />

        <button
          type="button"
          onClick={handleSalvar}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold bg-[var(--c-accent)] hover:bg-[var(--c-accent-hover)] text-white shadow-lg transition-all cursor-pointer shrink-0"
        >
          <Save className="w-4 h-4" />
          <span>{ehEdicao ? 'Salvar Alterações' : 'Salvar Chamada'}</span>
        </button>
      </div>
    </div>
  );
}
