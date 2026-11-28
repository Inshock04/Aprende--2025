import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Edit3,
  EyeOff,
  Lock,
  Maximize2,
  Play,
  Plus,
  RotateCcw,
  Save,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { SchoolClass, Subject } from '../../types';
import {
  AlternativaId,
  PROVA_NIVELAMENTO_LOCAL,
  QuestaoNivelamento,
} from '../../lib/nivelamentoApi';
import {
  AplicacaoNivelamentoRegistro,
  NivelamentoSegurancaConfig,
  ProvaNivelamentoConfig,
} from '../../lib/nivelamentoStore';

interface NivelamentoTeacherManagerProps {
  subjects: Subject[];
  classes: SchoolClass[];
  provas: ProvaNivelamentoConfig[];
  submissoes: AplicacaoNivelamentoRegistro[];
  teacherName: string;
  teacherId?: string;
  onSaveProva: (prova: ProvaNivelamentoConfig) => void;
  onUpdateStatus: (provaId: string, status: ProvaNivelamentoConfig['status']) => void;
  onDeleteProva: (provaId: string) => void;
  onTestarProva: (prova: ProvaNivelamentoConfig) => void;
}

const TEMPO_PRESETS = [15, 20, 30, 45, 60, 90] as const;

export default function NivelamentoTeacherManager({
  subjects,
  classes,
  provas,
  submissoes,
  teacherName,
  teacherId,
  onSaveProva,
  onUpdateStatus,
  onDeleteProva,
  onTestarProva,
}: NivelamentoTeacherManagerProps) {
  const turmaOptions = useMemo(() => {
    if (classes.length > 0) {
      return classes.map((c) => ({
        id: c.id,
        nome: `${c.name}${c.shift ? ` (${c.shift})` : ''}`,
      }));
    }
    if (subjects.length > 0) {
      return subjects.map((s) => ({
        id: s.classId || s.id,
        nome: s.name,
      }));
    }
    return [{ id: 'turma-geral', nome: 'Turma Geral' }];
  }, [classes, subjects]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [titulo, setTitulo] = useState('Prova Diagnóstica de Nivelamento');
  const [descricao, setDescricao] = useState(
    'Avaliação diagnóstica para mapear lacunas de aprendizagem e gerar trilhas personalizadas.',
  );
  const [disciplinaId, setDisciplinaId] = useState<string>(subjects[0]?.id || '');
  const [turmaId, setTurmaId] = useState<string>(
    subjects[0]?.classId || turmaOptions[0]?.id || 'turma-geral',
  );
  const [duracaoMinutos, setDuracaoMinutos] = useState<number>(30);
  const [seguranca, setSeguranca] = useState<NivelamentoSegurancaConfig>({
    proibirFecharJanela: true,
    proibirMinimizarJanela: true,
    acaoAoViolar: 'encerrar_automaticamente',
    telaCheiaObrigatoria: false,
  });
  const [questoes, setQuestoes] = useState<QuestaoNivelamento[]>(() => [
    ...PROVA_NIVELAMENTO_LOCAL,
  ]);

  // Nova questão personalizada
  const [showNovaQuestao, setShowNovaQuestao] = useState(false);
  const [qEnunciado, setQEnunciado] = useState('');
  const [qTopico, setQTopico] = useState('');
  const [qAltA, setQAltA] = useState('');
  const [qAltB, setQAltB] = useState('');
  const [qAltC, setQAltC] = useState('');
  const [qAltD, setQAltD] = useState('');
  const [qCorreta, setQCorreta] = useState<AlternativaId>('a');
  const [qExplicacao, setQExplicacao] = useState('');

  const [feedbackMsg, setFeedbackMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [expandedSubmissoesProvaId, setExpandedSubmissoesProvaId] = useState<string | null>(
    null,
  );

  const handleDisciplinaChange = (nextDiscId: string) => {
    setDisciplinaId(nextDiscId);
    const sub = subjects.find((s) => s.id === nextDiscId);
    if (sub?.classId && turmaOptions.some((t) => t.id === sub.classId)) {
      setTurmaId(sub.classId);
    }
  };

  const handleAdicionarQuestao = () => {
    if (
      !qEnunciado.trim() ||
      !qTopico.trim() ||
      !qAltA.trim() ||
      !qAltB.trim() ||
      !qAltC.trim() ||
      !qAltD.trim()
    ) {
      setFeedbackMsg({
        type: 'error',
        text: 'Preencha enunciado, tópico e todas as 4 alternativas para adicionar a questão.',
      });
      return;
    }

    const novaQuestao: QuestaoNivelamento = {
      id: `niv-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      enunciado: qEnunciado.trim(),
      topico_gap: qTopico.trim(),
      alternativas: [
        { id: 'a', texto: qAltA.trim() },
        { id: 'b', texto: qAltB.trim() },
        { id: 'c', texto: qAltC.trim() },
        { id: 'd', texto: qAltD.trim() },
      ],
      alternativa_correta: qCorreta,
      explicacao_base:
        qExplicacao.trim() ||
        `Revisar os conceitos fundamentais de ${qTopico.trim()}.`,
    };

    setQuestoes((prev) => [...prev, novaQuestao]);
    setQEnunciado('');
    setQTopico('');
    setQAltA('');
    setQAltB('');
    setQAltC('');
    setQAltD('');
    setQCorreta('a');
    setQExplicacao('');
    setShowNovaQuestao(false);
    setFeedbackMsg({
      type: 'success',
      text: 'Questão adicionada à prova de nivelamento.',
    });
  };

  const handleRemoverQuestao = (id: string) => {
    setQuestoes((prev) => prev.filter((q) => q.id !== id));
  };

  const resetFormulario = () => {
    setEditingId(null);
    setTitulo('Prova Diagnóstica de Nivelamento');
    setDescricao(
      'Avaliação diagnóstica para mapear lacunas de aprendizagem e gerar trilhas personalizadas.',
    );
    setDisciplinaId(subjects[0]?.id || '');
    setTurmaId(subjects[0]?.classId || turmaOptions[0]?.id || 'turma-geral');
    setDuracaoMinutos(30);
    setSeguranca({
      proibirFecharJanela: true,
      proibirMinimizarJanela: true,
      acaoAoViolar: 'encerrar_automaticamente',
      telaCheiaObrigatoria: false,
    });
    setQuestoes([...PROVA_NIVELAMENTO_LOCAL]);
  };

  const handleEditarProva = (prova: ProvaNivelamentoConfig) => {
    setEditingId(prova.id);
    setTitulo(prova.titulo);
    setDescricao(prova.descricao);
    setDisciplinaId(prova.disciplinaId || '');
    setTurmaId(prova.turmaId);
    setDuracaoMinutos(prova.duracaoMinutos);
    setSeguranca({ ...prova.seguranca });
    setQuestoes([...prova.questoes]);
    setFeedbackMsg(null);
  };

  const handlePersistirProva = (status: 'rascunho' | 'aplicada') => {
    if (!titulo.trim()) {
      setFeedbackMsg({ type: 'error', text: 'Informe o título da prova de nivelamento.' });
      return;
    }
    if (!turmaId) {
      setFeedbackMsg({ type: 'error', text: 'Selecione a turma que receberá a prova.' });
      return;
    }
    if (!Number.isFinite(duracaoMinutos) || duracaoMinutos < 5 || duracaoMinutos > 180) {
      setFeedbackMsg({
        type: 'error',
        text: 'Informe um tempo de duração entre 5 e 180 minutos.',
      });
      return;
    }
    if (questoes.length === 0) {
      setFeedbackMsg({
        type: 'error',
        text: 'Adicione pelo menos 1 questão (ou carregue o modelo diagnóstico) antes de salvar.',
      });
      return;
    }

    const sub = subjects.find((s) => s.id === disciplinaId);
    const turma = turmaOptions.find((t) => t.id === turmaId);
    const nowIso = new Date().toISOString();
    const existing = editingId ? provas.find((p) => p.id === editingId) : undefined;

    const provaPayload: ProvaNivelamentoConfig = {
      id: editingId || `niv-prova-${Date.now()}`,
      titulo: titulo.trim(),
      descricao: descricao.trim(),
      disciplinaId: disciplinaId || undefined,
      disciplinaNome: sub?.name || 'Nivelamento Geral',
      turmaId,
      turmaNome: turma?.nome || 'Turma Selecionada',
      professorId: teacherId,
      professorNome: teacherName,
      duracaoMinutos: Math.round(duracaoMinutos),
      seguranca: { ...seguranca },
      status,
      questoes: [...questoes],
      criadoEm: existing?.criadoEm || nowIso,
      aplicadaEm: status === 'aplicada' ? nowIso : existing?.aplicadaEm,
    };

    onSaveProva(provaPayload);
    setFeedbackMsg({
      type: 'success',
      text:
        status === 'aplicada'
          ? `Prova "${provaPayload.titulo}" aplicada com sucesso para ${provaPayload.turmaNome}!`
          : `Rascunho "${provaPayload.titulo}" salvo com sucesso.`,
    });
    resetFormulario();
  };

  return (
    <div className="space-y-8">
      {feedbackMsg && (
        <div
          className={`p-4 rounded-2xl border text-xs font-bold flex items-center justify-between gap-3 ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-red-500/10 border-red-500/30 text-red-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedbackMsg.type === 'success' ? (
              <CheckCircle2 size={16} />
            ) : (
              <AlertTriangle size={16} />
            )}
            <span>{feedbackMsg.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackMsg(null)}
            className="text-xs opacity-70 hover:opacity-100 cursor-pointer"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Formulário de Criação / Edição */}
      <section className="rounded-3xl bg-[var(--c-surface)] border border-[var(--c-surface-2)] p-5 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--c-surface-2)]">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-fg">
              {editingId ? 'Editar Prova de Nivelamento' : 'Criar Nova Prova de Nivelamento'}
            </h2>
            <p className="text-xs text-muted mt-1">
              Defina turma, tempo limite, regras anti-cola de janela e questões diagnósticas.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetFormulario}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] text-fg-2 hover:text-fg cursor-pointer"
            >
              Cancelar Edição
            </button>
          )}
        </div>

        {/* Informações, Turma e Disciplina */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2 space-y-1.5">
            <label className="text-xs font-extrabold text-muted">
              Título da Prova
            </label>
            <input
              type="text"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ex.: Nivelamento Diagnóstico — Matemática Básica"
              className="w-full rounded-xl bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] px-4 py-3 text-sm text-fg placeholder:text-muted focus:outline-none focus:border-[var(--c-accent)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-extrabold text-muted flex items-center gap-1.5">
              <Users size={13} className="text-[var(--c-accent)]" />
              Escolher Turma
            </label>
            <select
              value={turmaId}
              onChange={(e) => setTurmaId(e.target.value)}
              className="w-full rounded-xl bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] px-4 py-3 text-sm font-semibold text-fg focus:outline-none focus:border-[var(--c-accent)] cursor-pointer"
            >
              {turmaOptions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nome}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-extrabold text-muted">
              Disciplina / Sala (Opcional)
            </label>
            <select
              value={disciplinaId}
              onChange={(e) => handleDisciplinaChange(e.target.value)}
              className="w-full rounded-xl bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] px-4 py-3 text-sm font-semibold text-fg focus:outline-none focus:border-[var(--c-accent)] cursor-pointer"
            >
              <option value="">Nivelamento Geral (Sem vínculo específico)</option>
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.code} — {sub.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <label className="text-xs font-extrabold text-muted">
              Instruções para os Alunos
            </label>
            <textarea
              rows={2}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Orientações sobre a prova e regras de realização..."
              className="w-full rounded-xl bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] px-4 py-2.5 text-sm text-fg placeholder:text-muted focus:outline-none focus:border-[var(--c-accent)]"
            />
          </div>
        </div>

        {/* Tempo da Prova */}
        <div className="rounded-2xl bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-[var(--c-accent)]" />
              <h3 className="text-sm font-extrabold text-fg">
                Tempo de Duração da Prova
              </h3>
            </div>
            <span className="text-xs font-extrabold text-[var(--c-accent)]">
              {duracaoMinutos} minutos
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {TEMPO_PRESETS.map((preset) => {
              const ativo = duracaoMinutos === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setDuracaoMinutos(preset)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    ativo
                      ? 'bg-[var(--c-accent)] border-[var(--c-accent)] text-accent-fg'
                      : 'bg-[var(--c-surface)] border-[var(--c-surface-2)] text-fg-2 hover:border-slate-500'
                  }`}
                >
                  {preset} min
                </button>
              );
            })}

            <div className="flex items-center gap-2 ml-auto">
              <span className="text-xs text-muted font-semibold">Personalizado:</span>
              <input
                type="number"
                min={5}
                max={180}
                value={duracaoMinutos}
                onChange={(e) => setDuracaoMinutos(Number(e.target.value) || 5)}
                className="w-20 rounded-xl bg-[var(--c-surface)] border border-[var(--c-surface-2)] px-3 py-1.5 text-xs font-bold text-fg text-center focus:outline-none focus:border-[var(--c-accent)]"
              />
              <span className="text-xs text-muted">min</span>
            </div>
          </div>
        </div>

        {/* Opções de Segurança da Janela */}
        <div className="rounded-2xl bg-[var(--c-sidebar)] border border-[var(--c-accent)]/25 p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[var(--c-accent)]/15 text-[var(--c-accent)] flex items-center justify-center">
              <ShieldAlert size={17} />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-fg">
                Segurança e Restrições da Janela de Prova
              </h3>
              <p className="text-xs text-muted">
                Configure os bloqueios aplicados enquanto o aluno estiver realizando a prova.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Proibir fechar janela */}
            <button
              type="button"
              onClick={() =>
                setSeguranca((prev) => ({
                  ...prev,
                  proibirFecharJanela: !prev.proibirFecharJanela,
                }))
              }
              className={`text-left p-4 rounded-2xl border transition-all flex items-start justify-between gap-3 cursor-pointer ${
                seguranca.proibirFecharJanela
                  ? 'bg-[var(--c-accent)]/12 border-[var(--c-accent)]'
                  : 'bg-[var(--c-surface)] border-[var(--c-surface-2)] hover:border-slate-600'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-extrabold text-fg">
                  <XCircle
                    size={15}
                    className={
                      seguranca.proibirFecharJanela ? 'text-[var(--c-accent)]' : 'text-muted'
                    }
                  />
                  <span>Proibir fechar a janela</span>
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  Bloqueia fechamento ou recarregamento da aba e registra tentativa de saída.
                </p>
              </div>
              <span
                className={`text-xs font-extrabold px-2.5 py-1 rounded-full shrink-0 ${
                  seguranca.proibirFecharJanela
                    ? 'bg-[var(--c-accent)] text-accent-fg'
                    : 'bg-[var(--c-surface-2)] text-muted'
                }`}
              >
                {seguranca.proibirFecharJanela ? 'Ativo' : 'Inativo'}
              </span>
            </button>

            {/* Proibir minimizar janela */}
            <button
              type="button"
              onClick={() =>
                setSeguranca((prev) => ({
                  ...prev,
                  proibirMinimizarJanela: !prev.proibirMinimizarJanela,
                }))
              }
              className={`text-left p-4 rounded-2xl border transition-all flex items-start justify-between gap-3 cursor-pointer ${
                seguranca.proibirMinimizarJanela
                  ? 'bg-[var(--c-accent)]/12 border-[var(--c-accent)]'
                  : 'bg-[var(--c-surface)] border-[var(--c-surface-2)] hover:border-slate-600'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-extrabold text-fg">
                  <EyeOff
                    size={15}
                    className={
                      seguranca.proibirMinimizarJanela ? 'text-[var(--c-accent)]' : 'text-muted'
                    }
                  />
                  <span>Proibir minimizar a janela</span>
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  Detecta minimização, troca de aba ou saída de foco da janela da prova.
                </p>
              </div>
              <span
                className={`text-xs font-extrabold px-2.5 py-1 rounded-full shrink-0 ${
                  seguranca.proibirMinimizarJanela
                    ? 'bg-[var(--c-accent)] text-accent-fg'
                    : 'bg-[var(--c-surface-2)] text-muted'
                }`}
              >
                {seguranca.proibirMinimizarJanela ? 'Ativo' : 'Inativo'}
              </span>
            </button>
          </div>

          {/* Ação ao violar + Tela cheia */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 rounded-xl bg-[var(--c-surface)] border border-[var(--c-surface-2)] space-y-2">
              <span className="text-xs font-extrabold text-muted">
                Ação ao violar bloqueio de janela
              </span>
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSeguranca((prev) => ({
                      ...prev,
                      acaoAoViolar: 'encerrar_automaticamente',
                    }))
                  }
                  className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                    seguranca.acaoAoViolar === 'encerrar_automaticamente'
                      ? 'bg-red-500/20 border-red-500 text-red-300'
                      : 'bg-[var(--c-sidebar)] border-[var(--c-surface-2)] text-muted'
                  }`}
                >
                  Encerrar na hora
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSeguranca((prev) => ({
                      ...prev,
                      acaoAoViolar: 'alertar_e_registrar',
                    }))
                  }
                  className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                    seguranca.acaoAoViolar === 'alertar_e_registrar'
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                      : 'bg-[var(--c-sidebar)] border-[var(--c-surface-2)] text-muted'
                  }`}
                >
                  Alertar (máx. 3 avisos)
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                setSeguranca((prev) => ({
                  ...prev,
                  telaCheiaObrigatoria: !prev.telaCheiaObrigatoria,
                }))
              }
              className={`text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                seguranca.telaCheiaObrigatoria
                  ? 'bg-emerald-500/10 border-emerald-500/50'
                  : 'bg-[var(--c-surface)] border-[var(--c-surface-2)]'
              }`}
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-xs font-bold text-fg">
                  <Maximize2 size={14} className="text-emerald-400" />
                  <span>Iniciar em Tela Cheia</span>
                </div>
                <p className="text-xs text-muted">
                  Solicita modo fullscreen automaticamente ao iniciar a prova.
                </p>
              </div>
              <span
                className={`text-xs font-extrabold px-2.5 py-1 rounded-full shrink-0 ${
                  seguranca.telaCheiaObrigatoria
                    ? 'bg-emerald-500 text-accent-fg'
                    : 'bg-[var(--c-surface-2)] text-muted'
                }`}
              >
                {seguranca.telaCheiaObrigatoria ? 'Sim' : 'Não'}
              </span>
            </button>
          </div>
        </div>

        {/* Questões da Prova */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-fg">
                Questões da Prova ({questoes.length})
              </h3>
              <p className="text-xs text-muted">
                Use as questões diagnósticas prontas ou adicione novas questões por tópico de gap.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setQuestoes([...PROVA_NIVELAMENTO_LOCAL])}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] text-fg-2 hover:border-[var(--c-accent)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw size={13} />
                Modelo Padrão (6)
              </button>
              <button
                type="button"
                onClick={() => setQuestoes([])}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] text-muted hover:text-red-400 cursor-pointer"
              >
                Limpar
              </button>
              <button
                type="button"
                onClick={() => setShowNovaQuestao((v) => !v)}
                className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-[var(--c-accent)]/15 border border-[var(--c-accent)]/40 text-[var(--c-accent)] hover:bg-[var(--c-accent)] hover:text-accent-fg transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus size={14} />
                Nova Questão
              </button>
            </div>
          </div>

          {showNovaQuestao && (
            <div className="rounded-2xl bg-[var(--c-sidebar)] border border-[var(--c-accent)]/35 p-4 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="md:col-span-2">
                  <input
                    type="text"
                    value={qEnunciado}
                    onChange={(e) => setQEnunciado(e.target.value)}
                    placeholder="Enunciado da questão..."
                    className="w-full rounded-xl bg-[var(--c-surface)] border border-[var(--c-surface-2)] px-3.5 py-2.5 text-xs text-fg focus:outline-none focus:border-[var(--c-accent)]"
                  />
                </div>
                <input
                  type="text"
                  value={qTopico}
                  onChange={(e) => setQTopico(e.target.value)}
                  placeholder="Tópico de Gap (ex.: Funções do 1º Grau)"
                  className="rounded-xl bg-[var(--c-surface)] border border-[var(--c-surface-2)] px-3.5 py-2.5 text-xs text-fg focus:outline-none focus:border-[var(--c-accent)]"
                />
                <select
                  value={qCorreta}
                  onChange={(e) => setQCorreta(e.target.value as AlternativaId)}
                  className="rounded-xl bg-[var(--c-surface)] border border-[var(--c-surface-2)] px-3.5 py-2.5 text-xs font-bold text-fg focus:outline-none focus:border-[var(--c-accent)]"
                >
                  <option value="a">Gabarito: Alternativa A</option>
                  <option value="b">Gabarito: Alternativa B</option>
                  <option value="c">Gabarito: Alternativa C</option>
                  <option value="d">Gabarito: Alternativa D</option>
                </select>
                <input
                  type="text"
                  value={qAltA}
                  onChange={(e) => setQAltA(e.target.value)}
                  placeholder="Alternativa A"
                  className="rounded-xl bg-[var(--c-surface)] border border-[var(--c-surface-2)] px-3.5 py-2 text-xs text-fg focus:outline-none focus:border-[var(--c-accent)]"
                />
                <input
                  type="text"
                  value={qAltB}
                  onChange={(e) => setQAltB(e.target.value)}
                  placeholder="Alternativa B"
                  className="rounded-xl bg-[var(--c-surface)] border border-[var(--c-surface-2)] px-3.5 py-2 text-xs text-fg focus:outline-none focus:border-[var(--c-accent)]"
                />
                <input
                  type="text"
                  value={qAltC}
                  onChange={(e) => setQAltC(e.target.value)}
                  placeholder="Alternativa C"
                  className="rounded-xl bg-[var(--c-surface)] border border-[var(--c-surface-2)] px-3.5 py-2 text-xs text-fg focus:outline-none focus:border-[var(--c-accent)]"
                />
                <input
                  type="text"
                  value={qAltD}
                  onChange={(e) => setQAltD(e.target.value)}
                  placeholder="Alternativa D"
                  className="rounded-xl bg-[var(--c-surface)] border border-[var(--c-surface-2)] px-3.5 py-2 text-xs text-fg focus:outline-none focus:border-[var(--c-accent)]"
                />
                <div className="md:col-span-2">
                  <input
                    type="text"
                    value={qExplicacao}
                    onChange={(e) => setQExplicacao(e.target.value)}
                    placeholder="Explicação base para a trilha de estudos (opcional)"
                    className="w-full rounded-xl bg-[var(--c-surface)] border border-[var(--c-surface-2)] px-3.5 py-2 text-xs text-fg focus:outline-none focus:border-[var(--c-accent)]"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNovaQuestao(false)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-muted hover:text-fg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleAdicionarQuestao}
                  className="px-4 py-2 rounded-xl text-xs font-extrabold bg-[var(--c-accent)] text-accent-fg cursor-pointer"
                >
                  Adicionar à Prova
                </button>
              </div>
            </div>
          )}

          {questoes.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
              {questoes.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-xl bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] p-3 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-[var(--c-accent)]">
                        Q{idx + 1}
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[var(--c-surface)] border border-[var(--c-surface-2)] text-fg-2 truncate">
                        {q.topico_gap}
                      </span>
                      <span className="text-xs font-bold text-emerald-400">
                        Resp: {q.alternativa_correta}
                      </span>
                    </div>
                    <p className="text-xs text-fg-2 line-clamp-2">{q.enunciado}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoverQuestao(q.id)}
                    title="Remover questão"
                    className="p-1.5 rounded-lg text-muted hover:text-red-400 hover:bg-red-500/10 cursor-pointer shrink-0"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Botões finais */}
        <div className="pt-4 border-t border-[var(--c-surface-2)] flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => handlePersistirProva('rascunho')}
            className="px-5 py-3 rounded-xl text-xs font-extrabold bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] text-fg-2 hover:border-slate-500 inline-flex items-center gap-2 cursor-pointer"
          >
            <Save size={15} />
            Salvar Rascunho
          </button>
          <button
            type="button"
            onClick={() => handlePersistirProva('aplicada')}
            className="px-6 py-3 rounded-xl text-xs font-extrabold bg-[var(--c-accent)] hover:bg-[var(--c-accent-hover)] text-accent-fg shadow-lg inline-flex items-center gap-2 cursor-pointer"
          >
            <Send size={15} />
            Aplicar Prova para a Turma
          </button>
        </div>
      </section>

      {/* Lista de Provas Criadas e Aplicadas */}
      <section className="rounded-3xl bg-[var(--c-surface)] border border-[var(--c-surface-2)] p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--c-surface-2)]">
          <div>
            <h3 className="text-lg font-extrabold text-fg">
              Provas de Nivelamento Criadas ({provas.length})
            </h3>
            <p className="text-xs text-muted">
              Gerencie aplicação, teste o modo de bloqueio como aluno e acompanhe os resultados.
            </p>
          </div>
        </div>

        {provas.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--c-surface-2)] bg-[var(--c-sidebar)] p-8 text-center space-y-2">
            <ShieldCheck size={24} className="mx-auto text-[var(--c-accent)]" />
            <p className="text-sm font-bold text-fg">
              Nenhuma prova de nivelamento criada ainda
            </p>
            <p className="text-xs text-muted">
              Configure uma prova acima, escolha a turma, defina o tempo e clique em &ldquo;Aplicar Prova para a Turma&rdquo;.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {provas.map((prova) => {
              const subsDaProva = submissoes.filter((s) => s.provaId === prova.id);
              const violacoesCount = subsDaProva.filter(
                (s) => s.violacoesSeguranca.length > 0 || s.encerradaPorViolacao,
              ).length;
              const isExpanded = expandedSubmissoesProvaId === prova.id;

              const statusBadge =
                prova.status === 'aplicada'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                  : prova.status === 'encerrada'
                    ? 'bg-slate-500/15 border-slate-500/40 text-fg-2'
                    : 'bg-amber-500/15 border-amber-500/40 text-amber-300';

              const statusLabel =
                prova.status === 'aplicada'
                  ? 'Aplicada'
                  : prova.status === 'encerrada'
                    ? 'Encerrada'
                    : 'Rascunho';

              return (
                <div
                  key={prova.id}
                  className="rounded-2xl bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] p-4 sm:p-5 space-y-4"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${statusBadge}`}
                        >
                          {statusLabel}
                        </span>
                        <span className="text-xs font-bold text-[var(--c-accent)] bg-[var(--c-accent)]/10 border border-[var(--c-accent)]/25 px-2.5 py-0.5 rounded-full">
                          {prova.turmaNome}
                        </span>
                        <span className="text-xs font-semibold text-muted">
                          {prova.disciplinaNome}
                        </span>
                      </div>

                      <h4 className="text-base font-extrabold text-fg">{prova.titulo}</h4>

                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-fg-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--c-surface)] border border-[var(--c-surface-2)]">
                          <Clock size={12} className="text-[var(--c-accent)]" />
                          {prova.duracaoMinutos} min
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-[var(--c-surface)] border border-[var(--c-surface-2)]">
                          {prova.questoes.length} questão(ões)
                        </span>
                        {prova.seguranca.proibirFecharJanela && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-500/10 border border-red-500/25 text-red-300">
                            <Lock size={11} />
                            Proibido fechar janela
                          </span>
                        )}
                        {prova.seguranca.proibirMinimizarJanela && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-300">
                            <EyeOff size={11} />
                            Proibido minimizar
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {prova.status !== 'aplicada' ? (
                        <button
                          type="button"
                          onClick={() => onUpdateStatus(prova.id, 'aplicada')}
                          className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-emerald-500 hover:bg-emerald-400 text-accent-fg inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Send size={13} />
                          Aplicar Agora
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onUpdateStatus(prova.id, 'encerrada')}
                          className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[var(--c-surface)] border border-[var(--c-surface-2)] text-fg-2 hover:border-amber-500 hover:text-amber-300 cursor-pointer"
                        >
                          Encerrar
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onTestarProva(prova)}
                        className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-[var(--c-accent)]/15 border border-[var(--c-accent)]/40 text-[var(--c-accent)] hover:bg-[var(--c-accent)] hover:text-accent-fg inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Play size={13} fill="currentColor" />
                        Testar
                      </button>

                      <button
                        type="button"
                        onClick={() => handleEditarProva(prova)}
                        title="Editar prova"
                        className="p-2 rounded-xl bg-[var(--c-surface)] border border-[var(--c-surface-2)] text-fg-2 hover:text-fg cursor-pointer"
                      >
                        <Edit3 size={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteProva(prova.id)}
                        title="Excluir prova"
                        className="p-2 rounded-xl bg-[var(--c-surface)] border border-[var(--c-surface-2)] text-muted hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Resumo de entregas */}
                  <div className="pt-3 border-t border-[var(--c-surface-2)] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-3 text-muted">
                      <span>
                        Entregas registradas:{' '}
                        <strong className="text-fg">{subsDaProva.length}</strong>
                      </span>
                      {violacoesCount > 0 && (
                        <span className="text-red-400 font-bold">
                          {violacoesCount} ocorrência(s) de saída/minimização de janela
                        </span>
                      )}
                    </div>

                    {subsDaProva.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSubmissoesProvaId(isExpanded ? null : prova.id)
                        }
                        className="text-xs font-bold text-[var(--c-accent)] hover:underline cursor-pointer"
                      >
                        {isExpanded ? 'Ocultar resultados' : 'Ver resultados dos alunos'}
                      </button>
                    )}
                  </div>

                  {isExpanded && subsDaProva.length > 0 && (
                    <div className="space-y-2 pt-1">
                      {subsDaProva.map((sub) => (
                        <div
                          key={sub.id}
                          className="rounded-xl bg-[var(--c-surface)] border border-[var(--c-surface-2)] p-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <p className="font-bold text-fg">{sub.alunoNome}</p>
                            <p className="text-xs text-muted">
                              Acertos: {sub.totalAcertos}/{sub.totalQuestoes} ({sub.percentualAcerto}%)
                              {sub.gapsPrincipais.length > 0
                                ? ` • Gaps: ${sub.gapsPrincipais.join(', ')}`
                                : ' • Sem gaps'}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {sub.encerradaPorViolacao && (
                              <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-red-500/15 border border-red-500/30 text-red-300">
                                Encerrada por violação de janela
                              </span>
                            )}
                            {sub.encerradaPorTempo && (
                              <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300">
                                Tempo esgotado
                              </span>
                            )}
                            {!sub.encerradaPorViolacao && !sub.encerradaPorTempo && (
                              <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                                Concluída normalmente
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
