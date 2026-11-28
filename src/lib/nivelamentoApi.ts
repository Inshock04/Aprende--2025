import { gerarTrilhaSimuladaPorGaps } from './nivelamentoFallback';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export type TopicoGapNivelamento =
  | 'Frações e Proporção'
  | 'Equação de 1º Grau'
  | 'Porcentagem e Regra de Três'
  | (string & {});

export type AlternativaId = 'a' | 'b' | 'c' | 'd';

export type CriticidadeGapLabel =
  | 'Dominado'
  | 'Atenção (Criticidade Média)'
  | 'Gap Crítico (Criticidade Alta)';

export interface AlternativaQuestao {
  readonly id: AlternativaId;
  readonly texto: string;
}

export interface QuestaoNivelamento {
  readonly id: string;
  readonly enunciado: string;
  readonly alternativas: readonly [
    AlternativaQuestao,
    AlternativaQuestao,
    AlternativaQuestao,
    AlternativaQuestao,
  ];
  readonly alternativa_correta: AlternativaId;
  readonly topico_gap: TopicoGapNivelamento;
  readonly explicacao_base: string;
}

export interface DetalheQuestaoAvaliada {
  readonly questao_id: string;
  readonly topico_gap: TopicoGapNivelamento;
  readonly enunciado: string;
  readonly resposta_usuario: string | null;
  readonly alternativa_correta: AlternativaId;
  readonly acertou: boolean;
  readonly explicacao_base: string;
}

export interface AnaliseTopicoGap {
  readonly topico_gap: TopicoGapNivelamento;
  readonly total_questoes: number;
  readonly total_acertos: number;
  readonly total_erros: number;
  readonly criticidade: CriticidadeGapLabel;
  readonly questoes_erradas: readonly DetalheQuestaoAvaliada[];
}

export interface SubturmaAutomaticaSimulada {
  readonly id: string;
  readonly nome: string;
  readonly topico_gap: TopicoGapNivelamento;
  readonly total_erros: number;
  readonly criticidade: Exclude<CriticidadeGapLabel, 'Dominado'>;
  readonly nivel_urgencia: 'Média' | 'Alta';
  readonly codigo_acesso_simulado: string;
  readonly motivo_criacao: string;
  readonly criada_automaticamente: true;
  readonly simulada: true;
}

export interface DiagnosticoNivelamento {
  readonly prova_id: string;
  readonly titulo_prova: string;
  readonly avaliado_em: string;
  readonly total_questoes: number;
  readonly total_acertos: number;
  readonly total_erros: number;
  readonly percentual_acerto: number;
  readonly gabaritou: boolean;
  readonly analise_por_topico: readonly AnaliseTopicoGap[];
  readonly gaps_detectados: readonly AnaliseTopicoGap[];
  readonly subturmas_simuladas: readonly SubturmaAutomaticaSimulada[];
  readonly detalhamento_questoes: readonly DetalheQuestaoAvaliada[];
}

export interface QuestaoReforco {
  readonly enunciado: string;
  readonly alternativas: readonly AlternativaQuestao[];
  readonly resposta_correta: AlternativaId;
  readonly comentario_resolucao: string;
}

export interface PlanoDeEstudoGap {
  readonly topico: string;
  readonly nivel_urgencia: string;
  readonly explicacao_didatica: string;
  readonly exemplo_resolvido: string;
  readonly questoes_reforco: readonly QuestaoReforco[];
}

export interface DesafioAvancado {
  readonly titulo: string;
  readonly tema: string;
  readonly descricao: string;
  readonly objetivo: string;
}

export interface TrilhaPersonalizadaPorGaps {
  readonly diagnostico_geral: string;
  readonly planos_de_estudo: readonly PlanoDeEstudoGap[];
  readonly modo_avancado: boolean;
  readonly desafios_avancados: readonly DesafioAvancado[];
  readonly modelo_utilizado: string;
  readonly gerado_em: string;
}

export interface ResultadoCompletoNivelamento {
  readonly diagnostico: DiagnosticoNivelamento;
  readonly trilha: TrilhaPersonalizadaPorGaps;
}

export interface NivelamentoApiResult<T> {
  readonly data: T | null;
  readonly error: string | null;
  readonly usedFallback?: boolean;
  readonly fallbackReason?: string | null;
}

const TOPICOS_ORDEM: readonly TopicoGapNivelamento[] = [
  'Frações e Proporção',
  'Equação de 1º Grau',
  'Porcentagem e Regra de Três',
];

export const PROVA_NIVELAMENTO_LOCAL: readonly QuestaoNivelamento[] = [
  {
    id: 'niv-q1',
    enunciado:
      'Uma receita de bolo leva 3/4 de xícara de açúcar para render 12 porções. Mantendo exatamente a mesma proporção, qual quantidade de açúcar será necessária para preparar 24 porções?',
    alternativas: [
      { id: 'a', texto: '3/8 de xícara' },
      { id: 'b', texto: '6/8 de xícara' },
      { id: 'c', texto: '3/2 de xícara (1 xícara e meia)' },
      { id: 'd', texto: '9/4 de xícara' },
    ],
    alternativa_correta: 'c',
    topico_gap: 'Frações e Proporção',
    explicacao_base:
      'Proporcionalidade direta aplicada à multiplicação e simplificação de frações.',
  },
  {
    id: 'niv-q2',
    enunciado:
      'Em uma escola, 2/5 dos alunos participam do clube de robótica e 1/4 participa do clube de xadrez, sendo que nenhum aluno participa dos dois ao mesmo tempo. Qual fração do total de alunos participa de um desses dois clubes?',
    alternativas: [
      { id: 'a', texto: '3/9' },
      { id: 'b', texto: '3/20' },
      { id: 'c', texto: '13/20' },
      { id: 'd', texto: '11/20' },
    ],
    alternativa_correta: 'c',
    topico_gap: 'Frações e Proporção',
    explicacao_base:
      'Adição de frações com denominadores diferentes utilizando frações equivalentes (MMC).',
  },
  {
    id: 'niv-q3',
    enunciado:
      'Resolva a equação de 1º grau: 3x - 7 = 14. Qual é o valor de x que torna a igualdade verdadeira?',
    alternativas: [
      { id: 'a', texto: 'x = 3' },
      { id: 'b', texto: 'x = 7' },
      { id: 'c', texto: 'x = 21' },
      { id: 'd', texto: 'x = 5' },
    ],
    alternativa_correta: 'b',
    topico_gap: 'Equação de 1º Grau',
    explicacao_base:
      'Isolamento da incógnita por meio de operações inversas (adição e divisão).',
  },
  {
    id: 'niv-q4',
    enunciado:
      'O dobro de um número somado a 15 é igual ao triplo desse mesmo número menos 5. Qual é esse número?',
    alternativas: [
      { id: 'a', texto: '10' },
      { id: 'b', texto: '15' },
      { id: 'c', texto: '20' },
      { id: 'd', texto: '25' },
    ],
    alternativa_correta: 'c',
    topico_gap: 'Equação de 1º Grau',
    explicacao_base:
      'Modelagem algébrica de enunciado lógico em equação de 1º grau e agrupamento de termos semelhantes.',
  },
  {
    id: 'niv-q5',
    enunciado:
      'Um livro didático que custava R$ 80,00 recebeu um desconto de 15% durante a semana literária. Qual passou a ser o preço final do livro?',
    alternativas: [
      { id: 'a', texto: 'R$ 65,00' },
      { id: 'b', texto: 'R$ 68,00' },
      { id: 'c', texto: 'R$ 72,00' },
      { id: 'd', texto: 'R$ 92,00' },
    ],
    alternativa_correta: 'b',
    topico_gap: 'Porcentagem e Regra de Três',
    explicacao_base:
      'Cálculo de percentual sobre um valor base e aplicação de desconto.',
  },
  {
    id: 'niv-q6',
    enunciado:
      'Quatro impressoras iguais imprimem 600 apostilas em 3 horas de funcionamento contínuo. Mantendo o mesmo ritmo, quantas apostilas essas mesmas quatro impressoras imprimirão em 5 horas?',
    alternativas: [
      { id: 'a', texto: '800 apostilas' },
      { id: 'b', texto: '900 apostilas' },
      { id: 'c', texto: '1.000 apostilas' },
      { id: 'd', texto: '1.200 apostilas' },
    ],
    alternativa_correta: 'c',
    topico_gap: 'Porcentagem e Regra de Três',
    explicacao_base:
      'Regra de três simples envolvendo grandezas diretamente proporcionais.',
  },
];

function classificarCriticidade(totalErros: number): CriticidadeGapLabel {
  if (totalErros <= 0) return 'Dominado';
  if (totalErros === 1) return 'Atenção (Criticidade Média)';
  return 'Gap Crítico (Criticidade Alta)';
}

function gerarSiglaTopico(topico: string): string {
  const conhecidas: Record<string, string> = {
    'Frações e Proporção': 'FRAC',
    'Equação de 1º Grau': 'EQ1G',
    'Porcentagem e Regra de Três': 'PORC',
  };
  if (conhecidas[topico]) return conhecidas[topico];
  const limpa = topico
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim()
    .toUpperCase();
  return limpa.slice(0, 4) || 'TOP';
}

export interface AvaliacaoProvaMeta {
  readonly provaId?: string;
  readonly tituloProva?: string;
}

export function avaliarProvaNivelamentoLocal(
  respostas: Readonly<Record<string, AlternativaId | undefined>>,
  questoesCustom?: readonly QuestaoNivelamento[],
  meta?: AvaliacaoProvaMeta,
): DiagnosticoNivelamento {
  const questoes =
    questoesCustom && questoesCustom.length > 0
      ? questoesCustom
      : PROVA_NIVELAMENTO_LOCAL;

  const detalhamento: DetalheQuestaoAvaliada[] = questoes.map((q) => {
    const respostaUsuario = respostas[q.id] ?? null;
    return {
      questao_id: q.id,
      topico_gap: q.topico_gap,
      enunciado: q.enunciado,
      resposta_usuario: respostaUsuario,
      alternativa_correta: q.alternativa_correta,
      acertou: respostaUsuario === q.alternativa_correta,
      explicacao_base: q.explicacao_base,
    };
  });

  const topicosPresentes = Array.from(
    new Set(questoes.map((q) => q.topico_gap)),
  );
  const topicosOrdenados =
    topicosPresentes.length > 0 ? topicosPresentes : [...TOPICOS_ORDEM];

  const analisePorTopico: AnaliseTopicoGap[] = topicosOrdenados.map(
    (topico) => {
      const doTopico = detalhamento.filter((d) => d.topico_gap === topico);
      const erradas = doTopico.filter((d) => !d.acertou);
      return {
        topico_gap: topico,
        total_questoes: doTopico.length,
        total_acertos: doTopico.length - erradas.length,
        total_erros: erradas.length,
        criticidade: classificarCriticidade(erradas.length),
        questoes_erradas: erradas,
      };
    },
  );

  const gapsDetectados = analisePorTopico
    .filter((a) => a.total_erros > 0)
    .sort((a, b) => b.total_erros - a.total_erros);

  const subturmasSimuladas: SubturmaAutomaticaSimulada[] = gapsDetectados.map(
    (gap) => {
      const sigla = gerarSiglaTopico(gap.topico_gap);
      return {
        id: `subturma-auto-${sigla.toLowerCase()}`,
        nome: `Subturma Automática: Reforço em ${gap.topico_gap}`,
        topico_gap: gap.topico_gap,
        total_erros: gap.total_erros,
        criticidade:
          gap.criticidade === 'Dominado'
            ? 'Atenção (Criticidade Média)'
            : gap.criticidade,
        nivel_urgencia: gap.total_erros >= 2 ? 'Alta' : 'Média',
        codigo_acesso_simulado: `REF-${sigla}-AUTO`,
        motivo_criacao:
          gap.total_erros >= 2
            ? `Aluno errou ${gap.total_erros} de ${gap.total_questoes} questões em "${gap.topico_gap}" — alocado automaticamente para reforço prioritário.`
            : `Aluno errou ${gap.total_erros} de ${gap.total_questoes} questões em "${gap.topico_gap}" — alocado automaticamente para revisão guiada.`,
        criada_automaticamente: true,
        simulada: true,
      };
    },
  );

  const totalAcertos = detalhamento.filter((d) => d.acertou).length;
  const totalErros = detalhamento.length - totalAcertos;
  const totalQuestoes = Math.max(1, detalhamento.length);

  return {
    prova_id: meta?.provaId || 'diagnostica-matematica-basica-logica-v1',
    titulo_prova:
      meta?.tituloProva ||
      'Prova Diagnóstica de Nivelamento — Matemática Básica e Lógica',
    avaliado_em: new Date().toISOString(),
    total_questoes: detalhamento.length,
    total_acertos: totalAcertos,
    total_erros: totalErros,
    percentual_acerto: Math.round((totalAcertos / totalQuestoes) * 1000) / 10,
    gabaritou: totalErros === 0,
    analise_por_topico: analisePorTopico,
    gaps_detectados: gapsDetectados,
    subturmas_simuladas: subturmasSimuladas,
    detalhamento_questoes: detalhamento,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function extrairMensagemErro(json: unknown, fallback: string): string {
  if (!isRecord(json)) return fallback;
  if (Array.isArray(json.message)) {
    return json.message.map(String).join(', ');
  }
  if (typeof json.message === 'string' && json.message.trim()) {
    return json.message;
  }
  return fallback;
}

/**
 * Executa o fluxo completo no servidor (NestJS `/api/nivelamento/trilha`
 * com fallback para Vercel Serverless `/api/nivelamento-trilha`).
 * Caso a API ou a GEMINI_API_KEY não estejam configuradas no ambiente local,
 * utiliza automaticamente o fallback simulado estruturado para permitir testar
 * todo o fluxo visual de imediato.
 */
export async function gerarTrilhaNivelamentoApi(
  respostas: Readonly<Record<string, AlternativaId | undefined>>,
  nomeAluno?: string,
  questoesCustom?: readonly QuestaoNivelamento[],
  meta?: AvaliacaoProvaMeta,
): Promise<NivelamentoApiResult<ResultadoCompletoNivelamento>> {
  const payload = JSON.stringify({
    respostas,
    nomeAluno,
    questoes: questoesCustom,
    provaId: meta?.provaId,
    tituloProva: meta?.tituloProva,
  });
  const diagnosticoLocal = avaliarProvaNivelamentoLocal(
    respostas,
    questoesCustom,
    meta,
  );

  let nestError: string | null = null;
  const nestApiAvailable =
    Boolean(import.meta.env.VITE_API_URL) ||
    (typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname));
  try {
    // No site publicado sem VITE_API_URL, vai direto para a função da Vercel.
    if (!nestApiAvailable) throw new Error('API NestJS não configurada.');
    const response = await fetch(`${API_BASE_URL}/nivelamento/trilha`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
    });
    const json: unknown = await response.json().catch(() => null);

    if (response.ok && isRecord(json)) {
      const data = (
        'data' in json ? json.data : json
      ) as ResultadoCompletoNivelamento;
      return {
        data,
        error: null,
        usedFallback: false,
        fallbackReason: null,
      };
    }

    nestError = extrairMensagemErro(
      json,
      `Erro ${response.status} ao consultar API NestJS.`,
    );
  } catch (err: unknown) {
    nestError =
      err instanceof Error
        ? err.message
        : 'API NestJS indisponível em localhost:3001.';
  }

  let fallbackError: string | null = nestError;
  try {
    const fallbackResponse = await fetch('/api/nivelamento-trilha', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
    });
    const json: unknown = await fallbackResponse.json().catch(() => null);

    if (fallbackResponse.ok && isRecord(json)) {
      const data = (
        'data' in json ? json.data : json
      ) as ResultadoCompletoNivelamento;
      return {
        data,
        error: null,
        usedFallback: false,
        fallbackReason: null,
      };
    }

    fallbackError = extrairMensagemErro(
      json,
      nestError || `Erro ${fallbackResponse.status} ao gerar trilha com Gemini.`,
    );
  } catch (err: unknown) {
    fallbackError =
      nestError ||
      (err instanceof Error
        ? err.message
        : 'Servidor da Gemini API indisponível no ambiente local.');
  }

  // Simula latência breve para transição suave do loading state no modo offline/local
  await new Promise((resolve) => setTimeout(resolve, 650));

  const trilhaSimulada = gerarTrilhaSimuladaPorGaps(diagnosticoLocal, nomeAluno);
  return {
    data: {
      diagnostico: diagnosticoLocal,
      trilha: trilhaSimulada,
    },
    error: null,
    usedFallback: true,
    fallbackReason: fallbackError,
  };
}
