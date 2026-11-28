import { useState, type FormEvent } from 'react';
import { CalendarPlus, Clock, X } from 'lucide-react';
import { PeriodoAula, PeriodoLetivo } from '../../types/diarioClasse';
import { getPeriodoLabel } from '../../utils/diarioClasseCalc';

interface AulaExtraModalProps {
  isOpen: boolean;
  onClose: () => void;
  disciplinaLabel: string;
  periodoAtual: PeriodoLetivo;
  dataPadrao: string;
  onConfirm: (payload: {
    data: string;
    periodo: PeriodoAula;
    numeroAula: number;
    horarioInicio: string;
    horarioFim: string;
    conteudoMinistrado: string;
  }) => void;
}

export default function AulaExtraModal({
  isOpen,
  onClose,
  disciplinaLabel,
  periodoAtual,
  dataPadrao,
  onConfirm,
}: AulaExtraModalProps) {
  const [data, setData] = useState(dataPadrao);
  const [periodoAula, setPeriodoAula] = useState<PeriodoAula>(
    periodoAtual === '1B' ? '1B' : '2B',
  );
  const [numeroAula, setNumeroAula] = useState(5);
  const [horarioInicio, setHorarioInicio] = useState('18:10');
  const [horarioFim, setHorarioFim] = useState('19:00');
  const [conteudoMinistrado, setConteudoMinistrado] = useState('');
  const [erro, setErro] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!data) {
      setErro('Informe a data da aula extra ou reposição.');
      return;
    }
    if (conteudoMinistrado.trim().length < 5) {
      setErro('Preencha o Conteúdo / Justificativa (mínimo 5 caracteres).');
      return;
    }
    setErro('');
    onConfirm({
      data,
      periodo: periodoAula,
      numeroAula,
      horarioInicio,
      horarioFim,
      conteudoMinistrado: conteudoMinistrado.trim(),
    });
    setConteudoMinistrado('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-aula-extra-title"
    >
      <div className="w-full max-w-lg bg-[var(--c-surface)] border border-[var(--c-line)] rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--c-line)]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--c-accent)]/15 text-[var(--c-accent)] flex items-center justify-center">
              <CalendarPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 id="modal-aula-extra-title" className="text-base font-bold text-fg">
                + Aula Extra / Reposição
              </h3>
              <p className="text-xs text-muted">
                {disciplinaLabel} • {getPeriodoLabel(periodoAtual)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-muted hover:text-fg hover:bg-fg/5 transition-colors cursor-pointer"
            aria-label="Fechar modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-fg-2 mb-1.5">
                Data da Aula
              </label>
              <input
                type="date"
                value={data}
                onChange={(e) => setData(e.target.value)}
                className="w-full bg-[var(--c-app)] border border-[var(--c-line)] rounded-xl px-3 py-2.5 text-sm text-fg focus:outline-none focus:border-[var(--c-accent)] tabular-nums"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-fg-2 mb-1.5">
                Bimestre
              </label>
              <select
                value={periodoAula}
                onChange={(e) => setPeriodoAula(e.target.value as PeriodoAula)}
                className="w-full bg-[var(--c-app)] border border-[var(--c-line)] rounded-xl px-3 py-2.5 text-sm text-fg focus:outline-none focus:border-[var(--c-accent)]"
              >
                <option value="1B">1º Bimestre</option>
                <option value="2B">2º Bimestre</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-fg-2 mb-1.5">
                Ordem da Aula
              </label>
              <select
                value={numeroAula}
                onChange={(e) => setNumeroAula(Number(e.target.value))}
                className="w-full bg-[var(--c-app)] border border-[var(--c-line)] rounded-xl px-3 py-2.5 text-sm text-fg focus:outline-none focus:border-[var(--c-accent)]"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    {n}ª Aula (Extra)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-fg-2 mb-1.5">
                Horário Início
              </label>
              <div className="relative">
                <Clock className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="time"
                  value={horarioInicio}
                  onChange={(e) => setHorarioInicio(e.target.value)}
                  className="w-full bg-[var(--c-app)] border border-[var(--c-line)] rounded-xl pl-9 pr-3 py-2.5 text-sm text-fg focus:outline-none focus:border-[var(--c-accent)] tabular-nums"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-fg-2 mb-1.5">
                Horário Término
              </label>
              <div className="relative">
                <Clock className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="time"
                  value={horarioFim}
                  onChange={(e) => setHorarioFim(e.target.value)}
                  className="w-full bg-[var(--c-app)] border border-[var(--c-line)] rounded-xl pl-9 pr-3 py-2.5 text-sm text-fg focus:outline-none focus:border-[var(--c-accent)] tabular-nums"
                  required
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-fg-2 mb-1.5">
              Conteúdo / Justificativa <span className="text-[var(--c-bad)]">*</span>
            </label>
            <textarea
              rows={3}
              value={conteudoMinistrado}
              onChange={(e) => setConteudoMinistrado(e.target.value)}
              placeholder="Ex.: Reposição de aula referente ao feriado — Revisão de Modelagem UML e Padrões de Projeto."
              className="w-full bg-[var(--c-app)] border border-[var(--c-line)] rounded-xl px-3.5 py-2.5 text-sm text-fg placeholder:text-muted focus:outline-none focus:border-[var(--c-accent)] resize-none"
              required
            />
          </div>

          {erro && (
            <p className="text-xs font-semibold text-[var(--c-bad)] bg-[var(--c-bad)]/10 border border-[var(--c-bad)]/30 rounded-xl px-3 py-2">
              {erro}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--c-line)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-fg-2 hover:text-fg bg-[var(--c-app)] border border-[var(--c-line)] transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-[var(--c-accent)] hover:bg-[var(--c-accent-hover)] shadow-lg transition-all cursor-pointer"
            >
              Abrir Aula Extra
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
