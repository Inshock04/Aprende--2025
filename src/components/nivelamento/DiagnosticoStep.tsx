import {
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Cpu,
  Layers,
  Loader2,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  CriticidadeGapLabel,
  DiagnosticoNivelamento,
} from '../../lib/nivelamentoApi';

interface DiagnosticoStepProps {
  diagnostico: DiagnosticoNivelamento;
  isGenerating: boolean;
  onGerarPlanoIA: () => void;
  onVoltarProva: () => void;
}

interface CriticidadeVisual {
  readonly badgeClass: string;
  readonly barClass: string;
  readonly borderAccent: string;
  readonly labelCurta: string;
  readonly Icon: typeof CheckCircle2;
}

function getVisualPorCriticidade(
  criticidade: CriticidadeGapLabel,
): CriticidadeVisual {
  switch (criticidade) {
    case 'Dominado':
      return {
        badgeClass:
          'bg-emerald-500/15 text-emerald-400 border border-emerald-500/35',
        barClass: 'bg-emerald-500',
        borderAccent: 'border-emerald-500/30',
        labelCurta: 'Dominado',
        Icon: CheckCircle2,
      };
    case 'Atenção (Criticidade Média)':
      return {
        badgeClass: 'bg-amber-500/15 text-amber-400 border border-amber-500/35',
        barClass: 'bg-amber-400',
        borderAccent: 'border-amber-500/30',
        labelCurta: 'Atenção',
        Icon: AlertTriangle,
      };
    case 'Gap Crítico (Criticidade Alta)':
      return {
        badgeClass: 'bg-rose-500/15 text-rose-400 border border-rose-500/40',
        barClass: 'bg-[var(--c-accent)]',
        borderAccent: 'border-rose-500/40',
        labelCurta: 'Gap Crítico',
        Icon: AlertOctagon,
      };
  }
}

export default function DiagnosticoStep({
  diagnostico,
  isGenerating,
  onGerarPlanoIA,
  onVoltarProva,
}: DiagnosticoStepProps) {
  const subturmaPrincipal = diagnostico.subturmas_simuladas[0] ?? null;
  const subturmasSecundarias = diagnostico.subturmas_simuladas.slice(1);

  return (
    <section className="space-y-6">
      {/* Placar Geral */}
      <div className="rounded-2xl bg-[var(--c-surface)] border border-[var(--c-surface-2)] p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--c-accent)]">
            <ShieldCheck size={15} />
            Diagnóstico Instantâneo Concluído
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-fg tracking-tight">
            {diagnostico.total_acertos}/{diagnostico.total_questoes} acertos
          </h2>
          <p className="text-sm text-muted max-w-xl">
            {diagnostico.gabaritou
              ? 'Domínio completo em todos os tópicos avaliados na prova diagnóstica.'
              : `Identificamos ${diagnostico.gaps_detectados.length} tópico(s) com oportunidade de reforço imediato para elevar sua proficiência.`}
          </p>
        </div>

        {/* Medidor numérico de aproveitamento */}
        <div className="flex items-center gap-4 p-4 rounded-xl bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] shrink-0">
          <div className="text-right">
            <p className="text-xs font-bold text-muted">
              Aproveitamento
            </p>
            <p className="text-2xl font-extrabold text-fg">
              {diagnostico.percentual_acerto}%
            </p>
          </div>
          <div className="h-10 w-px bg-[var(--c-surface-2)]" />
          <div>
            <p className="text-xs font-bold text-muted">
              Gaps Mapeados
            </p>
            <p
              className={`text-2xl font-extrabold ${
                diagnostico.gaps_detectados.length === 0
                  ? 'text-emerald-400'
                  : 'text-[var(--c-accent)]'
              }`}
            >
              {diagnostico.gaps_detectados.length}
            </p>
          </div>
        </div>
      </div>

      {/* Cards de desempenho por tópico */}
      <div className="space-y-3">
        <h3 className="text-sm font-extrabold text-fg-2 flex items-center gap-2">
          <Layers size={16} className="text-[var(--c-accent)]" />
          Desempenho por Tópico
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {diagnostico.analise_por_topico.map((topico) => {
            const visual = getVisualPorCriticidade(topico.criticidade);
            const IconComp = visual.Icon;
            const taxaAcertoPct = Math.round(
              (topico.total_acertos / Math.max(topico.total_questoes, 1)) * 100,
            );

            return (
              <div
                key={topico.topico_gap}
                className={`rounded-2xl bg-[var(--c-surface)] border p-5 space-y-4 ${visual.borderAccent}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-bold text-fg leading-snug">
                    {topico.topico_gap}
                  </h4>
                  <span className="text-xs font-extrabold text-muted shrink-0">
                    {topico.total_acertos}/{topico.total_questoes}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold ${visual.badgeClass}`}
                  >
                    <IconComp size={14} />
                    {visual.labelCurta}
                  </span>
                  <span className="text-xs text-muted font-medium">
                    {topico.total_erros === 0
                      ? 'Nenhum erro'
                      : `${topico.total_erros} ${topico.total_erros === 1 ? 'erro' : 'erros'}`}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="h-1.5 w-full rounded-full bg-[var(--c-sidebar)] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${visual.barClass}`}
                      style={{ width: `${Math.max(taxaAcertoPct, 8)}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted">
                    Classificação: {topico.criticidade}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Card de Destaque: Subturma Automática */}
      {subturmaPrincipal ? (
        <div className="rounded-2xl bg-[var(--c-surface)] border-2 border-[var(--c-accent)]/60 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[var(--c-accent)]/15 border border-[var(--c-accent)]/40 text-[var(--c-accent)] flex items-center justify-center shrink-0">
                <Users size={22} />
              </div>
              <div>
                <p className="text-xs font-extrabold text-[var(--c-accent)]">
                  Alocação Automática por Maior Gap
                </p>
                <h3 className="text-base sm:text-lg font-extrabold text-fg">
                  {subturmaPrincipal.nome}
                </h3>
              </div>
            </div>

            <span className="self-start sm:self-center px-3 py-1.5 rounded-lg bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] text-xs font-mono font-bold text-[var(--c-accent)]">
              {subturmaPrincipal.codigo_acesso_simulado}
            </span>
          </div>

          <p className="text-sm text-fg-2 leading-relaxed">
            {subturmaPrincipal.motivo_criacao}
          </p>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] text-fg-2 font-semibold">
              Prioridade: {subturmaPrincipal.nivel_urgencia}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] text-fg-2 font-semibold">
              Status: Alocado automaticamente
            </span>
          </div>

          {subturmasSecundarias.length > 0 && (
            <div className="pt-3 border-t border-[var(--c-surface-2)] space-y-2">
              <p className="text-xs font-bold text-muted">
                Outras subturmas de apoio vinculadas
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {subturmasSecundarias.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-3 rounded-xl bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-fg truncate">
                        {sub.nome}
                      </p>
                      <p className="text-xs text-muted">
                        {sub.criticidade}
                      </p>
                    </div>
                    <span className="text-xs font-mono text-muted shrink-0">
                      {sub.codigo_acesso_simulado}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl bg-[var(--c-surface)] border-2 border-emerald-500/40 p-5 sm:p-6 flex items-start gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shrink-0">
            <Award size={22} />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-extrabold text-emerald-400">
              Nível Avançado Liberado
            </p>
            <h3 className="text-base sm:text-lg font-extrabold text-fg">
              Nenhuma Subturma de Reforço Necessária
            </h3>
            <p className="text-sm text-fg-2">
              Você acertou todas as questões da prova diagnóstica. Avance para
              receber seu parecer e desafios de aprofundamento.
            </p>
          </div>
        </div>
      )}

      {/* Estado de Loading Elegante enquanto Gemini processa */}
      {isGenerating && (
        <div className="rounded-2xl bg-[var(--c-surface)] border border-[var(--c-accent)]/40 p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--c-accent)]/15 border border-[var(--c-accent)]/40 text-[var(--c-accent)] flex items-center justify-center shrink-0">
              <Loader2 size={20} className="animate-spin" />
            </div>
            <div>
              <p className="text-sm font-bold text-fg flex items-center gap-2">
                <Cpu size={15} className="text-[var(--c-accent)]" />
                Gemini 2.5 Flash está montando seu plano sob medida...
              </p>
              <p className="text-xs text-muted">
                Analisando exclusivamente os tópicos com erro, escrevendo exemplos
                guiados e gerando questões inéditas de reforço.
              </p>
            </div>
          </div>

          <div className="space-y-2.5 animate-pulse">
            <div className="h-3 w-3/4 rounded bg-[var(--c-surface-2)]" />
            <div className="h-3 w-full rounded bg-[var(--c-surface-2)]" />
            <div className="h-3 w-5/6 rounded bg-[var(--c-surface-2)]" />
          </div>
        </div>
      )}

      {/* Barra de Ações */}
      <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 pt-2">
        <button
          type="button"
          disabled={isGenerating}
          onClick={onVoltarProva}
          className="w-full sm:w-auto px-5 py-3 rounded-xl text-sm font-bold bg-[var(--c-surface)] border border-[var(--c-surface-2)] text-fg-2 hover:text-fg hover:border-slate-500 disabled:opacity-40 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <ArrowLeft size={16} />
          Revisar Respostas
        </button>

        <button
          type="button"
          disabled={isGenerating}
          onClick={onGerarPlanoIA}
          className="w-full sm:w-auto min-w-72 px-7 py-3.5 rounded-xl text-sm font-extrabold bg-[var(--c-accent)] text-accent-fg hover:bg-[var(--c-accent-hover)] disabled:opacity-60 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {isGenerating ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              Gerando Plano com IA...
            </>
          ) : (
            <>
              <Sparkles size={18} />
              Gerar Meu Plano de Estudo com IA
            </>
          )}
        </button>
      </div>
    </section>
  );
}
