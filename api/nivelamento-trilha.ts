/**
 * Vercel Serverless Function: POST /api/nivelamento-trilha
 * Fallback serverless estritamente tipado (sem `any`) para o MVP de Nivelamento
 * e Geração de Conteúdo por Gaps usando Gemini 2.5 Flash com Structured Outputs.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';

type TopicoGapNivelamento =
  | 'Frações e Proporção'
  | 'Equação de 1º Grau'
  | 'Porcentagem e Regra de Três';

type AlternativaId = 'a' | 'b' | 'c' | 'd';

type CriticidadeGapLabel =
  | 'Dominado'
  | 'Atenção (Criticidade Média)'
  | 'Gap Crítico (Criticidade Alta)';

interface AlternativaQuestao {
  readonly id: AlternativaId;
  readonly texto: string;
}

interface QuestaoNivelamento {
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

interface DetalheQuestaoAvaliada {
  readonly questao_id: string;
  readonly topico_gap: TopicoGapNivelamento;
  readonly enunciado: string;
  readonly resposta_usuario: string | null;
  readonly alternativa_correta: AlternativaId;
  readonly acertou: boolean;
  readonly explicacao_base: string;
}

interface AnaliseTopicoGap {
  readonly topico_gap: TopicoGapNivelamento;
  readonly total_questoes: number;
  readonly total_acertos: number;
  readonly total_erros: number;
  readonly criticidade: CriticidadeGapLabel;
  readonly questoes_erradas: readonly DetalheQuestaoAvaliada[];
}

interface SubturmaAutomaticaSimulada {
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

interface DiagnosticoNivelamento {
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

interface VercelRequest extends IncomingMessage {
  method?: string;
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  status(code: number): VercelResponse;
  json(payload: unknown): VercelResponse;
}

const TOPICOS_ORDEM: readonly TopicoGapNivelamento[] = [
  'Frações e Proporção',
  'Equação de 1º Grau',
  'Porcentagem e Regra de Três',
];

const PROVA_SEED: readonly QuestaoNivelamento[] = [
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function classificarCriticidade(totalErros: number): CriticidadeGapLabel {
  if (totalErros <= 0) return 'Dominado';
  if (totalErros === 1) return 'Atenção (Criticidade Média)';
  return 'Gap Crítico (Criticidade Alta)';
}

function avaliarLocal(respostasMap: Map<string, string | null>): DiagnosticoNivelamento {
  const detalhamento: DetalheQuestaoAvaliada[] = PROVA_SEED.map((questao) => {
    const respostaUsuario = respostasMap.get(questao.id) ?? null;
    return {
      questao_id: questao.id,
      topico_gap: questao.topico_gap,
      enunciado: questao.enunciado,
      resposta_usuario: respostaUsuario,
      alternativa_correta: questao.alternativa_correta,
      acertou: respostaUsuario === questao.alternativa_correta,
      explicacao_base: questao.explicacao_base,
    };
  });

  const analisePorTopico: AnaliseTopicoGap[] = TOPICOS_ORDEM.map((topico) => {
    const doTopico = detalhamento.filter((item) => item.topico_gap === topico);
    const erradas = doTopico.filter((item) => !item.acertou);
    return {
      topico_gap: topico,
      total_questoes: doTopico.length,
      total_acertos: doTopico.length - erradas.length,
      total_erros: erradas.length,
      criticidade: classificarCriticidade(erradas.length),
      questoes_erradas: erradas,
    };
  });

  const gaps = analisePorTopico
    .filter((item) => item.total_erros > 0)
    .sort((a, b) => b.total_erros - a.total_erros);

  const siglas: Record<TopicoGapNivelamento, string> = {
    'Frações e Proporção': 'FRAC',
    'Equação de 1º Grau': 'EQ1G',
    'Porcentagem e Regra de Três': 'PORC',
  };

  const subturmas: SubturmaAutomaticaSimulada[] = gaps.map((gap) => ({
    id: `subturma-auto-${siglas[gap.topico_gap].toLowerCase()}`,
    nome: `Subturma Automática: Reforço em ${gap.topico_gap}`,
    topico_gap: gap.topico_gap,
    total_erros: gap.total_erros,
    criticidade:
      gap.criticidade === 'Dominado'
        ? 'Atenção (Criticidade Média)'
        : gap.criticidade,
    nivel_urgencia: gap.total_erros >= 2 ? 'Alta' : 'Média',
    codigo_acesso_simulado: `REF-${siglas[gap.topico_gap]}-AUTO`,
    motivo_criacao: `Aluno errou ${gap.total_erros} de ${gap.total_questoes} questões em "${gap.topico_gap}".`,
    criada_automaticamente: true,
    simulada: true,
  }));

  const totalAcertos = detalhamento.filter((item) => item.acertou).length;
  const totalErros = detalhamento.length - totalAcertos;

  return {
    prova_id: 'diagnostica-matematica-basica-logica-v1',
    titulo_prova: 'Prova Diagnóstica de Nivelamento — Matemática Básica e Lógica',
    avaliado_em: new Date().toISOString(),
    total_questoes: detalhamento.length,
    total_acertos: totalAcertos,
    total_erros: totalErros,
    percentual_acerto: Math.round((totalAcertos / detalhamento.length) * 1000) / 10,
    gabaritou: totalErros === 0,
    analise_por_topico: analisePorTopico,
    gaps_detectados: gaps,
    subturmas_simuladas: subturmas,
    detalhamento_questoes: detalhamento,
  };
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
): Promise<VercelResponse | void> {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const parsedBody: unknown =
    typeof req.body === 'string' ? JSON.parse(req.body) : (req.body ?? {});

  if (!isRecord(parsedBody) || parsedBody.respostas === undefined) {
    return res.status(400).json({ message: 'Informe o campo "respostas".' });
  }

  const respostasMap = new Map<string, string | null>();
  if (Array.isArray(parsedBody.respostas)) {
    for (const item of parsedBody.respostas) {
      if (isRecord(item) && typeof item.questao_id === 'string') {
        const valor =
          typeof item.alternativa_selecionada === 'string'
            ? item.alternativa_selecionada.trim().toLowerCase()
            : null;
        respostasMap.set(item.questao_id, valor || null);
      }
    }
  } else if (isRecord(parsedBody.respostas)) {
    for (const [k, v] of Object.entries(parsedBody.respostas)) {
      respostasMap.set(k, typeof v === 'string' ? v.trim().toLowerCase() : null);
    }
  }

  const nomeAluno =
    typeof parsedBody.nomeAluno === 'string' ? parsedBody.nomeAluno.trim() : undefined;
  const diagnostico = avaliarLocal(respostasMap);
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  if (diagnostico.gabaritou) {
    return res.status(200).json({
      data: {
        diagnostico,
        trilha: {
          diagnostico_geral: `${nomeAluno ? `Parabéns, ${nomeAluno}!` : 'Parabéns!'} Você acertou 100% da prova diagnóstica (${diagnostico.total_acertos}/${diagnostico.total_questoes}) e demonstrou domínio sólido nos 3 tópicos avaliados. Você está pronto(a) para desafios avançados!`,
          planos_de_estudo: [],
          modo_avancado: true,
          desafios_avancados: [
            {
              titulo: 'Sistemas de Equações Lineares na Prática',
              tema: 'Álgebra Aplicada',
              descricao:
                'Resolva problemas com duas incógnitas simultâneas usando substituição e escalonamento.',
              objetivo: 'Avançar para modelagem com múltiplas variáveis.',
            },
            {
              titulo: 'Porcentagens Sucessivas e Juros Compostos',
              tema: 'Matemática Financeira',
              descricao:
                'Compare descontos acumulados e crescimento exponencial em cenários financeiros.',
              objetivo: 'Aprofundar o raciocínio proporcional.',
            },
          ],
          modelo_utilizado: `${model} (sem chamada externa — 100% dominado)`,
          gerado_em: new Date().toISOString(),
        },
      },
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      message: 'GEMINI_API_KEY não configurada nas variáveis de ambiente do servidor.',
    });
  }

  const prompt = [
    'Gere uma trilha de estudos personalizada em JSON apenas para os tópicos com erro abaixo.',
    `Aluno: ${nomeAluno || 'Estudante Aprende+'}`,
    `Desempenho: ${diagnostico.total_acertos}/${diagnostico.total_questoes} (${diagnostico.percentual_acerto}%).`,
    '',
    ...diagnostico.gaps_detectados.map((gap) =>
      [
        `Tópico: ${gap.topico_gap} | Criticidade: ${gap.criticidade} | Erros: ${gap.total_erros}/${gap.total_questoes}`,
        ...gap.questoes_erradas.map(
          (err) =>
            `- Erro: "${err.enunciado}" (marcou ${err.resposta_usuario ?? 'em branco'}, correta ${err.alternativa_correta}; conceito: ${err.explicacao_base})`,
        ),
      ].join('\n'),
    ),
    '',
    `Crie exatamente ${diagnostico.gaps_detectados.length} plano(s) de estudo em "planos_de_estudo", cada um com explicação passo a passo sem jargões pesados, 1 exemplo resolvido comentado e exatamente 2 questões inéditas de múltipla escolha com 4 alternativas ("a","b","c","d").`,
  ].join('\n');

  const responseSchema = {
    type: 'OBJECT',
    properties: {
      diagnostico_geral: { type: 'STRING' },
      planos_de_estudo: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            topico: { type: 'STRING' },
            nivel_urgencia: { type: 'STRING' },
            explicacao_didatica: { type: 'STRING' },
            exemplo_resolvido: { type: 'STRING' },
            questoes_reforco: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  enunciado: { type: 'STRING' },
                  alternativas: {
                    type: 'ARRAY',
                    items: {
                      type: 'OBJECT',
                      properties: {
                        id: { type: 'STRING', enum: ['a', 'b', 'c', 'd'] },
                        texto: { type: 'STRING' },
                      },
                      required: ['id', 'texto'],
                    },
                  },
                  resposta_correta: { type: 'STRING', enum: ['a', 'b', 'c', 'd'] },
                  comentario_resolucao: { type: 'STRING' },
                },
                required: [
                  'enunciado',
                  'alternativas',
                  'resposta_correta',
                  'comentario_resolucao',
                ],
              },
            },
          },
          required: [
            'topico',
            'nivel_urgencia',
            'explicacao_didatica',
            'exemplo_resolvido',
            'questoes_reforco',
          ],
        },
      },
    },
    required: ['diagnostico_geral', 'planos_de_estudo'],
  };

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model,
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const geminiRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text: 'Você é um tutor pedagógico especialista da plataforma Aprende+. Retorne JSON estrito seguindo o schema, em português claro e acolhedor.',
            },
          ],
        },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 6144,
          responseMimeType: 'application/json',
          responseSchema,
        },
      }),
    });

    const payload: unknown = await geminiRes.json().catch(() => null);
    if (!geminiRes.ok) {
      const errorMsg =
        isRecord(payload) &&
        isRecord(payload.error) &&
        typeof payload.error.message === 'string'
          ? payload.error.message
          : `Erro ${geminiRes.status} na API do Gemini.`;
      return res.status(geminiRes.status).json({ message: errorMsg });
    }

    let rawText = '';
    if (
      isRecord(payload) &&
      Array.isArray(payload.candidates) &&
      isRecord(payload.candidates[0]) &&
      isRecord(payload.candidates[0].content) &&
      Array.isArray(payload.candidates[0].content.parts) &&
      isRecord(payload.candidates[0].content.parts[0]) &&
      typeof payload.candidates[0].content.parts[0].text === 'string'
    ) {
      rawText = payload.candidates[0].content.parts[0].text;
    }

    if (!rawText) {
      return res.status(502).json({ message: 'Resposta vazia retornada pelo Gemini.' });
    }

    const parsedTrilha: unknown = JSON.parse(rawText);
    if (!isRecord(parsedTrilha)) {
      return res.status(502).json({ message: 'JSON inválido retornado pelo Gemini.' });
    }

    return res.status(200).json({
      data: {
        diagnostico,
        trilha: {
          diagnostico_geral: parsedTrilha.diagnostico_geral,
          planos_de_estudo: parsedTrilha.planos_de_estudo,
          modo_avancado: false,
          desafios_avancados: [],
          modelo_utilizado: model,
          gerado_em: new Date().toISOString(),
        },
      },
    });
  } catch (err: unknown) {
    return res.status(500).json({
      message:
        err instanceof Error
          ? err.message
          : 'Erro interno ao gerar trilha personalizada com Gemini.',
    });
  }
}
