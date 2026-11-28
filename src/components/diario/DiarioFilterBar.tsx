import {
  ClipboardList,
  FileSpreadsheet,
  GraduationCap,
  Grid3X3,
  ListChecks,
  Plus,
  Users,
} from 'lucide-react';
import { Disciplina } from '../../types/diarioClasse';

export type ModuloDiarioTab = 'chamada' | 'notas';
export type VisaoChamadaTab = 'lista' | 'mapa';

interface DiarioFilterBarProps {
  disciplinas: Disciplina[];
  disciplinaId: string | null;
  onSelectDisciplinaId: (id: string) => void;
  moduloAtivo: ModuloDiarioTab | null;
  onChangeModulo: (tab: ModuloDiarioTab) => void;
  visaoChamada: VisaoChamadaTab;
  onChangeVisaoChamada: (visao: VisaoChamadaTab) => void;
  pendentesCount: number;
  onOpenAulaExtra: () => void;
}

export default function DiarioFilterBar({
  disciplinas,
  disciplinaId,
  onSelectDisciplinaId,
  moduloAtivo,
  onChangeModulo,
  visaoChamada,
  onChangeVisaoChamada,
  pendentesCount,
  onOpenAulaExtra,
}: DiarioFilterBarProps) {
  const disciplinaSelecionada = disciplinas.find((d) => d.id === disciplinaId) ?? null;

  // Passo 1: Nenhuma turma selecionada ainda -> cards simples de seleção
  if (!disciplinaSelecionada) {
    return (
      <section className="space-y-4">
        <div>
          <h2 className="text-base font-bold text-fg">1. Selecione a turma</h2>
          <p className="text-xs text-muted">
            Escolha a turma para abrir a lista de presença ou lançar notas.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {disciplinas.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => onSelectDisciplinaId(d.id)}
              className="group text-left bg-[var(--c-surface)] border border-[var(--c-line)] hover:border-[var(--c-accent)] rounded-2xl p-5 transition-all cursor-pointer flex items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <span className="text-2xl font-extrabold text-fg group-hover:text-[var(--c-accent)] transition-colors block">
                  {d.turmaCodigo}
                </span>
                <span className="text-xs font-medium text-muted block">
                  {d.nome} • {d.turno}
                </span>
              </div>
              <div className="w-11 h-11 rounded-xl bg-[var(--c-app)] border border-[var(--c-line)] group-hover:border-[var(--c-accent)]/40 group-hover:bg-[var(--c-accent)]/10 text-muted group-hover:text-[var(--c-accent)] flex items-center justify-center transition-colors shrink-0">
                <Users className="w-5 h-5" />
              </div>
            </button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="bg-[var(--c-surface)] border border-[var(--c-line)] rounded-2xl p-4 space-y-4">
      {/* Barra superior compacta: Turmas clicáveis */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-muted mr-1">Turma:</span>
        {disciplinas.map((d) => {
          const ativa = d.id === disciplinaSelecionada.id;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => onSelectDisciplinaId(d.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                ativa
                  ? 'bg-[var(--c-accent)] text-white shadow-md'
                  : 'bg-[var(--c-app)] border border-[var(--c-line)] text-fg-2 hover:text-fg hover:border-zinc-500'
              }`}
            >
              {d.turmaCodigo}
              <span className={`ml-1.5 font-medium ${ativa ? 'text-fg/85' : 'text-muted'}`}>
                ({d.nome})
              </span>
            </button>
          );
        })}
      </div>

      {/* Passo 2: Escolher Lista de Presença ou Notas */}
      {!moduloAtivo ? (
        <div className="pt-3 border-t border-[var(--c-line)] space-y-3">
          <p className="text-sm font-bold text-fg">
            O que deseja abrir para a turma {disciplinaSelecionada.turmaCodigo}?
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onChangeModulo('chamada')}
              className="group text-left bg-[var(--c-app)] border border-[var(--c-line)] hover:border-[var(--c-accent)] rounded-2xl p-5 transition-all cursor-pointer flex items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-base font-extrabold text-fg group-hover:text-[var(--c-accent)] transition-colors">
                    Lista de Presença
                  </span>
                  {pendentesCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-[var(--c-warn)]/15 text-[var(--c-warn)]">
                      {pendentesCount} nova{pendentesCount > 1 ? 's' : ''}
                    </span>
                  )}
                </div>
                <span className="text-xs text-muted block">
                  Selecionar data para fazer ou editar a chamada
                </span>
              </div>
              <div className="w-11 h-11 rounded-xl bg-[var(--c-accent)]/10 text-[var(--c-accent)] flex items-center justify-center shrink-0">
                <ClipboardList className="w-5 h-5" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => onChangeModulo('notas')}
              className="group text-left bg-[var(--c-app)] border border-[var(--c-line)] hover:border-[var(--c-accent)] rounded-2xl p-5 transition-all cursor-pointer flex items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <span className="text-base font-extrabold text-fg group-hover:text-[var(--c-accent)] transition-colors block">
                  Notas
                </span>
                <span className="text-xs text-muted block">
                  Lançar notas e ver médias da turma
                </span>
              </div>
              <div className="w-11 h-11 rounded-xl bg-[var(--c-accent)]/10 text-[var(--c-accent)] flex items-center justify-center shrink-0">
                <GraduationCap className="w-5 h-5" />
              </div>
            </button>
          </div>
        </div>
      ) : (
        <div className="pt-3 border-t border-[var(--c-line)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Alternador Lista de Presença / Notas */}
          <div
            role="tablist"
            aria-label="Módulos do Diário de Classe"
            className="inline-flex bg-[var(--c-app)] border border-[var(--c-line)] rounded-xl p-1 gap-1 self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={moduloAtivo === 'chamada'}
              onClick={() => onChangeModulo('chamada')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                moduloAtivo === 'chamada'
                  ? 'bg-[var(--c-accent)] text-white shadow-md'
                  : 'text-muted hover:text-fg'
              }`}
            >
              <ClipboardList className="w-4 h-4 shrink-0" />
              <span>Lista de Presença</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={moduloAtivo === 'notas'}
              onClick={() => onChangeModulo('notas')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                moduloAtivo === 'notas'
                  ? 'bg-[var(--c-accent)] text-white shadow-md'
                  : 'text-muted hover:text-fg'
              }`}
            >
              <GraduationCap className="w-4 h-4 shrink-0" />
              <span>Notas</span>
            </button>
          </div>

          {moduloAtivo === 'chamada' && (
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex bg-[var(--c-app)] border border-[var(--c-line)] rounded-xl p-1 gap-1">
                <button
                  type="button"
                  onClick={() => onChangeVisaoChamada('lista')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    visaoChamada === 'lista'
                      ? 'bg-[var(--c-line)] text-fg'
                      : 'text-muted hover:text-fg'
                  }`}
                >
                  <ListChecks className="w-3.5 h-3.5 text-[var(--c-accent)]" />
                  <span>Por Data</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeVisaoChamada('mapa')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    visaoChamada === 'mapa'
                      ? 'bg-[var(--c-line)] text-fg'
                      : 'text-muted hover:text-fg'
                  }`}
                >
                  <Grid3X3 className="w-3.5 h-3.5 text-[var(--c-accent)]" />
                  <span>Visão Mapa de Frequência</span>
                </button>
              </div>

              {visaoChamada === 'mapa' && (
                <span className="text-xs text-muted hidden xl:inline-flex items-center gap-1.5">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-muted" />
                  Datas pré-carregadas pela Grade Horária
                </span>
              )}

              <button
                type="button"
                onClick={onOpenAulaExtra}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[var(--c-accent)]/15 text-[var(--c-accent)] border border-[var(--c-accent)]/40 hover:bg-[var(--c-accent)] hover:text-fg transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Aula Extra / Reposição</span>
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
