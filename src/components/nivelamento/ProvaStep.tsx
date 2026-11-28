import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  EyeOff,
  FlaskConical,
  Lock,
  RotateCcw,
  Target,
} from 'lucide-react';
import {
  AlternativaId,
  QuestaoNivelamento,
} from '../../lib/nivelamentoApi';
import {
  NivelamentoSegurancaConfig,
  NivelamentoViolacao,
} from '../../lib/nivelamentoStore';

interface ProvaStepProps {
  questoes: readonly QuestaoNivelamento[];
  indiceAtual: number;
  respostas: Readonly<Record<string, AlternativaId | undefined>>;
  onSelecionarAlternativa: (questaoId: string, altId: AlternativaId) => void;
  onMudarIndice: (novoIndice: number) => void;
  onFinalizarProva: () => void;
  onAplicarSimulacao: (modo: 'gaps' | 'gabarito') => void;
  onLimparRespostas: () => void;
  tituloProva?: string;
  turmaNome?: string;
  tempoRestanteSegundos?: number | null;
  seguranca?: NivelamentoSegurancaConfig;
  violacoes?: readonly NivelamentoViolacao[];
  mostrarSimulacao?: boolean;
}

function formatarCronometro(segundos: number): string {
  const safe = Math.max(0, Math.floor(segundos));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function ProvaStep({
  questoes,
  indiceAtual,
  respostas,
  onSelecionarAlternativa,
  onMudarIndice,
  onFinalizarProva,
  onAplicarSimulacao,
  onLimparRespostas,
  tituloProva,
  turmaNome,
  tempoRestanteSegundos = null,
  seguranca,
  violacoes = [],
  mostrarSimulacao = true,
}: ProvaStepProps) {
  const questaoAtual = questoes[indiceAtual];
  const totalQuestoes = questoes.length;
  const respostaAtual = questaoAtual ? respostas[questaoAtual.id] : undefined;
  const totalRespondidas = questoes.filter((q) => Boolean(respostas[q.id])).length;
  const todasRespondidas = totalRespondidas === totalQuestoes;
  const ehUltima = indiceAtual === totalQuestoes - 1;
  const progressoPct =
    totalQuestoes > 0 ? Math.round(((indiceAtual + 1) / totalQuestoes) * 100) : 0;

  if (!questaoAtual) {
    return null;
  }

  const timerCritico = tempoRestanteSegundos !== null && tempoRestanteSegundos <= 60;
  const timerAlerta =
    tempoRestanteSegundos !== null && tempoRestanteSegundos > 60 && tempoRestanteSegundos <= 300;

  return (
    <section className="space-y-5">
      {/* Cabeçalho de tempo e segurança da prova aplicada */}
      {(tituloProva || tempoRestanteSegundos !== null || seguranca) && (
        <div className="rounded-2xl bg-[var(--c-surface)] border border-[var(--c-surface-2)] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1">
            {tituloProva && (
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-extrabold text-fg">
                  {tituloProva}
                </h2>
                {turmaNome && (
                  <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[var(--c-accent)]/15 border border-[var(--c-accent)]/35 text-[var(--c-accent)]">
                    {turmaNome}
                  </span>
                )}
              </div>
            )}

            {seguranca && (seguranca.proibirFecharJanela || seguranca.proibirMinimizarJanela) && (
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                {seguranca.proibirFecharJanela && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-500/15 border border-red-500/30 text-red-300">
                    <Lock size={11} />
                    Proibido fechar a janela
                  </span>
                )}
                {seguranca.proibirMinimizarJanela && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300">
                    <EyeOff size={11} />
                    Proibido minimizar ou trocar de aba
                  </span>
                )}
              </div>
            )}
          </div>

          {tempoRestanteSegundos !== null && (
            <div
              className={`px-4 py-2 rounded-xl border font-extrabold text-sm inline-flex items-center gap-2 shrink-0 ${
                timerCritico
                  ? 'bg-red-500/15 border-red-500/50 text-red-300 animate-pulse'
                  : timerAlerta
                    ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                    : 'bg-[var(--c-sidebar)] border-[var(--c-surface-2)] text-fg'
              }`}
            >
              <Clock size={16} className={timerCritico ? 'text-red-400' : 'text-[var(--c-accent)]'} />
              <span>Tempo restante: {formatarCronometro(tempoRestanteSegundos)}</span>
            </div>
          )}
        </div>
      )}

      {/* Alerta de violações de segurança detectadas */}
      {violacoes.length > 0 && (
        <div className="rounded-2xl bg-red-500/12 border border-red-500/40 p-4 flex items-start gap-3 text-xs text-red-200">
          <AlertTriangle size={18} className="text-red-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-extrabold text-red-300">
              Atenção: {violacoes.length} tentativa(s) de saída/minimização detectada(s)
            </p>
            <p className="text-red-200/90">
              {violacoes[violacoes.length - 1]?.motivo} (Máximo permitido: 3 avisos antes do encerramento automático).
            </p>
          </div>
        </div>
      )}

      {/* Barra de simulação rápida para demonstração */}
      {mostrarSimulacao && (
        <div className="rounded-2xl bg-[var(--c-surface)] border border-[var(--c-surface-2)] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[var(--c-accent)]/15 border border-[var(--c-accent)]/30 text-[var(--c-accent)] flex items-center justify-center shrink-0">
              <FlaskConical size={18} />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--c-accent)]">
                Modo Demonstração / Teste
              </p>
              <p className="text-xs text-muted">
                Responda manualmente ou preencha rapidamente para testar o motor de gaps.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onAplicarSimulacao('gaps')}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] text-fg-2 hover:border-[var(--c-accent)] hover:text-[var(--c-accent)] transition-colors cursor-pointer"
            >
              Simular Gaps
            </button>
            <button
              type="button"
              onClick={() => onAplicarSimulacao('gabarito')}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] text-fg-2 hover:border-emerald-500 hover:text-emerald-400 transition-colors cursor-pointer"
            >
              Simular 100% ({totalQuestoes}/{totalQuestoes})
            </button>
            <button
              type="button"
              onClick={onLimparRespostas}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] text-muted hover:text-fg transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw size={13} />
              Limpar
            </button>
          </div>
        </div>
      )}

      {/* Card principal da questão atual */}
      <div className="rounded-2xl bg-[var(--c-surface)] border border-[var(--c-surface-2)] p-5 sm:p-8 space-y-6">
        {/* Topo: progresso e tópico */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--c-accent)]/15 border border-[var(--c-accent)]/35 text-[var(--c-accent)] text-xs font-extrabold tracking-wide">
                <Target size={14} />
                Questão {indiceAtual + 1}/{totalQuestoes}
              </span>
              <span className="text-xs font-semibold text-muted">
                {totalRespondidas} de {totalQuestoes} respondidas
              </span>
            </div>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] text-fg-2 text-xs font-semibold">
              <BookOpen size={13} className="text-[var(--c-accent)]" />
              {questaoAtual.topico_gap}
            </span>
          </div>

          {/* Barra de progresso linear leve */}
          <div className="h-2 w-full rounded-full bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] overflow-hidden">
            <div
              className="h-full bg-[var(--c-accent)] transition-all duration-300"
              style={{ width: `${progressoPct}%` }}
            />
          </div>

          {/* Navegação rápida entre as questões */}
          <div className="flex items-center gap-2 pt-1 overflow-x-auto">
            {questoes.map((q, idx) => {
              const respondida = Boolean(respostas[q.id]);
              const ativa = idx === indiceAtual;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onMudarIndice(idx)}
                  aria-label={`Ir para questão ${idx + 1}`}
                  className={`h-8 min-w-8 px-2.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    ativa
                      ? 'bg-[var(--c-accent)] border-[var(--c-accent)] text-accent-fg'
                      : respondida
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                        : 'bg-[var(--c-sidebar)] border-[var(--c-surface-2)] text-muted hover:border-slate-500'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        {/* Enunciado */}
        <div className="space-y-2 pt-1">
          <h2 className="text-base sm:text-xl font-bold text-fg leading-relaxed">
            {questaoAtual.enunciado}
          </h2>
          <p className="text-xs text-muted">
            Selecione a alternativa correta para avançar no nivelamento.
          </p>
        </div>

        {/* Alternativas */}
        <div className="space-y-3" role="radiogroup" aria-label="Alternativas da questão">
          {questaoAtual.alternativas.map((alt) => {
            const selecionada = respostaAtual === alt.id;
            return (
              <button
                key={alt.id}
                type="button"
                role="radio"
                aria-checked={selecionada}
                onClick={() => onSelecionarAlternativa(questaoAtual.id, alt.id)}
                className={`w-full text-left p-4 rounded-xl border transition-colors flex items-center gap-3.5 cursor-pointer ${
                  selecionada
                    ? 'bg-accent-soft border-accent text-fg'
                    : 'bg-[var(--c-sidebar)] border-[var(--c-surface-2)] text-fg-2 hover:border-slate-500 hover:text-fg'
                }`}
              >
                <span
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 border transition-colors ${
                    selecionada
                      ? 'bg-[var(--c-accent)] border-[var(--c-accent)] text-accent-fg'
                      : 'bg-[var(--c-surface)] border-[var(--c-surface-2)] text-muted'
                  }`}
                >
                  {alt.id}
                </span>
                <span className="flex-1 text-sm sm:text-base font-medium">
                  {alt.texto}
                </span>
                {selecionada && (
                  <CheckCircle2 size={18} className="text-[var(--c-accent)] shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Controles centralizados de navegação */}
        <div className="pt-4 border-t border-[var(--c-surface-2)] flex flex-col sm:flex-row items-center justify-center gap-3">
          {indiceAtual > 0 && (
            <button
              type="button"
              onClick={() => onMudarIndice(indiceAtual - 1)}
              className="w-full sm:w-auto px-5 py-3 rounded-xl text-sm font-bold bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] text-fg-2 hover:border-slate-500 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <ArrowLeft size={16} />
              Anterior
            </button>
          )}

          {!ehUltima ? (
            <button
              type="button"
              disabled={!respostaAtual}
              onClick={() => onMudarIndice(indiceAtual + 1)}
              className="w-full sm:w-auto min-w-56 px-6 py-3 rounded-xl text-sm font-extrabold bg-[var(--c-accent)] text-accent-fg hover:bg-[var(--c-accent-hover)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              Próxima Questão
              <ArrowRight size={16} />
            </button>
          ) : (
            <button
              type="button"
              disabled={!todasRespondidas}
              onClick={onFinalizarProva}
              className="w-full sm:w-auto min-w-64 px-7 py-3.5 rounded-xl text-sm font-extrabold bg-[var(--c-accent)] text-accent-fg hover:bg-[var(--c-accent-hover)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              Finalizar e Analisar Meus Gaps
              <ArrowRight size={16} />
            </button>
          )}
        </div>

        {ehUltima && !todasRespondidas && (
          <p className="text-center text-xs text-amber-400">
            Responda todas as {totalQuestoes} questões para liberar a análise de gaps.
          </p>
        )}
      </div>
    </section>
  );
}
