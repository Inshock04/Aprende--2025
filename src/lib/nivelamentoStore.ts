import { QuestaoNivelamento } from './nivelamentoApi';

export const NIVELAMENTO_UPDATED_EVENT = 'aprende-nivelamento-updated';

const PROVAS_STORAGE_PREFIX = 'aprende_nivelamento_provas_v1_';
const SUBMISSOES_STORAGE_PREFIX = 'aprende_nivelamento_submissoes_v1_';

export interface NivelamentoSegurancaConfig {
  proibirFecharJanela: boolean;
  proibirMinimizarJanela: boolean;
  acaoAoViolar: 'encerrar_automaticamente' | 'alertar_e_registrar';
  telaCheiaObrigatoria: boolean;
}

export interface ProvaNivelamentoConfig {
  id: string;
  titulo: string;
  descricao: string;
  disciplinaId?: string;
  disciplinaNome: string;
  turmaId: string;
  turmaNome: string;
  professorId?: string;
  professorNome: string;
  duracaoMinutos: number;
  seguranca: NivelamentoSegurancaConfig;
  status: 'rascunho' | 'aplicada' | 'encerrada';
  questoes: QuestaoNivelamento[];
  criadoEm: string;
  aplicadaEm?: string;
  encerradaEm?: string;
}

export interface NivelamentoViolacao {
  tipo: 'fechar_janela' | 'minimizar_janela';
  motivo: string;
  horario: string;
}

export interface AplicacaoNivelamentoRegistro {
  id: string;
  provaId: string;
  alunoId?: string;
  alunoNome: string;
  turmaNome: string;
  percentualAcerto: number;
  totalAcertos: number;
  totalQuestoes: number;
  gapsPrincipais: string[];
  violacoesSeguranca: NivelamentoViolacao[];
  encerradaPorViolacao: boolean;
  encerradaPorTempo: boolean;
  finalizadaEm: string;
}

function getStorageKey(prefix: string, institutionId?: string): string {
  return `${prefix}${institutionId || 'default'}`;
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent(NIVELAMENTO_UPDATED_EVENT));
  } catch (err) {
    console.warn('[nivelamentoStore] Erro ao persistir no localStorage:', err);
  }
}

export function getProvasNivelamento(institutionId?: string): ProvaNivelamentoConfig[] {
  const list = readJson<ProvaNivelamentoConfig[]>(
    getStorageKey(PROVAS_STORAGE_PREFIX, institutionId),
    [],
  );
  return Array.isArray(list) ? list : [];
}

export function saveProvaNivelamento(
  prova: ProvaNivelamentoConfig,
  institutionId?: string,
): ProvaNivelamentoConfig[] {
  const current = getProvasNivelamento(institutionId);
  const exists = current.some((p) => p.id === prova.id);
  const updated = exists
    ? current.map((p) => (p.id === prova.id ? prova : p))
    : [prova, ...current];
  writeJson(getStorageKey(PROVAS_STORAGE_PREFIX, institutionId), updated);
  return updated;
}

export function updateStatusProvaNivelamento(
  provaId: string,
  status: ProvaNivelamentoConfig['status'],
  institutionId?: string,
): ProvaNivelamentoConfig[] {
  const current = getProvasNivelamento(institutionId);
  const nowIso = new Date().toISOString();
  const updated = current.map((p) => {
    if (p.id !== provaId) return p;
    return {
      ...p,
      status,
      aplicadaEm: status === 'aplicada' ? nowIso : p.aplicadaEm,
      encerradaEm: status === 'encerrada' ? nowIso : p.encerradaEm,
    };
  });
  writeJson(getStorageKey(PROVAS_STORAGE_PREFIX, institutionId), updated);
  return updated;
}

export function deleteProvaNivelamento(
  provaId: string,
  institutionId?: string,
): ProvaNivelamentoConfig[] {
  const current = getProvasNivelamento(institutionId);
  const updated = current.filter((p) => p.id !== provaId);
  writeJson(getStorageKey(PROVAS_STORAGE_PREFIX, institutionId), updated);
  return updated;
}

export function getSubmissoesNivelamento(
  institutionId?: string,
): AplicacaoNivelamentoRegistro[] {
  const list = readJson<AplicacaoNivelamentoRegistro[]>(
    getStorageKey(SUBMISSOES_STORAGE_PREFIX, institutionId),
    [],
  );
  return Array.isArray(list) ? list : [];
}

export function saveSubmissaoNivelamento(
  registro: AplicacaoNivelamentoRegistro,
  institutionId?: string,
): AplicacaoNivelamentoRegistro[] {
  const current = getSubmissoesNivelamento(institutionId);
  const updated = [registro, ...current];
  writeJson(getStorageKey(SUBMISSOES_STORAGE_PREFIX, institutionId), updated);
  return updated;
}
