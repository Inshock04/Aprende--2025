import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  Brain,
  Cpu,
  FolderOpen,
  Layers,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { fetchSubturmasAutomaticas } from '../../services/subturmasService';
import type {
  AlunoAgrupadoResumo,
  AlunoPerfilLookup,
  GerarAtividadeIAPayload,
  NivelCriticidade,
  SubturmaAutomatica,
} from '../../types/subturmas';

export interface SubturmasAutomaticasGridProps {
  turmaPaiId: string;
  turmaNome?: string;
  alunosConhecidos?: ReadonlyArray<AlunoPerfilLookup>;
  subturmasIniciais?: ReadonlyArray<SubturmaAutomatica>;
  onAbrirSubturma: (subturma: SubturmaAutomatica) => void;
  onGerarAtividadeIA: (payload: GerarAtividadeIAPayload) => void;
  exibirAcaoIA?: boolean;
  className?: string;
}

interface CriticidadeVisualConfig {
  label: string;
  badgeClass: string;
  dotClass: string;
  accentBarClass: string;
  Icon: typeof AlertTriangle;
}

const CRITICIDADE_CONFIG: Record<NivelCriticidade, CriticidadeVisualConfig> = {
  alto: {
    label: 'Alto',
    badgeClass: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    dotClass: 'bg-rose-500',
    accentBarClass: 'bg-red-500',
    Icon: AlertTriangle,
  },
  medio: {
    label: 'Médio',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dotClass: 'bg-amber-400',
    accentBarClass: 'bg-amber-500',
    Icon: Activity,
  },
  baixo: {
    label: 'Baixo',
    badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    dotClass: 'bg-emerald-400',
    accentBarClass: 'bg-emerald-500',
    Icon: ShieldCheck,
  },
};

const AVATAR_TONES: ReadonlyArray<string> = [
  'bg-[var(--c-accent)]/20 text-[var(--c-accent-hover)] border-[var(--c-accent)]/40',
  'bg-sky-500/20 text-sky-300 border-sky-500/35',
  'bg-violet-500/20 text-violet-300 border-violet-500/35',
  'bg-emerald-500/20 text-emerald-300 border-emerald-500/35',
];

function formatarContadorAlunos(total: number): string {
  if (total === 1) {
    return '1 aluno automaticamente agrupado';
  }
  return `${total} alunos automaticamente agrupados`;
}

interface AvatarStackProps {
  alunos: ReadonlyArray<AlunoAgrupadoResumo>;
  totalAlunos: number;
}

function AvatarStack({ alunos, totalAlunos }: AvatarStackProps) {
  const visiveis = alunos.slice(0, 4);
  const excedente = Math.max(0, totalAlunos - visiveis.length);

  if (visiveis.length === 0) {
    return (
      <div className="w-8 h-8 rounded-full bg-fg/[0.04] border border-fg/10 flex items-center justify-center text-muted shrink-0">
        <Users className="w-4 h-4" />
      </div>
    );
  }

  return (
    <div className="flex items-center -space-x-2 shrink-0" aria-hidden="true">
      {visiveis.map((aluno, index) => {
        const tone = AVATAR_TONES[index % AVATAR_TONES.length];
        return aluno.avatarUrl ? (
          <img
            key={aluno.id}
            src={aluno.avatarUrl}
            alt={aluno.nome}
            title={aluno.nome}
            className="w-8 h-8 rounded-full object-cover ring-2 ring-[var(--c-surface)] border border-fg/15"
          />
        ) : (
          <div
            key={aluno.id}
            title={aluno.nome}
            className={`w-8 h-8 rounded-full border ring-2 ring-[var(--c-surface)] flex items-center justify-center text-xs font-bold tracking-tight ${tone}`}
          >
            {aluno.iniciais}
          </div>
        );
      })}
      {excedente > 0 && (
        <div className="w-8 h-8 rounded-full bg-[var(--c-app)] border border-fg/15 ring-2 ring-[var(--c-surface)] flex items-center justify-center text-xs font-bold text-fg-2">
          +{excedente}
        </div>
      )}
    </div>
  );
}

interface SubturmaCardProps {
  subturma: SubturmaAutomatica;
  index: number;
  exibirAcaoIA: boolean;
  onAbrirSubturma: (subturma: SubturmaAutomatica) => void;
  onGerarAtividadeIA: (payload: GerarAtividadeIAPayload) => void;
}

function SubturmaAutomaticaCard({
  subturma,
  index,
  exibirAcaoIA,
  onAbrirSubturma,
  onGerarAtividadeIA,
}: SubturmaCardProps) {
  const criticidadeVisual = CRITICIDADE_CONFIG[subturma.criticidade.nivelMedio];
  const CriticidadeIcon = criticidadeVisual.Icon;

  const handleGerarAtividade = () => {
    onGerarAtividadeIA({
      subturmaId: subturma.id,
      turmaPaiId: subturma.turmaPaiId,
      subturmaNome: subturma.nome,
      disciplina: subturma.disciplina,
      topicoGap: subturma.topicoGap,
      codigoHabilidade: subturma.codigoHabilidade,
      totalAlunos: subturma.totalAlunos,
      alunoIds: subturma.alunosAgrupados.map((aluno) => aluno.id),
      criticidadeMedia: subturma.criticidade.nivelMedio,
    });
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: Math.min(index * 0.05, 0.25) }}
      className="group relative flex flex-col justify-between rounded-2xl bg-[var(--c-surface)] border border-fg/[0.08] hover:border-[var(--c-accent)]/55 transition-all duration-200 overflow-hidden shadow-[0_12px_32px_rgba(0,0,0,0.35)]"
    >
      {/* Faixa superior de acento semântico */}
      <div
        className={`h-1 w-full ${criticidadeVisual.accentBarClass} opacity-85 group-hover:opacity-100 transition-opacity`}
      />

      <div className="p-5 flex flex-col flex-1 justify-between gap-5">
        {/* Cabeçalho: Habilidade + Criticidade Média + Título do Gap */}
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--c-accent)]/15 border border-[var(--c-accent)]/35 text-[var(--c-accent-hover)] font-mono text-xs font-bold tracking-wide">
              <Cpu className="w-3.5 h-3.5 shrink-0" />
              {subturma.codigoHabilidade}
            </span>

            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-bold ${criticidadeVisual.badgeClass}`}
              title={`Criticidade média baseada em ${subturma.criticidade.mediaErros} erro(s) por aluno`}
            >
              <CriticidadeIcon className="w-3.5 h-3.5 shrink-0" />
              <span>Criticidade: {criticidadeVisual.label}</span>
            </span>
          </div>

          <div className="space-y-1">
            <h3 className="text-lg font-extrabold text-fg tracking-tight leading-snug group-hover:text-[var(--c-accent-hover)] transition-colors">
              {subturma.topicoGap}
            </h3>
            <p className="text-xs font-medium text-muted">
              {subturma.disciplina}
              {subturma.criticidade.mediaErros > 0 && (
                <span className="text-muted">
                  {' '}
                  • Média de {subturma.criticidade.mediaErros} erro(s)/aluno
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Bloco de Alunos Agrupados Automaticamente */}
        <div className="rounded-xl bg-[var(--c-app)] border border-fg/[0.06] px-3.5 py-3 flex items-center gap-3">
          <AvatarStack alunos={subturma.alunosAgrupados} totalAlunos={subturma.totalAlunos} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-zinc-100 leading-tight">
              {formatarContadorAlunos(subturma.totalAlunos)}
            </p>
            <p className="text-xs text-muted mt-0.5 truncate">
              Sincronizado em tempo real via diagnóstico
            </p>
          </div>
        </div>

        {/* Ações Diretas do Card */}
        <div className="flex flex-col sm:flex-row items-stretch gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => onAbrirSubturma(subturma)}
            className="flex-1 h-10 px-3.5 rounded-xl bg-fg/[0.05] hover:bg-fg/[0.1] border border-fg/10 hover:border-fg/20 text-zinc-100 text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <FolderOpen className="w-4 h-4 text-fg-2 shrink-0" />
            <span>Abrir Subturma</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-muted shrink-0" />
          </button>

          {exibirAcaoIA && (
            <button
              type="button"
              onClick={handleGerarAtividade}
              className="flex-1 h-10 px-3.5 rounded-xl bg-[var(--c-accent)] hover:bg-[var(--c-accent-hover)] active:bg-[var(--c-accent-hover)] text-accent-fg text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Brain className="w-4 h-4 shrink-0" />
              <span>Gerar Atividade com IA</span>
            </button>
          )}
        </div>
      </div>
    </motion.article>
  );
}

function SubturmasLoadingSkeleton() {
  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
      aria-busy="true"
      aria-label="Carregando subturmas automáticas"
    >
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="rounded-2xl bg-[var(--c-surface)] border border-fg/[0.08] p-5 space-y-5 animate-pulse"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="h-6 w-24 rounded-lg bg-fg/[0.06]" />
            <div className="h-6 w-28 rounded-full bg-fg/[0.06]" />
          </div>
          <div className="space-y-2">
            <div className="h-5 w-3/4 rounded bg-fg/[0.08]" />
            <div className="h-3.5 w-1/2 rounded bg-fg/[0.05]" />
          </div>
          <div className="h-14 w-full rounded-xl bg-[var(--c-app)] border border-fg/[0.04]" />
          <div className="grid grid-cols-2 gap-2.5">
            <div className="h-10 rounded-xl bg-fg/[0.06]" />
            <div className="h-10 rounded-xl bg-[var(--c-accent)]/20" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SubturmasAutomaticasGrid({
  turmaPaiId,
  turmaNome,
  alunosConhecidos,
  subturmasIniciais,
  onAbrirSubturma,
  onGerarAtividadeIA,
  exibirAcaoIA = true,
  className = '',
}: SubturmasAutomaticasGridProps) {
  const [subturmas, setSubturmas] = useState<SubturmaAutomatica[]>(() =>
    subturmasIniciais ? [...subturmasIniciais] : [],
  );
  const [carregando, setCarregando] = useState<boolean>(!subturmasIniciais);
  const [atualizando, setAtualizando] = useState<boolean>(false);
  const [erro, setErro] = useState<string | null>(null);

  const carregarSubturmas = useCallback(
    async (modoSilencioso = false) => {
      if (!turmaPaiId.trim()) {
        setSubturmas([]);
        setCarregando(false);
        setErro(null);
        return;
      }

      if (modoSilencioso) {
        setAtualizando(true);
      } else {
        setCarregando(true);
      }
      setErro(null);

      try {
        const dados = await fetchSubturmasAutomaticas(turmaPaiId, alunosConhecidos);
        setSubturmas(dados);
      } catch (err: unknown) {
        const mensagem =
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar as subturmas automáticas.';
        setErro(mensagem);
      } finally {
        setCarregando(false);
        setAtualizando(false);
      }
    },
    [turmaPaiId, alunosConhecidos],
  );

  useEffect(() => {
    if (subturmasIniciais) {
      setSubturmas([...subturmasIniciais]);
      setCarregando(false);
      return;
    }

    let cancelado = false;

    const executar = async () => {
      if (!turmaPaiId.trim()) {
        if (!cancelado) {
          setSubturmas([]);
          setCarregando(false);
        }
        return;
      }

      setCarregando(true);
      setErro(null);

      try {
        const dados = await fetchSubturmasAutomaticas(turmaPaiId, alunosConhecidos);
        if (!cancelado) {
          setSubturmas(dados);
        }
      } catch (err: unknown) {
        if (!cancelado) {
          const mensagem =
            err instanceof Error
              ? err.message
              : 'Não foi possível carregar as subturmas automáticas.';
          setErro(mensagem);
        }
      } finally {
        if (!cancelado) {
          setCarregando(false);
        }
      }
    };

    void executar();

    return () => {
      cancelado = true;
    };
  }, [turmaPaiId, alunosConhecidos, subturmasIniciais]);

  const metricas = useMemo(() => {
    const alunosUnicos = new Set<string>();
    let criticasAltas = 0;

    for (const sub of subturmas) {
      for (const aluno of sub.alunosAgrupados) {
        alunosUnicos.add(aluno.id);
      }
      if (sub.criticidade.nivelMedio === 'alto') {
        criticasAltas += 1;
      }
    }

    return {
      totalSubturmas: subturmas.length,
      totalAlunosUnicos: alunosUnicos.size,
      criticasAltas,
    };
  }, [subturmas]);

  return (
    <section
      className={`rounded-3xl bg-[var(--c-app)] border border-fg/[0.08] p-5 sm:p-6 space-y-6 text-fg ${className}`}
      aria-label="Subturmas Automáticas por Gaps de Aprendizagem"
    >
      {/* Cabeçalho informativo — sem botões ou fluxos manuais de criação/agrupamento */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-fg/[0.08]">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-fg">
              Subturmas Automáticas
            </h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--c-accent)]/15 border border-[var(--c-accent)]/35 text-[var(--c-accent-hover)] text-xs font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--c-accent)]" />
              Motor de Gaps Ativo
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted">
            {turmaNome ? `${turmaNome} • ` : ''}
            Agrupamento autônomo por habilidade (BNCC / Currículo Paulista) conforme os erros nas
            avaliações diagnósticas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!carregando && metricas.totalSubturmas > 0 && (
            <div className="inline-flex items-center gap-3 px-3.5 py-2 rounded-xl bg-[var(--c-surface)] border border-fg/[0.08] text-xs font-semibold text-fg-2">
              <span className="inline-flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[var(--c-accent)]" />
                <strong className="text-fg">{metricas.totalSubturmas}</strong>{' '}
                {metricas.totalSubturmas === 1 ? 'subturma' : 'subturmas'}
              </span>
              <span className="h-3.5 w-px bg-fg/10" aria-hidden="true" />
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[var(--c-accent)]" />
                <strong className="text-fg">{metricas.totalAlunosUnicos}</strong>{' '}
                {metricas.totalAlunosUnicos === 1 ? 'aluno' : 'alunos'}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => void carregarSubturmas(true)}
            disabled={carregando || atualizando}
            className="h-9 px-3 rounded-xl bg-[var(--c-surface)] hover:bg-fg/[0.08] border border-fg/10 text-xs font-bold text-fg-2 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
            title="Sincronizar subturmas"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[var(--c-accent)] ${atualizando ? 'animate-spin' : ''}`} />
            <span>Atualizar</span>
          </button>
        </div>
      </div>

      {/* Estado de Erro */}
      {erro && (
        <div
          role="alert"
          className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-rose-200">
                Erro ao consultar subturmas automáticas
              </p>
              <p className="text-xs text-rose-300/80 mt-0.5">{erro}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void carregarSubturmas(false)}
            className="h-9 px-3.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/35 text-xs font-bold text-rose-100 transition-colors shrink-0 cursor-pointer"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {/* Conteúdo Principal */}
      {carregando ? (
        <SubturmasLoadingSkeleton />
      ) : subturmas.length === 0 ? (
        <div className="rounded-2xl bg-[var(--c-surface)] border border-dashed border-fg/15 px-6 py-14 text-center max-w-xl mx-auto">
          <div className="w-12 h-12 rounded-2xl bg-[var(--c-accent)]/15 border border-[var(--c-accent)]/35 text-[var(--c-accent)] flex items-center justify-center mx-auto mb-4">
            <Layers className="w-6 h-6" />
          </div>
          <h3 className="text-base font-extrabold text-fg">
            Aguardando primeira avaliação diagnóstica
          </h3>
          <p className="text-sm text-muted mt-2 leading-relaxed">
            Nenhuma subturma gerada ainda. Elas aparecerão automaticamente assim que os alunos
            concluírem a primeira avaliação diagnóstica.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {subturmas.map((subturma, index) => (
            <SubturmaAutomaticaCard
              key={subturma.id}
              subturma={subturma}
              index={index}
              exibirAcaoIA={exibirAcaoIA}
              onAbrirSubturma={onAbrirSubturma}
              onGerarAtividadeIA={onGerarAtividadeIA}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default SubturmasAutomaticasGrid;
