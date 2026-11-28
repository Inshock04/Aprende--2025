import { useEffect, useState, type FormEvent } from 'react';
import { FilePlus2, X } from 'lucide-react';
import {
  PeriodoLetivo,
  PlanoAvaliacaoItem,
  RegraCalculoPlano,
  TagProvaBase,
} from '../../types/diarioClasse';

interface InstrumentoModalProps {
  isOpen: boolean;
  onClose: () => void;
  disciplinaLabel: string;
  periodo: PeriodoLetivo;
  regraCalculo: RegraCalculoPlano;
  itemEdicao?: PlanoAvaliacaoItem | null;
  dataPadrao: string;
  onSave: (payload: {
    id?: string;
    sigla: string;
    nomeDescricao: string;
    dataPrevista: string;
    peso: number;
    valorMaximo: number;
    tagProvaBase: TagProvaBase | null;
  }) => void;
}

export default function InstrumentoModal({
  isOpen,
  onClose,
  disciplinaLabel,
  regraCalculo,
  itemEdicao,
  dataPadrao,
  onSave,
}: InstrumentoModalProps) {
  const [sigla, setSigla] = useState('');
  const [nomeDescricao, setNomeDescricao] = useState('');
  const [dataPrevista, setDataPrevista] = useState(dataPadrao);
  const [peso, setPeso] = useState('1');
  const [valorMaximo, setValorMaximo] = useState('10.0');
  const [tagProvaBase, setTagProvaBase] = useState<TagProvaBase | ''>('');
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (itemEdicao) {
      setSigla(itemEdicao.sigla);
      setNomeDescricao(itemEdicao.nomeDescricao);
      setDataPrevista(itemEdicao.dataPrevista);
      setPeso(String(itemEdicao.peso));
      setValorMaximo(String(itemEdicao.valorMaximo));
      setTagProvaBase(itemEdicao.tagProvaBase ?? '');
    } else {
      setSigla('');
      setNomeDescricao('');
      setDataPrevista(dataPadrao);
      setPeso(regraCalculo === 'media_ponderada' ? '0.25' : '1');
      setValorMaximo(regraCalculo === 'soma_pontos' ? '2.0' : '10.0');
      setTagProvaBase('');
    }
    setErro('');
  }, [isOpen, itemEdicao, dataPadrao, regraCalculo]);

  if (!isOpen) return null;

  const handleSiglaChange = (val: string) => {
    const upper = val.toUpperCase();
    setSigla(upper);
    if (!itemEdicao) {
      if (upper.trim() === 'P1') setTagProvaBase('P1');
      else if (upper.trim() === 'P2') setTagProvaBase('P2');
      else setTagProvaBase('');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const siglaClean = sigla.trim().toUpperCase();
    const pesoNum = Number(peso.replace(',', '.'));
    const maxNum = Number(valorMaximo.replace(',', '.'));

    if (!siglaClean || siglaClean.length > 8) {
      setErro('Informe a sigla da prova (ex.: P1, P2, T1).');
      return;
    }
    if (nomeDescricao.trim().length < 2) {
      setErro('Informe o nome da prova ou avaliação.');
      return;
    }
    if (!dataPrevista) {
      setErro('Informe a data prevista.');
      return;
    }
    if (Number.isNaN(pesoNum) || pesoNum <= 0 || pesoNum > 20) {
      setErro('O peso deve estar entre 0,05 e 20.');
      return;
    }
    if (Number.isNaN(maxNum) || maxNum <= 0 || maxNum > 10) {
      setErro('O valor máximo deve estar entre 0,5 e 10,0.');
      return;
    }

    onSave({
      id: itemEdicao?.id,
      sigla: siglaClean,
      nomeDescricao: nomeDescricao.trim(),
      dataPrevista,
      peso: Math.round(pesoNum * 100) / 100,
      valorMaximo: Math.round(maxNum * 10) / 10,
      tagProvaBase: tagProvaBase === '' ? null : tagProvaBase,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-avaliacao-plano-title"
    >
      <div className="w-full max-w-md bg-[var(--c-surface)] border border-[var(--c-line)] rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--c-line)]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--c-accent)]/15 text-[var(--c-accent)] flex items-center justify-center">
              <FilePlus2 className="w-5 h-5" />
            </div>
            <div>
              <h3 id="modal-avaliacao-plano-title" className="text-base font-bold text-fg">
                {itemEdicao ? 'Editar Prova / Avaliação' : 'Nova Prova / Avaliação'}
              </h3>
              <p className="text-xs text-muted">{disciplinaLabel}</p>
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
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-fg-2 mb-1.5">
                Sigla <span className="text-[var(--c-bad)]">*</span>
              </label>
              <input
                type="text"
                maxLength={8}
                autoFocus
                value={sigla}
                onChange={(e) => handleSiglaChange(e.target.value)}
                placeholder="Ex.: P1"
                className="w-full bg-[var(--c-app)] border border-[var(--c-line)] rounded-xl px-3.5 py-2.5 text-sm font-bold text-fg placeholder:text-muted focus:outline-none focus:border-[var(--c-accent)]"
                required
              />
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-bold text-fg-2 mb-1.5">
                Data Prevista <span className="text-[var(--c-bad)]">*</span>
              </label>
              <input
                type="date"
                value={dataPrevista}
                onChange={(e) => setDataPrevista(e.target.value)}
                className="w-full bg-[var(--c-app)] border border-[var(--c-line)] rounded-xl px-3.5 py-2.5 text-sm text-fg focus:outline-none focus:border-[var(--c-accent)] tabular-nums"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-fg-2 mb-1.5">
              Nome da Prova / Avaliação <span className="text-[var(--c-bad)]">*</span>
            </label>
            <input
              type="text"
              value={nomeDescricao}
              onChange={(e) => setNomeDescricao(e.target.value)}
              placeholder="Ex.: P1 — Prova Bimestral de Funções"
              className="w-full bg-[var(--c-app)] border border-[var(--c-line)] rounded-xl px-3.5 py-2.5 text-sm text-fg placeholder:text-muted focus:outline-none focus:border-[var(--c-accent)]"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {regraCalculo === 'media_ponderada' && (
              <div>
                <label className="block text-xs font-bold text-fg-2 mb-1.5">
                  Peso
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="0.05"
                  max="20"
                  value={peso}
                  onChange={(e) => setPeso(e.target.value)}
                  className="w-full bg-[var(--c-app)] border border-[var(--c-line)] rounded-xl px-3.5 py-2.5 text-sm text-fg focus:outline-none focus:border-[var(--c-accent)] tabular-nums"
                  required
                />
              </div>
            )}

            <div className={regraCalculo === 'media_ponderada' ? '' : 'col-span-2'}>
              <label className="block text-xs font-bold text-fg-2 mb-1.5">
                Nota Máxima (0,5 a 10,0)
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="10"
                value={valorMaximo}
                onChange={(e) => setValorMaximo(e.target.value)}
                className="w-full bg-[var(--c-app)] border border-[var(--c-line)] rounded-xl px-3.5 py-2.5 text-sm text-fg focus:outline-none focus:border-[var(--c-accent)] tabular-nums"
                required
              />
            </div>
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
              {itemEdicao ? 'Salvar Alterações' : 'Adicionar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
