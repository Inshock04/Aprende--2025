import { Check, ClipboardList, Layers, Sparkles } from 'lucide-react';

export type EtapaNivelamento = 1 | 2 | 3;

interface NivelamentoStepperProps {
  etapaAtual: EtapaNivelamento;
  etapaMaximaLiberada: EtapaNivelamento;
  onSelectEtapa: (etapa: EtapaNivelamento) => void;
}

const ETAPAS: readonly {
  readonly numero: EtapaNivelamento;
  readonly titulo: string;
  readonly subtitulo: string;
  readonly Icon: typeof ClipboardList;
}[] = [
  {
    numero: 1,
    titulo: 'Prova Diagnóstica',
    subtitulo: '6 questões de lógica',
    Icon: ClipboardList,
  },
  {
    numero: 2,
    titulo: 'Diagnóstico & Subturma',
    subtitulo: 'Mapa de gaps',
    Icon: Layers,
  },
  {
    numero: 3,
    titulo: 'Trilha IA Personalizada',
    subtitulo: 'Reforço sob medida',
    Icon: Sparkles,
  },
];

export default function NivelamentoStepper({
  etapaAtual,
  etapaMaximaLiberada,
  onSelectEtapa,
}: NivelamentoStepperProps) {
  return (
    <nav
      aria-label="Progresso do Nivelamento Inteligente"
      className="rounded-2xl bg-[var(--c-surface)] border border-[var(--c-surface-2)] p-3 sm:p-4"
    >
      <ol className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
        {ETAPAS.map((etapa) => {
          const isAtual = etapaAtual === etapa.numero;
          const isConcluida = etapaAtual > etapa.numero;
          const isAcessivel = etapa.numero <= etapaMaximaLiberada;
          const IconComponent = etapa.Icon;

          return (
            <li key={etapa.numero}>
              <button
                type="button"
                disabled={!isAcessivel}
                onClick={() => isAcessivel && onSelectEtapa(etapa.numero)}
                className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-colors ${
                  isAtual
                    ? 'bg-accent-soft border-accent text-fg'
                    : isConcluida
                      ? 'bg-[var(--c-sidebar)] border-emerald-500/40 text-fg-2 hover:border-emerald-400/70 cursor-pointer'
                      : isAcessivel
                        ? 'bg-[var(--c-sidebar)] border-[var(--c-surface-2)] text-fg-2 hover:border-[var(--c-accent)]/50 cursor-pointer'
                        : 'bg-[var(--c-sidebar)]/60 border-[var(--c-surface-2)]/70 text-muted cursor-not-allowed'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${
                    isAtual
                      ? 'bg-accent border-accent text-accent-fg'
                      : isConcluida
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                        : 'bg-[var(--c-surface)] border-[var(--c-surface-2)] text-muted'
                  }`}
                >
                  {isConcluida ? (
                    <Check size={18} strokeWidth={2.5} />
                  ) : (
                    <IconComponent size={18} />
                  )}
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-bold text-muted">
                    Passo {etapa.numero} de 3
                  </p>
                  <p className="text-sm font-bold truncate text-fg">
                    {etapa.titulo}
                  </p>
                  <p className="text-xs text-muted truncate">
                    {etapa.subtitulo}
                  </p>
                </div>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
