import { useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Info,
  Lightbulb,
  ListChecks,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  AlternativaId,
  PlanoDeEstudoGap,
  TrilhaPersonalizadaPorGaps,
} from '../../lib/nivelamentoApi';

interface PlanoEstudoStepProps {
  trilha: TrilhaPersonalizadaPorGaps;
  usedFallback: boolean;
  fallbackReason: string | null;
  onVoltarDiagnostico: () => void;
  onReiniciarTudo: () => void;
}

interface GapAccordionCardProps {
  plano: PlanoDeEstudoGap;
  indice: number;
  padraoAberto: boolean;
}

function GapAccordionCard({
  plano,
  indice,
  padraoAberto,
}: GapAccordionCardProps) {
  const [aberto, setAberto] = useState(padraoAberto);
  const [respostasMiniQuiz, setRespostasMiniQuiz] = useState<
    Record<number, AlternativaId | undefined>
  >({});

  const totalQuestoes = plano.questoes_reforco.length;
  const totalRespondidas = plano.questoes_reforco.filter(
    (_, idx) => respostasMiniQuiz[idx] !== undefined,
  ).length;
  const totalAcertos = plano.questoes_reforco.filter(
    (q, idx) => respostasMiniQuiz[idx] === q.resposta_correta,
  ).length;
  const superouGap = totalRespondidas === totalQuestoes && totalAcertos === totalQuestoes;

  const isUrgenciaAlta = plano.nivel_urgencia.toLowerCase().includes('alta') ||
    plano.nivel_urgencia.toLowerCase().includes('crítico');

  return (
    <article className="rounded-2xl bg-[var(--c-surface)] border border-[var(--c-surface-2)] overflow-hidden">
      {/* Cabeçalho expansível */}
      <button
        type="button"
        onClick={() => setAberto((prev) => !prev)}
        aria-expanded={aberto}
        className="w-full p-5 sm:p-6 flex items-center justify-between gap-4 text-left hover:bg-fg/[0.02] transition-colors cursor-pointer"
      >
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-extrabold text-[var(--c-accent)]">
              Plano de Reforço #{indice + 1}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-md text-xs font-bold border ${
                isUrgenciaAlta
                  ? 'bg-rose-500/15 text-rose-400 border-rose-500/35'
                  : 'bg-amber-500/15 text-amber-400 border-amber-500/35'
              }`}
            >
              Urgência: {plano.nivel_urgencia}
            </span>
            {superouGap && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/35">
                <CheckCircle2 size={12} />
                Mini-quiz superado ({totalAcertos}/{totalQuestoes})
              </span>
            )}
          </div>
          <h3 className="text-base sm:text-lg font-extrabold text-fg">
            {plano.topico}
          </h3>
        </div>

        <div className="w-9 h-9 rounded-xl bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] text-fg-2 flex items-center justify-center shrink-0">
          {aberto ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
      </button>

      {/* Conteúdo expandido */}
      {aberto && (
        <div className="px-5 pb-6 sm:px-6 sm:pb-7 pt-2 border-t border-[var(--c-surface-2)] space-y-6">
          {/* Explicação + Exemplo Resolvido */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3">
            <div className="rounded-xl bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] p-4 sm:p-5 space-y-2.5">
              <h4 className="text-xs font-extrabold text-[var(--c-accent)] flex items-center gap-2">
                <BookOpen size={15} />
                Explicação Didática Sob Medida
              </h4>
              <p className="text-sm text-fg-2 leading-relaxed whitespace-pre-line">
                {plano.explicacao_didatica}
              </p>
            </div>

            <div className="rounded-xl bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] p-4 sm:p-5 space-y-2.5">
              <h4 className="text-xs font-extrabold text-emerald-400 flex items-center gap-2">
                <Lightbulb size={15} />
                Exemplo Resolvido Passo a Passo
              </h4>
              <p className="text-sm text-fg-2 leading-relaxed whitespace-pre-line">
                {plano.exemplo_resolvido}
              </p>
            </div>
          </div>

          {/* Mini-Quiz Interativo com as 2 Questões Inéditas */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-extrabold text-fg-2 flex items-center gap-2">
                <ListChecks size={16} className="text-[var(--c-accent)]" />
                Mini-Quiz de Reforço ({totalQuestoes} Questões Inéditas)
              </h4>

              <span className="text-xs font-bold text-muted">
                Resultado atual:{' '}
                <span className="text-fg">
                  {totalAcertos}/{totalQuestoes} acertos
                </span>
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {plano.questoes_reforco.map((questao, qIdx) => {
                const marcada = respostasMiniQuiz[qIdx];
                const respondida = marcada !== undefined;
                const acertou = respondida && marcada === questao.resposta_correta;

                return (
                  <div
                    key={`${plano.topico}-ref-${qIdx}`}
                    className="rounded-xl bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] p-4 sm:p-5 space-y-3.5 flex flex-col"
                  >
                    <p className="text-sm font-bold text-fg leading-relaxed">
                      <span className="text-[var(--c-accent)] mr-1.5">
                        Q{qIdx + 1}.
                      </span>
                      {questao.enunciado}
                    </p>

                    <div className="space-y-2 flex-1">
                      {questao.alternativas.map((alt) => {
                        const isPicked = marcada === alt.id;
                        const isCorrectHighlight =
                          respondida && alt.id === questao.resposta_correta;
                        const isWrongHighlight =
                          respondida && isPicked && !acertou;

                        return (
                          <button
                            key={alt.id}
                            type="button"
                            onClick={() =>
                              setRespostasMiniQuiz((prev) => ({
                                ...prev,
                                [qIdx]: alt.id,
                              }))
                            }
                            className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm transition-colors flex items-center gap-2.5 cursor-pointer ${
                              isWrongHighlight
                                ? 'bg-rose-500/15 border-rose-500 text-rose-300'
                                : isCorrectHighlight
                                  ? 'bg-emerald-500/15 border-emerald-500 text-emerald-300 font-semibold'
                                  : 'bg-[var(--c-surface)] border-[var(--c-surface-2)] text-fg-2 hover:border-[var(--c-accent)]/60 hover:text-fg'
                            }`}
                          >
                            <span
                              className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-extrabold shrink-0 ${
                                isWrongHighlight
                                  ? 'bg-rose-500 text-white'
                                  : isCorrectHighlight
                                    ? 'bg-emerald-500 text-accent-fg'
                                    : 'bg-[var(--c-sidebar)] border border-[var(--c-surface-2)] text-muted'
                              }`}
                            >
                              {alt.id}
                            </span>
                            <span className="flex-1">{alt.texto}</span>
                            {isCorrectHighlight && (
                              <CheckCircle2
                                size={15}
                                className="text-emerald-400 shrink-0"
                              />
                            )}
                            {isWrongHighlight && (
                              <XCircle
                                size={15}
                                className="text-rose-400 shrink-0"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {respondida && (
                      <div
                        className={`p-3 rounded-lg border text-xs leading-relaxed space-y-1 ${
                          acertou
                            ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
                            : 'bg-amber-500/10 border-amber-500/35 text-amber-200'
                        }`}
                      >
                        <p className="font-bold flex items-center gap-1.5">
                          {acertou ? (
                            <>
                              <CheckCircle2 size={14} />
                              Correto! Dúvida vencida nesta questão.
                            </>
                          ) : (
                            <>
                              <XCircle size={14} />
                              Gabarito: alternativa{' '}
                              {questao.resposta_correta.toUpperCase()}.
                            </>
                          )}
                        </p>
                        <p className="text-fg-2">
                          {questao.comentario_resolucao}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

export default function PlanoEstudoStep({
  trilha,
  usedFallback,
  fallbackReason,
  onVoltarDiagnostico,
  onReiniciarTudo,
}: PlanoEstudoStepProps) {
  return (
    <section className="space-y-6">
      {/* Aviso discreto quando em modo fallback simulado */}
      {usedFallback && (
        <div
          className="rounded-xl bg-[var(--c-surface)] p-4 flex items-start gap-3"
          title={fallbackReason ?? undefined}
        >
          <Info size={18} className="text-muted shrink-0 mt-0.5" />
          <div className="space-y-0.5 text-xs">
            <p className="font-bold text-fg">Plano montado no modo demonstração</p>
            <p className="text-muted">
              Este plano foi montado a partir dos erros da sua prova, com os mesmos
              tópicos e exercícios de reforço.
            </p>
          </div>
        </div>
      )}

      {/* Card de Análise Geral da IA */}
      <div className="rounded-2xl bg-[var(--c-surface)] border border-[var(--c-accent)]/50 p-5 sm:p-7 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-extrabold text-[var(--c-accent)]">
            {trilha.modo_avancado ? (
              <Award size={16} />
            ) : (
              <Sparkles size={16} />
            )}
            Análise Personalizada da IA
          </span>
          <span className="text-xs px-2.5 py-1 rounded-md bg-[var(--c-sidebar)] text-muted">
            {trilha.modelo_utilizado}
          </span>
        </div>

        <p className="text-sm sm:text-base text-fg-2 leading-relaxed">
          {trilha.diagnostico_geral}
        </p>
      </div>

      {/* Cenário 100% de Acerto: Desafios Avançados */}
      {trilha.modo_avancado && trilha.desafios_avancados.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-extrabold text-emerald-400 flex items-center gap-2">
            <Compass size={16} />
            Desafios Avançados Recomendados
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {trilha.desafios_avancados.map((desafio) => (
              <div
                key={desafio.titulo}
                className="rounded-2xl bg-[var(--c-surface)] border border-[var(--c-surface-2)] p-5 space-y-3"
              >
                <span className="inline-block px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  {desafio.tema}
                </span>
                <h4 className="text-sm font-extrabold text-fg">
                  {desafio.titulo}
                </h4>
                <p className="text-xs text-muted leading-relaxed">
                  {desafio.descricao}
                </p>
                <p className="text-xs font-semibold text-[var(--c-accent)] pt-1">
                  Objetivo: {desafio.objetivo}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Cards Expansíveis por Gap Detectado */}
      {trilha.planos_de_estudo.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-fg-2 flex items-center gap-2">
              <BookOpen size={16} className="text-[var(--c-accent)]" />
              Planos de Estudo por Gap ({trilha.planos_de_estudo.length})
            </h3>
            <span className="text-xs text-muted">
              Clique em um card para expandir ou recolher
            </span>
          </div>

          <div className="space-y-4">
            {trilha.planos_de_estudo.map((plano, idx) => (
              <GapAccordionCard
                key={`${plano.topico}-${idx}`}
                plano={plano}
                indice={idx}
                padraoAberto={idx === 0}
              />
            ))}
          </div>
        </div>
      )}

      {/* Ações Finais */}
      <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={onVoltarDiagnostico}
          className="w-full sm:w-auto px-5 py-3 rounded-xl text-sm font-bold bg-[var(--c-surface)] border border-[var(--c-surface-2)] text-fg-2 hover:text-fg hover:border-slate-500 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <ArrowLeft size={16} />
          Voltar ao Diagnóstico
        </button>

        <button
          type="button"
          onClick={onReiniciarTudo}
          className="w-full sm:w-auto px-6 py-3 rounded-xl text-sm font-extrabold bg-[var(--c-accent)] text-accent-fg hover:bg-[var(--c-accent-hover)] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw size={16} />
          Refazer Prova de Nivelamento
        </button>
      </div>
    </section>
  );
}
