import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import Header from '../components/layout/Header';
import DiarioFilterBar, {
  ModuloDiarioTab,
  VisaoChamadaTab,
} from '../components/diario/DiarioFilterBar';
import ChamadaListaDia from '../components/diario/ChamadaListaDia';
import ChamadaMapaGrid from '../components/diario/ChamadaMapaGrid';
import AulaExtraModal from '../components/diario/AulaExtraModal';
import NotasGrid from '../components/diario/NotasGrid';
import InstrumentoModal from '../components/diario/InstrumentoModal';
import { Notification, UserRole } from '../types';
import {
  AulaChamada,
  DiarioClasseState,
  FrequenciaRegistro,
  NotaAluno,
  PeriodoAula,
  PeriodoLetivo,
  PlanoAvaliacaoItem,
  PlanoAvaliativoConfig,
  ResumoFrequenciaAluno,
  StatusFrequencia,
  TagProvaBase,
} from '../types/diarioClasse';
import { criarEstadoInicialDiario, DATA_REFERENCIA_DEMO } from '../data/diarioClasseMock';
import {
  calcularFrequenciaAluno,
  formatarDataCompleta,
  getIntervaloPeriodo,
} from '../utils/diarioClasseCalc';
import { exportarDiarioCSV, exportarDiarioExcel, LinhaExportacaoDiario } from '../utils/diarioClasseExport';

const STORAGE_KEY = 'aprende_diario_classe_v4';

interface DiarioClasseProps {
  userName: string;
  userRole?: UserRole;
  notifications: Notification[];
  onRemoveNotification: (id: string) => void;
  onMarkAsRead: (id: string) => void;
  onProfileClick: () => void;
  isDarkMode?: boolean;
}

function carregarEstadoDiario(): DiarioClasseState {
  if (typeof window === 'undefined') return criarEstadoInicialDiario();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return criarEstadoInicialDiario();
    const parsed = JSON.parse(raw) as DiarioClasseState;
    if (
      parsed &&
      Array.isArray(parsed.disciplinas) &&
      Array.isArray(parsed.alunos) &&
      Array.isArray(parsed.planoItens)
    ) {
      return parsed;
    }
    return criarEstadoInicialDiario();
  } catch {
    return criarEstadoInicialDiario();
  }
}

export default function DiarioClasse({
  userName,
  userRole,
  notifications,
  onRemoveNotification,
  onMarkAsRead,
  onProfileClick,
}: DiarioClasseProps) {
  const [diarioState, setDiarioState] = useState<DiarioClasseState>(carregarEstadoDiario);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(diarioState));
    } catch {
      // ignora erro de quota
    }
  }, [diarioState]);

  const anoSemestre = '2026 / 1º Semestre';
  const periodo: PeriodoLetivo = 'SEMESTRE';
  const [disciplinaId, setDisciplinaId] = useState<string | null>(null);
  const [moduloAtivo, setModuloAtivo] = useState<ModuloDiarioTab | null>(null);
  const [visaoChamada, setVisaoChamada] = useState<VisaoChamadaTab>('lista');
  const [aulaSelecionadaId, setAulaSelecionadaId] = useState<string | null>(null);

  const [aulaExtraOpen, setAulaExtraOpen] = useState(false);
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [itemEdicao, setItemEdicao] = useState<PlanoAvaliacaoItem | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => setToastMsg(msg);

  useEffect(() => {
    if (!toastMsg) return;
    const timer = window.setTimeout(() => setToastMsg(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toastMsg]);

  const disciplinasDoSemestre = useMemo(
    () => diarioState.disciplinas.filter((d) => d.anoSemestre === anoSemestre),
    [diarioState.disciplinas, anoSemestre],
  );

  const disciplinaAtual = useMemo(() => {
    if (!disciplinaId) return null;
    return disciplinasDoSemestre.find((d) => d.id === disciplinaId) ?? null;
  }, [disciplinasDoSemestre, disciplinaId]);

  const alunosDaDisciplina = useMemo(() => {
    if (!disciplinaAtual) return [];
    return diarioState.alunos
      .filter((a) => a.disciplinaId === disciplinaAtual.id && a.ativo)
      .sort((a, b) => a.numeroChamada - b.numeroChamada);
  }, [diarioState.alunos, disciplinaAtual]);

  const aulasDoPeriodo = useMemo(() => {
    if (!disciplinaAtual) return [];
    return diarioState.aulasChamada
      .filter((a) => {
        if (a.disciplinaId !== disciplinaAtual.id) return false;
        if (periodo !== 'SEMESTRE' && a.periodo !== periodo) return false;
        return true;
      })
      .sort((a, b) => (a.data !== b.data ? a.data.localeCompare(b.data) : a.numeroAula - b.numeroAula));
  }, [diarioState.aulasChamada, disciplinaAtual, periodo]);

  const pendentesCount = useMemo(
    () => aulasDoPeriodo.filter((a) => a.status === 'PENDENTE').length,
    [aulasDoPeriodo],
  );

  const frequenciaPorAulaAluno = useMemo(() => {
    const map = new Map<string, FrequenciaRegistro>();
    for (const reg of diarioState.frequenciaRegistros) {
      map.set(`${reg.aulaChamadaId}::${reg.alunoId}`, reg);
    }
    return map;
  }, [diarioState.frequenciaRegistros]);

  const resumosFrequencia = useMemo(() => {
    const map = new Map<string, ResumoFrequenciaAluno>();
    for (const aluno of alunosDaDisciplina) {
      map.set(
        aluno.id,
        calcularFrequenciaAluno(aluno.id, aulasDoPeriodo, frequenciaPorAulaAluno),
      );
    }
    return map;
  }, [alunosDaDisciplina, aulasDoPeriodo, frequenciaPorAulaAluno]);

  const configPlano: PlanoAvaliativoConfig = useMemo(() => {
    const discId = disciplinaAtual?.id ?? 'disc-es-a';
    return (
      diarioState.planosConfig.find(
        (c) => c.disciplinaId === discId && c.periodo === periodo,
      ) ?? {
        id: `plano-${discId}-${periodo}`,
        disciplinaId: discId,
        periodo,
        regraCalculo: 'media_ponderada',
        criterioTextoLivre: '',
        regraP3: 'substitui_menor_p1_p2',
        permitirP3Aprovados: false,
        limitarPosExameMediaCorte: false,
        notaMinimaAprovacao: 6.0,
      }
    );
  }, [diarioState.planosConfig, disciplinaAtual, periodo]);

  const itensPlano = useMemo(() => {
    if (!disciplinaAtual) return [];
    return diarioState.planoItens
      .filter((i) => i.disciplinaId === disciplinaAtual.id && i.periodo === periodo)
      .sort((a, b) => a.ordem - b.ordem);
  }, [diarioState.planoItens, disciplinaAtual, periodo]);

  const notasPorItemAluno = useMemo(() => {
    const map = new Map<string, NotaAluno>();
    for (const n of diarioState.notasAluno) {
      map.set(`${n.avaliacaoItemId}::${n.alunoId}`, n);
    }
    return map;
  }, [diarioState.notasAluno]);

  const p3PorAluno = useMemo(() => {
    const map = new Map<string, number | null>();
    if (!disciplinaAtual) return map;
    for (const s of diarioState.notasSubstitutiva) {
      if (s.disciplinaId === disciplinaAtual.id && s.periodo === periodo) {
        map.set(s.alunoId, s.nota);
      }
    }
    return map;
  }, [diarioState.notasSubstitutiva, disciplinaAtual, periodo]);

  // ============================================================================
  // MUTAÇÕES — CHAMADA (FREQUÊNCIA)
  // ============================================================================
  const handleSalvarChamada = (
    aulaId: string,
    conteudoMinistrado: string,
    registros: Array<{ alunoId: string; status: StatusFrequencia; observacaoJustificativa?: string }>,
  ) => {
    setDiarioState((prev) => {
      const aulasAtualizadas = prev.aulasChamada.map((a) =>
        a.id === aulaId
          ? {
              ...a,
              status: 'LANCADA' as const,
              conteudoMinistrado,
              lancadoEm: new Date().toISOString(),
            }
          : a,
      );

      const outrosRegistros = prev.frequenciaRegistros.filter((f) => f.aulaChamadaId !== aulaId);
      const novosRegistros: FrequenciaRegistro[] = registros.map((reg) => ({
        id: `freq-${aulaId}-${reg.alunoId}`,
        aulaChamadaId: aulaId,
        alunoId: reg.alunoId,
        status: reg.status,
        observacaoJustificativa: reg.observacaoJustificativa,
      }));

      return {
        ...prev,
        aulasChamada: aulasAtualizadas,
        frequenciaRegistros: [...outrosRegistros, ...novosRegistros],
      };
    });

    const aula = aulasDoPeriodo.find((a) => a.id === aulaId);
    showToast(
      `Chamada salva (${aula ? `${formatarDataCompleta(aula.data)} - Aula ${aula.numeroAula}` : 'aula'}).`,
    );
  };

  const handleToggleCelulaMapa = (aulaId: string, alunoId: string) => {
    if (!disciplinaAtual) return;
    setDiarioState((prev) => {
      const aulaAlvo = prev.aulasChamada.find((a) => a.id === aulaId);
      const itemExistente = prev.frequenciaRegistros.find(
        (f) => f.aulaChamadaId === aulaId && f.alunoId === alunoId,
      );

      const proximoStatus: StatusFrequencia = !itemExistente
        ? 'F'
        : itemExistente.status === 'P'
          ? 'F'
          : itemExistente.status === 'F'
            ? 'FJ'
            : 'P';

      let novosRegistros = [...prev.frequenciaRegistros];
      const jaTemRegistros = novosRegistros.some((f) => f.aulaChamadaId === aulaId);

      if (!jaTemRegistros) {
        const alunosDisc = prev.alunos.filter(
          (al) => al.disciplinaId === disciplinaAtual.id && al.ativo,
        );
        for (const al of alunosDisc) {
          novosRegistros.push({
            id: `freq-${aulaId}-${al.id}`,
            aulaChamadaId: aulaId,
            alunoId: al.id,
            status: al.id === alunoId ? proximoStatus : 'P',
          });
        }
      } else if (itemExistente) {
        novosRegistros = novosRegistros.map((f) =>
          f.aulaChamadaId === aulaId && f.alunoId === alunoId
            ? {
                ...f,
                status: proximoStatus,
                observacaoJustificativa:
                  proximoStatus === 'FJ' ? f.observacaoJustificativa : undefined,
              }
            : f,
        );
      } else {
        novosRegistros.push({
          id: `freq-${aulaId}-${alunoId}`,
          aulaChamadaId: aulaId,
          alunoId,
          status: proximoStatus,
        });
      }

      const aulasAtualizadas = prev.aulasChamada.map((a) =>
        a.id === aulaId && a.status !== 'LANCADA'
          ? {
              ...a,
              status: 'LANCADA' as const,
              conteudoMinistrado:
                a.conteudoMinistrado ||
                `Registro efetuado via Mapa de Frequência (Aula ${aulaAlvo?.numeroAula ?? 1})`,
              lancadoEm: new Date().toISOString(),
            }
          : a,
      );

      return {
        ...prev,
        aulasChamada: aulasAtualizadas,
        frequenciaRegistros: novosRegistros,
      };
    });
  };

  const handleUpdateJustificativaFJ = (aulaId: string, alunoId: string, observacao: string) => {
    setDiarioState((prev) => ({
      ...prev,
      frequenciaRegistros: prev.frequenciaRegistros.map((f) =>
        f.aulaChamadaId === aulaId && f.alunoId === alunoId
          ? { ...f, observacaoJustificativa: observacao }
          : f,
      ),
    }));
    showToast('Justificativa de falta atualizada.');
  };

  const handleCriarAulaExtra = (payload: {
    data: string;
    periodo: PeriodoAula;
    numeroAula: number;
    horarioInicio: string;
    horarioFim: string;
    conteudoMinistrado: string;
  }) => {
    if (!disciplinaAtual) return;
    const novaAulaId = `aula-extra-${disciplinaAtual.id}-${Date.now()}`;
    const novaAula: AulaChamada = {
      id: novaAulaId,
      disciplinaId: disciplinaAtual.id,
      periodo: payload.periodo,
      data: payload.data,
      numeroAula: payload.numeroAula,
      horarioInicio: payload.horarioInicio,
      horarioFim: payload.horarioFim,
      tipo: 'EXTRA_REPOSICAO',
      status: 'PENDENTE',
      conteudoMinistrado: payload.conteudoMinistrado,
      justificativaExtra: payload.conteudoMinistrado,
    };

    setDiarioState((prev) => ({
      ...prev,
      aulasChamada: [...prev.aulasChamada, novaAula],
    }));
    setAulaSelecionadaId(novaAulaId);
    setVisaoChamada('lista');
    showToast(`Aula extra aberta em ${formatarDataCompleta(payload.data)}.`);
  };

  const handleCriarChamadaNaData = (dataIso: string) => {
    if (!disciplinaAtual) return;
    const intervalo1B = getIntervaloPeriodo(anoSemestre, '1B');
    const periodoAula: PeriodoAula = dataIso <= intervalo1B.fim ? '1B' : '2B';
    const novaAulaId = `aula-extra-${disciplinaAtual.id}-${Date.now()}`;
    const novaAula: AulaChamada = {
      id: novaAulaId,
      disciplinaId: disciplinaAtual.id,
      periodo: periodoAula,
      data: dataIso,
      numeroAula: 1,
      horarioInicio: '08:00',
      horarioFim: '08:50',
      tipo: 'EXTRA_REPOSICAO',
      status: 'PENDENTE',
      conteudoMinistrado: '',
    };

    setDiarioState((prev) => ({
      ...prev,
      aulasChamada: [...prev.aulasChamada, novaAula],
    }));
    setAulaSelecionadaId(novaAulaId);
    setVisaoChamada('lista');
  };

  // ============================================================================
  // MUTAÇÕES — PLANO AVALIATIVO E NOTAS
  // ============================================================================
  const upsertPlanoConfig = (patch: Partial<PlanoAvaliativoConfig>) => {
    if (!disciplinaAtual) return;
    setDiarioState((prev) => {
      const idx = prev.planosConfig.findIndex(
        (c) => c.disciplinaId === disciplinaAtual.id && c.periodo === periodo,
      );
      if (idx === -1) {
        return {
          ...prev,
          planosConfig: [...prev.planosConfig, { ...configPlano, ...patch }],
        };
      }
      const next = [...prev.planosConfig];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, planosConfig: next };
    });
  };

  const handleSaveItemPlano = (payload: {
    id?: string;
    sigla: string;
    nomeDescricao: string;
    dataPrevista: string;
    peso: number;
    valorMaximo: number;
    tagProvaBase: TagProvaBase | null;
  }) => {
    if (!disciplinaAtual) return;
    if (payload.id) {
      setDiarioState((prev) => ({
        ...prev,
        planoItens: prev.planoItens.map((item) =>
          item.id === payload.id
            ? {
                ...item,
                sigla: payload.sigla,
                nomeDescricao: payload.nomeDescricao,
                dataPrevista: payload.dataPrevista,
                peso: payload.peso,
                valorMaximo: payload.valorMaximo,
                tagProvaBase: payload.tagProvaBase,
              }
            : item,
        ),
      }));
      showToast(`Avaliação "${payload.sigla}" atualizada no plano.`);
      return;
    }

    const novaOrdem = itensPlano.reduce((max, i) => Math.max(max, i.ordem), 0) + 1;
    const novoItem: PlanoAvaliacaoItem = {
      id: `item-${disciplinaAtual.id}-${periodo}-${Date.now()}`,
      disciplinaId: disciplinaAtual.id,
      periodo,
      sigla: payload.sigla,
      nomeDescricao: payload.nomeDescricao,
      dataPrevista: payload.dataPrevista,
      peso: payload.peso,
      valorMaximo: payload.valorMaximo,
      tagProvaBase: payload.tagProvaBase,
      ordem: novaOrdem,
    };

    setDiarioState((prev) => ({
      ...prev,
      planoItens: [...prev.planoItens, novoItem],
    }));
    showToast(`Coluna "${payload.sigla}" adicionada ao Plano Avaliativo.`);
  };

  const handleRemoveItemPlano = (itemId: string) => {
    const alvo = itensPlano.find((i) => i.id === itemId);
    setDiarioState((prev) => ({
      ...prev,
      planoItens: prev.planoItens.filter((i) => i.id !== itemId),
      notasAluno: prev.notasAluno.filter((n) => n.avaliacaoItemId !== itemId),
    }));
    showToast(`Avaliação "${alvo?.sigla ?? ''}" removida do plano.`);
  };

  const handleMoveItemPlano = (itemId: string, direction: -1 | 1) => {
    const idx = itensPlano.findIndex((i) => i.id === itemId);
    const targetIdx = idx + direction;
    if (idx === -1 || targetIdx < 0 || targetIdx >= itensPlano.length) return;

    const reordenados = [...itensPlano];
    const [removido] = reordenados.splice(idx, 1);
    reordenados.splice(targetIdx, 0, removido);

    const ordemMap = new Map<string, number>();
    reordenados.forEach((item, pos) => ordemMap.set(item.id, pos + 1));

    setDiarioState((prev) => ({
      ...prev,
      planoItens: prev.planoItens.map((item) =>
        ordemMap.has(item.id) ? { ...item, ordem: ordemMap.get(item.id)! } : item,
      ),
    }));
  };

  const handleChangeNota = (itemId: string, alunoId: string, nota: number | null) => {
    setDiarioState((prev) => {
      const idx = prev.notasAluno.findIndex(
        (n) => n.avaliacaoItemId === itemId && n.alunoId === alunoId,
      );
      if (idx === -1) {
        return {
          ...prev,
          notasAluno: [
            ...prev.notasAluno,
            {
              id: `nota-${itemId}-${alunoId}`,
              avaliacaoItemId: itemId,
              alunoId,
              nota,
            },
          ],
        };
      }
      const next = [...prev.notasAluno];
      next[idx] = { ...next[idx], nota };
      return { ...prev, notasAluno: next };
    });
  };

  const handleChangeObservacaoNota = (itemId: string, alunoId: string, observacao: string) => {
    setDiarioState((prev) => {
      const idx = prev.notasAluno.findIndex(
        (n) => n.avaliacaoItemId === itemId && n.alunoId === alunoId,
      );
      if (idx === -1) {
        return {
          ...prev,
          notasAluno: [
            ...prev.notasAluno,
            {
              id: `nota-${itemId}-${alunoId}`,
              avaliacaoItemId: itemId,
              alunoId,
              nota: null,
              observacao: observacao || undefined,
            },
          ],
        };
      }
      const next = [...prev.notasAluno];
      next[idx] = { ...next[idx], observacao: observacao || undefined };
      return { ...prev, notasAluno: next };
    });
    showToast('Observação da nota salva.');
  };

  const handleChangeP3 = (alunoId: string, nota: number | null) => {
    if (!disciplinaAtual) return;
    setDiarioState((prev) => {
      const idx = prev.notasSubstitutiva.findIndex(
        (s) =>
          s.disciplinaId === disciplinaAtual.id &&
          s.periodo === periodo &&
          s.alunoId === alunoId,
      );
      if (idx === -1) {
        return {
          ...prev,
          notasSubstitutiva: [
            ...prev.notasSubstitutiva,
            {
              id: `sub-${disciplinaAtual.id}-${periodo}-${alunoId}`,
              disciplinaId: disciplinaAtual.id,
              periodo,
              alunoId,
              nota,
            },
          ],
        };
      }
      const next = [...prev.notasSubstitutiva];
      next[idx] = { ...next[idx], nota };
      return { ...prev, notasSubstitutiva: next };
    });
  };

  const handleSalvarNotas = () => {
    if (!disciplinaAtual) return;
    upsertPlanoConfig({ ultimaAlteracaoEm: new Date().toISOString() });
    showToast(`Notas de ${disciplinaAtual.turmaCodigo} salvas.`);
  };

  const handleExportarExcel = (linhas: LinhaExportacaoDiario[]) => {
    if (!disciplinaAtual) return;
    exportarDiarioExcel({
      disciplina: disciplinaAtual,
      periodo,
      config: configPlano,
      itensPlano,
      linhas,
    });
    showToast('Planilha Excel (.xlsx) exportada.');
  };

  const handleExportarCSV = (linhas: LinhaExportacaoDiario[]) => {
    if (!disciplinaAtual) return;
    exportarDiarioCSV({
      disciplina: disciplinaAtual,
      periodo,
      config: configPlano,
      itensPlano,
      linhas,
    });
    showToast('Arquivo CSV do Diário exportado.');
  };

  return (
    <div className="space-y-6 pb-12">
      <Header
        title="Diário de Classe Digital"
        userName={userName}
        userRole={userRole}
        onProfileClick={onProfileClick}
        notifications={notifications}
        onRemoveNotification={onRemoveNotification}
        onMarkAsRead={onMarkAsRead}
      />

      <div className="bg-surface rounded-2xl p-4 md:p-6 space-y-5">
        <DiarioFilterBar
          disciplinas={disciplinasDoSemestre}
          disciplinaId={disciplinaId}
          onSelectDisciplinaId={(id) => {
            setDisciplinaId(id);
            setAulaSelecionadaId(null);
          }}
          moduloAtivo={moduloAtivo}
          onChangeModulo={(tab) => {
            setModuloAtivo(tab);
            if (tab === 'chamada') {
              setVisaoChamada('lista');
              setAulaSelecionadaId(null);
            }
          }}
          visaoChamada={visaoChamada}
          onChangeVisaoChamada={(v) => {
            setVisaoChamada(v);
            if (v === 'lista' && !aulaSelecionadaId) {
              setAulaSelecionadaId(null);
            }
          }}
          pendentesCount={pendentesCount}
          onOpenAulaExtra={() => setAulaExtraOpen(true)}
        />

        {disciplinaAtual && moduloAtivo === 'chamada' && (
          visaoChamada === 'lista' ? (
            <ChamadaListaDia
              aulasFiltradas={aulasDoPeriodo}
              aulaSelecionadaId={aulaSelecionadaId}
              onSelectAula={setAulaSelecionadaId}
              onCriarChamadaNaData={handleCriarChamadaNaData}
              alunos={alunosDaDisciplina}
              frequenciaPorAulaAluno={frequenciaPorAulaAluno}
              resumosFrequencia={resumosFrequencia}
              onSalvarChamada={handleSalvarChamada}
            />
          ) : (
            <ChamadaMapaGrid
              aulasFiltradas={aulasDoPeriodo}
              alunos={alunosDaDisciplina}
              frequenciaPorAulaAluno={frequenciaPorAulaAluno}
              resumosFrequencia={resumosFrequencia}
              onToggleCelula={handleToggleCelulaMapa}
              onUpdateJustificativaFJ={handleUpdateJustificativaFJ}
              onAbrirAulaNaLista={(id) => {
                setAulaSelecionadaId(id);
                setVisaoChamada('lista');
              }}
            />
          )
        )}

        {disciplinaAtual && moduloAtivo === 'notas' && (
          <NotasGrid
            disciplina={disciplinaAtual}
            periodo={periodo}
            alunos={alunosDaDisciplina}
            config={configPlano}
            itensPlano={itensPlano}
            notasPorItemAluno={notasPorItemAluno}
            p3PorAluno={p3PorAluno}
            resumosFrequencia={resumosFrequencia}
            onChangeConfig={upsertPlanoConfig}
            onAddItemPlano={() => {
              setItemEdicao(null);
              setItemModalOpen(true);
            }}
            onEditItemPlano={(item) => {
              setItemEdicao(item);
              setItemModalOpen(true);
            }}
            onRemoveItemPlano={handleRemoveItemPlano}
            onMoveItemPlano={handleMoveItemPlano}
            onChangeNota={handleChangeNota}
            onChangeObservacaoNota={handleChangeObservacaoNota}
            onChangeP3={handleChangeP3}
            onSalvarNotas={handleSalvarNotas}
            onExportarExcel={handleExportarExcel}
            onExportarCSV={handleExportarCSV}
          />
        )}
      </div>

      {disciplinaAtual && (
        <>
          <AulaExtraModal
            isOpen={aulaExtraOpen}
            onClose={() => setAulaExtraOpen(false)}
            disciplinaLabel={disciplinaAtual.labelCompleto}
            periodoAtual={periodo}
            dataPadrao={DATA_REFERENCIA_DEMO}
            onConfirm={handleCriarAulaExtra}
          />

          <InstrumentoModal
            isOpen={itemModalOpen}
            onClose={() => {
              setItemModalOpen(false);
              setItemEdicao(null);
            }}
            disciplinaLabel={disciplinaAtual.labelCompleto}
            periodo={periodo}
            regraCalculo={configPlano.regraCalculo}
            itemEdicao={itemEdicao}
            dataPadrao={DATA_REFERENCIA_DEMO}
            onSave={handleSaveItemPlano}
          />
        </>
      )}

      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[var(--c-surface)] border border-[var(--c-good)]/50 text-fg shadow-2xl text-xs font-bold"
        >
          <CheckCircle2 className="w-4 h-4 text-[var(--c-good)] shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
