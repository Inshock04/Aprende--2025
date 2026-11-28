import { useState } from 'react';
import {
  Calculator,
  Calendar,
  ChevronDown,
  ChevronUp,
  Edit3,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  PlanoAvaliacaoItem,
  PlanoAvaliativoConfig,
  RegraCalculoPlano,
  RegraP3,
} from '../../types/diarioClasse';
import { formatarDataCurta, formatarNota } from '../../utils/diarioClasseCalc';

interface PlanoAvaliativoConfiguratorProps {
  config: PlanoAvaliativoConfig;
  itensPlano: PlanoAvaliacaoItem[];
  onChangeConfig: (patch: Partial<PlanoAvaliativoConfig>) => void;
  onAddItem: () => void;
  onEditItem: (item: PlanoAvaliacaoItem) => void;
  onRemoveItem: (itemId: string) => void;
  onMoveItem?: (itemId: string, direction: -1 | 1) => void;
}

const REGRAS_CALCULO: Array<{
  value: RegraCalculoPlano;
  label: string;
  desc: string;
}> = [
  {
    value: 'media_ponderada',
    label: 'Por Peso',
    desc: 'Cada prova tem um peso no cálculo da média.',
  },
  {
    value: 'media_aritmetica',
    label: 'Média',
    desc: 'Média simples entre as provas lançadas.',
  },
  {
    value: 'soma_pontos',
    label: 'Soma',
    desc: 'Soma direta das notas das avaliações.',
  },
];

const REGRAS_P3_COMPACTAS: Array<{
  value: RegraP3;
  label: string;
  desc: string;
}> = [
  {
    value: 'sem_p3',
    label: 'Sem P3',
    desc: 'Apenas as provas normais contam na média final.',
  },
  {
    value: 'substitui_menor_p1_p2',
    label: 'Substitutiva',
    desc: 'Substitui a menor nota entre P1 e P2, se a P3 for maior.',
  },
  {
    value: 'exame_final',
    label: 'Exame Final',
    desc: 'Faz a média entre a nota atual e a P3 para quem ficar abaixo.',
  },
];

function formatarPesoLabel(peso: number): string {
  return Number.isInteger(peso) ? String(peso) : peso.toString().replace('.', ',');
}

export default function PlanoAvaliativoConfigurator({
  config,
  itensPlano,
  onChangeConfig,
  onAddItem,
  onEditItem,
  onRemoveItem,
}: PlanoAvaliativoConfiguratorProps) {
  const [expandido, setExpandido] = useState(true);

  const somaMaximos = itensPlano.reduce((acc, i) => acc + i.valorMaximo, 0);
  const somaPesos = itensPlano.reduce((acc, i) => acc + i.peso, 0);

  // Sempre mostra cards vazios com "+" para completar pelo menos 4 posições (ou +1 no final)
  const qtdCardsVazios = Math.max(1, 4 - itensPlano.length);

  return (
    <section className="bg-[var(--c-surface)] border border-[var(--c-line)] rounded-2xl overflow-hidden">
      {/* Cabeçalho */}
      <div className="px-4 md:px-5 py-3.5 bg-[var(--c-surface)] border-b border-[var(--c-line)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h3 className="text-sm font-bold text-fg">Configuração do Plano de Provas</h3>
          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[var(--c-app)] border border-[var(--c-line)] text-fg-2 tabular-nums">
            {itensPlano.length} {itensPlano.length === 1 ? 'prova' : 'provas'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setExpandido((v) => !v)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-[var(--c-app)] border border-[var(--c-line)] text-fg-2 hover:text-fg transition-colors cursor-pointer"
        >
          <span>{expandido ? 'Recolher' : 'Configurar'}</span>
          {expandido ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {expandido && (
        <div className="p-4 md:p-5 space-y-5">
          {/* Como vai funcionar o cálculo: Por Peso, Média ou Soma */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs font-bold text-fg-2">
                <Calculator className="w-3.5 h-3.5 text-[var(--c-accent)]" />
                <span>Como vai funcionar o cálculo</span>
              </label>

              {config.regraCalculo === 'soma_pontos' && (
                <span className="text-xs font-bold text-fg-2 tabular-nums">
                  Total: {formatarNota(somaMaximos)} pts
                </span>
              )}
              {config.regraCalculo === 'media_ponderada' && (
                <span className="text-xs font-bold text-fg-2 tabular-nums">
                  Soma dos pesos: {formatarPesoLabel(Math.round(somaPesos * 100) / 100)}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {REGRAS_CALCULO.map((regra) => {
                const ativa = config.regraCalculo === regra.value;
                return (
                  <button
                    key={regra.value}
                    type="button"
                    onClick={() => onChangeConfig({ regraCalculo: regra.value })}
                    className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      ativa
                        ? 'bg-[var(--c-accent)]/10 border-[var(--c-accent)] shadow-md'
                        : 'bg-[var(--c-app)] border-[var(--c-line)] hover:border-zinc-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-extrabold ${ativa ? 'text-[var(--c-accent)]' : 'text-white'}`}>
                        {regra.label}
                      </span>
                      <span
                        className={`w-3 h-3 rounded-full border ${
                          ativa ? 'bg-[var(--c-accent)] border-[var(--c-accent)]' : 'border-zinc-600'
                        }`}
                      />
                    </div>
                    <p className="text-xs text-muted mt-1">{regra.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cards das provas + Cards vazios com "+" no meio */}
          <div className="space-y-2.5">
            <span className="block text-xs font-bold text-fg-2">
              Provas e Avaliações
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {itensPlano.map((item) => (
                <div
                  key={item.id}
                  className="bg-[var(--c-app)] border border-[var(--c-line)] hover:border-zinc-500 rounded-2xl p-4 flex flex-col justify-between gap-3 min-h-[124px] transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-[var(--c-accent)]/15 text-[var(--c-accent)] border border-[var(--c-accent)]/30 text-xs font-extrabold">
                      {item.sigla}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditItem(item)}
                        title="Editar"
                        className="p-1.5 rounded-lg text-muted hover:text-fg hover:bg-fg/5 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        title="Remover"
                        className="p-1.5 rounded-lg text-muted hover:text-[var(--c-bad)] hover:bg-[var(--c-bad)]/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs font-bold text-fg line-clamp-2" title={item.nomeDescricao}>
                    {item.nomeDescricao}
                  </p>

                  <div className="flex items-center justify-between text-xs text-muted tabular-nums pt-1 border-t border-[var(--c-line)]/60">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-muted" />
                      {formatarDataCurta(item.dataPrevista)}
                    </span>
                    <span className="font-semibold text-fg-2">
                      {config.regraCalculo === 'media_ponderada'
                        ? `Peso ${formatarPesoLabel(item.peso)}`
                        : `Máx ${formatarNota(item.valorMaximo)}`}
                    </span>
                  </div>
                </div>
              ))}

              {Array.from({ length: qtdCardsVazios }).map((_, idx) => (
                <button
                  key={`empty-slot-${idx}`}
                  type="button"
                  onClick={onAddItem}
                  aria-label="Adicionar prova ou avaliação"
                  className="group min-h-[124px] rounded-2xl border-2 border-dashed border-[var(--c-line)] hover:border-[var(--c-accent)] bg-[var(--c-app)]/60 hover:bg-[var(--c-accent)]/5 flex flex-col items-center justify-center gap-2 p-4 transition-all cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-full bg-[var(--c-surface)] border border-[var(--c-line)] group-hover:border-[var(--c-accent)]/50 group-hover:bg-[var(--c-accent)]/15 text-muted group-hover:text-[var(--c-accent)] flex items-center justify-center transition-colors">
                    <Plus className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-muted group-hover:text-fg transition-colors">
                    Adicionar prova
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Regra da P3 e Média de Corte (simplificado) */}
          <div className="pt-3 border-t border-[var(--c-line)] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-fg-2">
                Regra da P3
              </span>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-muted">Média de corte:</span>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  max="10"
                  aria-label="Média de corte"
                  value={config.notaMinimaAprovacao}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    if (!Number.isNaN(num) && num >= 1 && num <= 10) {
                      onChangeConfig({ notaMinimaAprovacao: Math.round(num * 10) / 10 });
                    }
                  }}
                  className="w-16 text-center bg-[var(--c-app)] border border-[var(--c-line)] rounded-xl px-2 py-1 text-xs font-bold text-fg tabular-nums focus:outline-none focus:border-[var(--c-accent)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {REGRAS_P3_COMPACTAS.map((op) => {
                const ativa = config.regraP3 === op.value;
                return (
                  <button
                    key={op.value}
                    type="button"
                    onClick={() => onChangeConfig({ regraP3: op.value })}
                    className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      ativa
                        ? 'bg-[var(--c-warn)]/10 border-[var(--c-warn)] shadow-md'
                        : 'bg-[var(--c-app)] border-[var(--c-line)] hover:border-zinc-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-extrabold ${ativa ? 'text-[var(--c-warn)]' : 'text-fg'}`}>
                        {op.label}
                      </span>
                      <span
                        className={`w-3 h-3 rounded-full border ${
                          ativa ? 'bg-[var(--c-warn)] border-[var(--c-warn)]' : 'border-zinc-600'
                        }`}
                      />
                    </div>
                    <p className="text-xs text-muted mt-1">{op.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
