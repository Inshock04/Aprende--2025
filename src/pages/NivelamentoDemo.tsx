import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  Cpu,
  EyeOff,
  FlaskConical,
  Lock,
  Maximize2,
  Play,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import Header from '../components/layout/Header';
import DiagnosticoStep from '../components/nivelamento/DiagnosticoStep';
import NivelamentoStepper, {
  EtapaNivelamento,
} from '../components/nivelamento/NivelamentoStepper';
import NivelamentoTeacherManager from '../components/nivelamento/NivelamentoTeacherManager';
import PlanoEstudoStep from '../components/nivelamento/PlanoEstudoStep';
import ProvaStep from '../components/nivelamento/ProvaStep';
import {
  AlternativaId,
  avaliarProvaNivelamentoLocal,
  DiagnosticoNivelamento,
  gerarTrilhaNivelamentoApi,
  PROVA_NIVELAMENTO_LOCAL,
  TrilhaPersonalizadaPorGaps,
} from '../lib/nivelamentoApi';
import {
  AplicacaoNivelamentoRegistro,
  deleteProvaNivelamento,
  getProvasNivelamento,
  getSubmissoesNivelamento,
  NIVELAMENTO_UPDATED_EVENT,
  NivelamentoViolacao,
  ProvaNivelamentoConfig,
  saveProvaNivelamento,
  saveSubmissaoNivelamento,
  updateStatusProvaNivelamento,
} from '../lib/nivelamentoStore';
import {
  AuthUser,
  Notification,
  SchoolClass,
  Subject,
  UserRole,
} from '../types';

interface NivelamentoDemoProps {
  userName: string;
  userRole?: UserRole;
  currentUser?: AuthUser | null;
  subjects?: Subject[];
  classes?: SchoolClass[];
  notifications: Notification[];
  onRemoveNotification: (id: string) => void;
  onMarkAsRead: (id: string) => void;
  onProfileClick: () => void;
  isDarkMode?: boolean;
}

const PRESET_COM_GAPS: Readonly<Record<string, AlternativaId>> = {
  'niv-q1': 'a',
  'niv-q2': 'c',
  'niv-q3': 'a',
  'niv-q4': 'a',
  'niv-q5': 'b',
  'niv-q6': 'c',
};

const PRESET_GABARITO: Readonly<Record<string, AlternativaId>> = {
  'niv-q1': 'c',
  'niv-q2': 'c',
  'niv-q3': 'b',
  'niv-q4': 'c',
  'niv-q5': 'b',
  'niv-q6': 'c',
};

export default function NivelamentoDemo({
  userName,
  userRole,
  currentUser,
  subjects = [],
  classes = [],
  notifications,
  onRemoveNotification,
  onMarkAsRead,
  onProfileClick,
}: NivelamentoDemoProps) {
  const isTeacherOrAdmin =
    userRole === 'teacher' || userRole === 'admin' || userRole === 'super_admin';
  const institutionId = currentUser?.institutionId;

  const [teacherMode, setTeacherMode] = useState<'gerenciar' | 'executar'>(
    isTeacherOrAdmin ? 'gerenciar' : 'executar',
  );

  const [provas, setProvas] = useState<ProvaNivelamentoConfig[]>(() =>
    getProvasNivelamento(institutionId),
  );
  const [submissoes, setSubmissoes] = useState<AplicacaoNivelamentoRegistro[]>(
    () => getSubmissoesNivelamento(institutionId),
  );
  const [selectedProvaId, setSelectedProvaId] = useState<string | null>(null);

  useEffect(() => {
    const syncStore = () => {
      setProvas(getProvasNivelamento(institutionId));
      setSubmissoes(getSubmissoesNivelamento(institutionId));
    };
    syncStore();
    window.addEventListener(NIVELAMENTO_UPDATED_EVENT, syncStore);
    window.addEventListener('storage', syncStore);
    return () => {
      window.removeEventListener(NIVELAMENTO_UPDATED_EVENT, syncStore);
      window.removeEventListener('storage', syncStore);
    };
  }, [institutionId]);

  const provasDisponiveisAluno = useMemo(() => {
    const aplicadas = provas.filter((p) => p.status === 'aplicada');
    if (isTeacherOrAdmin) return aplicadas;
    if (!currentUser) return aplicadas;

    const filtradas = aplicadas.filter((p) => {
      const matchTurma = currentUser.classId && p.turmaId === currentUser.classId;
      const matchDisc =
        p.disciplinaId &&
        (currentUser.enrolledSubjectIds ?? []).includes(p.disciplinaId);
      return Boolean(matchTurma || matchDisc);
    });

    return filtradas.length > 0 ? filtradas : aplicadas;
  }, [provas, isTeacherOrAdmin, currentUser]);

  const provaAtiva = useMemo(() => {
    if (selectedProvaId) {
      const found = provas.find((p) => p.id === selectedProvaId);
      if (found) return found;
    }
    return provasDisponiveisAluno[0] ?? null;
  }, [selectedProvaId, provas, provasDisponiveisAluno]);

  const questoesAtivas = useMemo(
    () =>
      provaAtiva && provaAtiva.questoes.length > 0
        ? provaAtiva.questoes
        : PROVA_NIVELAMENTO_LOCAL,
    [provaAtiva],
  );

  // Estados de execução
  const [provaIniciada, setProvaIniciada] = useState(false);
  const [etapaAtual, setEtapaAtual] = useState<EtapaNivelamento>(1);
  const [indiceQuestao, setIndiceQuestao] = useState(0);
  const [respostas, setRespostas] = useState<
    Record<string, AlternativaId | undefined>
  >({});
  const [tempoRestanteSegundos, setTempoRestanteSegundos] = useState<
    number | null
  >(null);
  const [violacoes, setViolacoes] = useState<NivelamentoViolacao[]>([]);
  const [motivoEncerramento, setMotivoEncerramento] = useState<string | null>(
    null,
  );

  const [diagnostico, setDiagnostico] = useState<DiagnosticoNivelamento | null>(
    null,
  );
  const [trilha, setTrilha] = useState<TrilhaPersonalizadaPorGaps | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [usedFallback, setUsedFallback] = useState(false);
  const [fallbackReason, setFallbackReason] = useState<string | null>(null);

  const respostasRef = useRef(respostas);
  respostasRef.current = respostas;
  const violacoesRef = useRef(violacoes);
  violacoesRef.current = violacoes;
  const lastViolationTsRef = useRef(0);
  const finalizedGuardRef = useRef(false);

  const etapaMaximaLiberada: EtapaNivelamento = trilha
    ? 3
    : diagnostico
      ? 2
      : 1;

  const finalizarExecucao = useCallback(
    (opcoes?: {
      encerradaPorViolacao?: boolean;
      encerradaPorTempo?: boolean;
      motivo?: string;
      violacoesAtuais?: NivelamentoViolacao[];
    }) => {
      if (finalizedGuardRef.current) return;
      finalizedGuardRef.current = true;

      const respostasSnapshot = respostasRef.current;
      const meta = provaAtiva
        ? { provaId: provaAtiva.id, tituloProva: provaAtiva.titulo }
        : undefined;
      const resultado = avaliarProvaNivelamentoLocal(
        respostasSnapshot,
        questoesAtivas,
        meta,
      );

      const violacoesFinal =
        opcoes?.violacoesAtuais ?? violacoesRef.current;

      if (provaAtiva) {
        const novoRegistro: AplicacaoNivelamentoRegistro = {
          id: `niv-sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          provaId: provaAtiva.id,
          alunoId: currentUser?.id,
          alunoNome: userName,
          turmaNome: provaAtiva.turmaNome,
          percentualAcerto: resultado.percentual_acerto,
          totalAcertos: resultado.total_acertos,
          totalQuestoes: resultado.total_questoes,
          gapsPrincipais: resultado.gaps_detectados.map((g) => g.topico_gap),
          violacoesSeguranca: violacoesFinal,
          encerradaPorViolacao: Boolean(opcoes?.encerradaPorViolacao),
          encerradaPorTempo: Boolean(opcoes?.encerradaPorTempo),
          finalizadaEm: new Date().toISOString(),
        };
        setSubmissoes(saveSubmissaoNivelamento(novoRegistro, institutionId));
      }

      if (typeof document !== 'undefined' && document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => undefined);
      }

      setMotivoEncerramento(opcoes?.motivo ?? null);
      setProvaIniciada(false);
      setTempoRestanteSegundos(null);
      setDiagnostico(resultado);
      setTrilha(null);
      setUsedFallback(false);
      setFallbackReason(null);
      setEtapaAtual(2);
    },
    [provaAtiva, questoesAtivas, currentUser?.id, userName, institutionId],
  );

  const finalizarExecucaoRef = useRef(finalizarExecucao);
  finalizarExecucaoRef.current = finalizarExecucao;

  // Cronômetro regressivo quando a prova está em andamento
  useEffect(() => {
    if (!provaAtiva || !provaIniciada || etapaAtual !== 1) return;

    const interval = window.setInterval(() => {
      setTempoRestanteSegundos((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          window.clearInterval(interval);
          window.setTimeout(() => {
            finalizarExecucaoRef.current({
              encerradaPorTempo: true,
              motivo:
                'Tempo limite da prova esgotado. Suas respostas foram enviadas automaticamente.',
            });
          }, 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [provaAtiva, provaIniciada, etapaAtual]);

  // Monitoramento de segurança: proibir fechar / minimizar a janela da prova
  useEffect(() => {
    if (!provaAtiva || !provaIniciada || etapaAtual !== 1) return;
    const { proibirFecharJanela, proibirMinimizarJanela, acaoAoViolar } =
      provaAtiva.seguranca;

    if (!proibirFecharJanela && !proibirMinimizarJanela) return;

    const registrarViolacao = (
      tipo: NivelamentoViolacao['tipo'],
      motivo: string,
    ) => {
      if (finalizedGuardRef.current) return;
      const now = Date.now();
      if (now - lastViolationTsRef.current < 800) return;
      lastViolationTsRef.current = now;

      const novaViolacao: NivelamentoViolacao = {
        tipo,
        motivo,
        horario: new Date().toISOString(),
      };
      const proximas = [...violacoesRef.current, novaViolacao];
      violacoesRef.current = proximas;
      setViolacoes(proximas);

      if (acaoAoViolar === 'encerrar_automaticamente' || proximas.length >= 3) {
        const prefixo =
          acaoAoViolar === 'encerrar_automaticamente'
            ? 'Prova encerrada imediatamente por regra de segurança'
            : 'Prova encerrada automaticamente após 3 violações de janela';
        finalizarExecucaoRef.current({
          encerradaPorViolacao: true,
          motivo: `${prefixo}: ${motivo}`,
          violacoesAtuais: proximas,
        });
      }
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!proibirFecharJanela || finalizedGuardRef.current) return;
      e.preventDefault();
      e.returnValue = '';
      registrarViolacao(
        'fechar_janela',
        'Tentativa de fechar ou recarregar a janela da prova.',
      );
    };

    const handlePageHide = () => {
      if (!proibirFecharJanela || finalizedGuardRef.current) return;
      registrarViolacao(
        'fechar_janela',
        'Saída ou fechamento da janela durante a prova.',
      );
    };

    const handleVisibilityChange = () => {
      if (!proibirMinimizarJanela || !document.hidden) return;
      registrarViolacao(
        'minimizar_janela',
        'Janela minimizada ou troca de aba detectada.',
      );
    };

    const handleBlur = () => {
      if (!proibirMinimizarJanela) return;
      registrarViolacao(
        'minimizar_janela',
        'Perda de foco da janela da prova (minimização ou troca de aplicativo).',
      );
    };

    if (proibirFecharJanela) {
      window.addEventListener('beforeunload', handleBeforeUnload);
      window.addEventListener('pagehide', handlePageHide);
    }
    if (proibirMinimizarJanela) {
      document.addEventListener('visibilitychange', handleVisibilityChange);
      window.addEventListener('blur', handleBlur);
    }

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handlePageHide);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
    };
  }, [provaAtiva, provaIniciada, etapaAtual]);

  const handleIniciarProvaAplicada = () => {
    finalizedGuardRef.current = false;
    setRespostas({});
    setIndiceQuestao(0);
    setViolacoes([]);
    violacoesRef.current = [];
    setMotivoEncerramento(null);
    setDiagnostico(null);
    setTrilha(null);
    setEtapaAtual(1);
    setTempoRestanteSegundos(
      provaAtiva ? provaAtiva.duracaoMinutos * 60 : null,
    );
    setProvaIniciada(true);

    if (
      provaAtiva?.seguranca.telaCheiaObrigatoria &&
      typeof document !== 'undefined'
    ) {
      document.documentElement.requestFullscreen?.().catch(() => undefined);
    }
  };

  const handleSelecionarAlternativa = (
    questaoId: string,
    altId: AlternativaId,
  ) => {
    setRespostas((prev) => ({ ...prev, [questaoId]: altId }));
  };

  const handleAplicarSimulacao = (modo: 'gaps' | 'gabarito') => {
    const simuladas: Record<string, AlternativaId> = {};
    questoesAtivas.forEach((q, idx) => {
      const preset = modo === 'gaps' ? PRESET_COM_GAPS[q.id] : PRESET_GABARITO[q.id];
      if (preset) {
        simuladas[q.id] = preset;
      } else if (modo === 'gabarito') {
        simuladas[q.id] = q.alternativa_correta;
      } else {
        const errada: AlternativaId = q.alternativa_correta === 'a' ? 'b' : 'a';
        simuladas[q.id] = idx % 2 === 0 ? errada : q.alternativa_correta;
      }
    });
    setRespostas(simuladas);
    setIndiceQuestao(Math.max(0, questoesAtivas.length - 1));
    setDiagnostico(null);
    setTrilha(null);
    setUsedFallback(false);
    setFallbackReason(null);
  };

  const handleLimparRespostas = () => {
    setRespostas({});
    setIndiceQuestao(0);
    setDiagnostico(null);
    setTrilha(null);
    setUsedFallback(false);
    setFallbackReason(null);
  };

  const handleFinalizarProva = () => {
    finalizarExecucao();
  };

  const handleGerarPlanoIA = async () => {
    setIsGenerating(true);
    const meta = provaAtiva
      ? { provaId: provaAtiva.id, tituloProva: provaAtiva.titulo }
      : undefined;
    const response = await gerarTrilhaNivelamentoApi(
      respostas,
      userName,
      questoesAtivas,
      meta,
    );
    setIsGenerating(false);

    if (response.data) {
      setDiagnostico(response.data.diagnostico);
      setTrilha(response.data.trilha);
      setUsedFallback(Boolean(response.usedFallback));
      setFallbackReason(response.fallbackReason ?? null);
      setEtapaAtual(3);
    }
  };

  const handleReiniciarTudo = () => {
    finalizedGuardRef.current = false;
    setEtapaAtual(1);
    setIndiceQuestao(0);
    setRespostas({});
    setViolacoes([]);
    violacoesRef.current = [];
    setMotivoEncerramento(null);
    setProvaIniciada(false);
    setTempoRestanteSegundos(null);
    setDiagnostico(null);
    setTrilha(null);
    setUsedFallback(false);
    setFallbackReason(null);
  };

  const precisaTelaIntro =
    Boolean(provaAtiva) && !provaIniciada && etapaAtual === 1;

  return (
    <div className="min-h-full rounded-3xl bg-[var(--c-sidebar)] text-fg border border-[var(--c-surface-2)] p-4 sm:p-6 lg:p-8">
      <div className="max-w-5xl mx-auto space-y-6 pb-8">
        <Header
          title="Nivelamento Inteligente"
          subtitle={
            isTeacherOrAdmin
              ? 'Crie provas diagnósticas com trava de janela, escolha turma, tempo e aplique para os alunos.'
              : 'Diagnóstico adaptativo por gaps, subturmas automáticas e trilha sob medida com Gemini'
          }
          userName={userName}
          userRole={userRole}
          notifications={notifications}
          onRemoveNotification={onRemoveNotification}
          onMarkAsRead={onMarkAsRead}
          onProfileClick={onProfileClick}
        />

        {/* Identidade + Seletor de Abas do Professor */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[var(--c-accent)]">
            <Sparkles size={15} />
            <span>Aprende+ Motor de Nivelamento</span>
          </div>

          {isTeacherOrAdmin ? (
            <div className="inline-flex items-center p-1 rounded-xl bg-[var(--c-surface)] border border-[var(--c-surface-2)]">
              <button
                type="button"
                onClick={() => setTeacherMode('gerenciar')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                  teacherMode === 'gerenciar'
                    ? 'bg-[var(--c-accent)] text-accent-fg'
                    : 'text-muted hover:text-fg'
                }`}
              >
                Criar e Aplicar Prova
              </button>
              <button
                type="button"
                onClick={() => setTeacherMode('executar')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                  teacherMode === 'executar'
                    ? 'bg-[var(--c-accent)] text-accent-fg'
                    : 'text-muted hover:text-fg'
                }`}
              >
                <FlaskConical size={13} />
                Testar Fluxo do Aluno
              </button>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
              <Cpu size={14} className="text-[var(--c-accent)]" />
              Gemini 2.5 Flash com Fallback Local
            </span>
          )}
        </div>

        {/* Visão do Professor: Criação, Segurança, Turma, Tempo e Aplicação */}
        {isTeacherOrAdmin && teacherMode === 'gerenciar' ? (
          <NivelamentoTeacherManager
            subjects={subjects}
            classes={classes}
            provas={provas}
            submissoes={submissoes}
            teacherName={userName}
            teacherId={currentUser?.id}
            onSaveProva={(prova) =>
              setProvas(saveProvaNivelamento(prova, institutionId))
            }
            onUpdateStatus={(provaId, status) =>
              setProvas(updateStatusProvaNivelamento(provaId, status, institutionId))
            }
            onDeleteProva={(provaId) => {
              setProvas(deleteProvaNivelamento(provaId, institutionId));
              if (selectedProvaId === provaId) setSelectedProvaId(null);
            }}
            onTestarProva={(prova) => {
              setSelectedProvaId(prova.id);
              handleReiniciarTudo();
              setTeacherMode('executar');
            }}
          />
        ) : (
          <>
            {/* Stepper de 3 Passos */}
            <NivelamentoStepper
              etapaAtual={etapaAtual}
              etapaMaximaLiberada={etapaMaximaLiberada}
              onSelectEtapa={(etapa) => {
                if (!provaIniciada) setEtapaAtual(etapa);
              }}
            />

            {motivoEncerramento && etapaAtual >= 2 && (
              <div className="rounded-2xl bg-red-500/12 border border-red-500/35 p-4 flex items-start gap-3 text-xs text-red-200">
                <AlertTriangle size={18} className="text-red-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-extrabold text-red-300">
                    Avaliação finalizada automaticamente
                  </p>
                  <p className="mt-0.5">{motivoEncerramento}</p>
                </div>
              </div>
            )}

            {/* Tela de Início da Prova Aplicada (quando há prova configurada pelo professor) */}
            {precisaTelaIntro && provaAtiva && (
              <section className="rounded-3xl bg-[var(--c-surface)] border border-[var(--c-surface-2)] p-6 sm:p-8 space-y-6">
                {provasDisponiveisAluno.length > 1 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--c-surface-2)]">
                    <span className="text-xs font-bold text-muted">
                      Selecionar prova aplicada:
                    </span>
                    <select
                      value={provaAtiva.id}
                      onChange={(e) => setSelectedProvaId(e.target.value)}
                      className="rounded-xl bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] px-3.5 py-2 text-xs font-bold text-fg focus:outline-none focus:border-[var(--c-accent)]"
                    >
                      {provasDisponiveisAluno.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.titulo} — {p.turmaNome}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                      Prova Aplicada
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--c-accent)] bg-[var(--c-accent)]/10 border border-[var(--c-accent)]/25 px-2.5 py-1 rounded-full">
                      <Users size={12} />
                      {provaAtiva.turmaNome}
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-fg">
                    {provaAtiva.titulo}
                  </h2>
                  <p className="text-sm text-fg-2 leading-relaxed">
                    {provaAtiva.descricao ||
                      'Leia atentamente cada questão antes de responder.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-2xl bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] p-4">
                    <p className="text-xs font-extrabold text-muted">
                      Tempo Limite
                    </p>
                    <p className="text-lg font-extrabold text-fg mt-1 flex items-center gap-2">
                      <Clock size={16} className="text-[var(--c-accent)]" />
                      {provaAtiva.duracaoMinutos} minutos
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] p-4">
                    <p className="text-xs font-extrabold text-muted">
                      Questões
                    </p>
                    <p className="text-lg font-extrabold text-fg mt-1">
                      {questoesAtivas.length} questão(ões)
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] p-4">
                    <p className="text-xs font-extrabold text-muted">
                      Disciplina
                    </p>
                    <p className="text-sm font-bold text-fg mt-1.5 truncate">
                      {provaAtiva.disciplinaNome}
                    </p>
                  </div>
                </div>

                {(provaAtiva.seguranca.proibirFecharJanela ||
                  provaAtiva.seguranca.proibirMinimizarJanela ||
                  provaAtiva.seguranca.telaCheiaObrigatoria) && (
                  <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-4 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-red-300">
                      <ShieldAlert size={15} />
                      Regras de Segurança Ativas
                    </div>
                    <ul className="space-y-1.5 text-xs text-fg-2">
                      {provaAtiva.seguranca.proibirFecharJanela && (
                        <li className="flex items-center gap-2">
                          <Lock size={13} className="text-red-400 shrink-0" />
                          Proibido fechar ou recarregar a janela durante a avaliação.
                        </li>
                      )}
                      {provaAtiva.seguranca.proibirMinimizarJanela && (
                        <li className="flex items-center gap-2">
                          <EyeOff size={13} className="text-amber-400 shrink-0" />
                          Proibido minimizar a janela, trocar de aba ou sair do foco da prova.
                        </li>
                      )}
                      {provaAtiva.seguranca.telaCheiaObrigatoria && (
                        <li className="flex items-center gap-2">
                          <Maximize2 size={13} className="text-emerald-400 shrink-0" />
                          A prova será iniciada em modo Tela Cheia.
                        </li>
                      )}
                      <li className="text-xs text-red-300 font-bold pt-1">
                        Política:{' '}
                        {provaAtiva.seguranca.acaoAoViolar ===
                        'encerrar_automaticamente'
                          ? 'A prova será encerrada e entregue imediatamente em caso de violação.'
                          : 'Violações são registradas e encerram a prova automaticamente na 3ª ocorrência.'}
                      </li>
                    </ul>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  {isTeacherOrAdmin && (
                    <button
                      type="button"
                      onClick={() => setSelectedProvaId(null)}
                      className="text-xs font-bold text-muted hover:text-fg cursor-pointer"
                    >
                      Usar modelo padrão sem prova aplicada
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleIniciarProvaAplicada}
                    className="ml-auto px-7 py-3.5 rounded-xl text-sm font-extrabold bg-[var(--c-accent)] hover:bg-[var(--c-accent-hover)] text-accent-fg shadow-lg inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Play size={16} fill="currentColor" />
                    Iniciar Prova de Nivelamento
                  </button>
                </div>
              </section>
            )}

            {/* Execução da Etapa 1 */}
            {etapaAtual === 1 && !precisaTelaIntro && (
              <ProvaStep
                questoes={questoesAtivas}
                indiceAtual={indiceQuestao}
                respostas={respostas}
                onSelecionarAlternativa={handleSelecionarAlternativa}
                onMudarIndice={setIndiceQuestao}
                onFinalizarProva={handleFinalizarProva}
                onAplicarSimulacao={handleAplicarSimulacao}
                onLimparRespostas={handleLimparRespostas}
                tituloProva={provaAtiva?.titulo}
                turmaNome={provaAtiva?.turmaNome}
                tempoRestanteSegundos={tempoRestanteSegundos}
                seguranca={provaAtiva?.seguranca}
                violacoes={violacoes}
                mostrarSimulacao={!provaAtiva || isTeacherOrAdmin}
              />
            )}

            {etapaAtual === 2 && diagnostico && (
              <DiagnosticoStep
                diagnostico={diagnostico}
                isGenerating={isGenerating}
                onGerarPlanoIA={handleGerarPlanoIA}
                onVoltarProva={() => setEtapaAtual(1)}
              />
            )}

            {etapaAtual === 3 && trilha && (
              <PlanoEstudoStep
                trilha={trilha}
                usedFallback={usedFallback}
                fallbackReason={fallbackReason}
                onVoltarDiagnostico={() => setEtapaAtual(2)}
                onReiniciarTudo={handleReiniciarTudo}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
