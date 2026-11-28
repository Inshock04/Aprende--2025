import {
  DesafioAvancado,
  DiagnosticoNivelamento,
  PlanoDeEstudoGap,
  TopicoGapNivelamento,
  TrilhaPersonalizadaPorGaps,
} from './nivelamentoApi';

const DESAFIOS_AVANCADOS_FALLBACK: readonly DesafioAvancado[] = [
  {
    titulo: 'Sistemas de Equações Lineares na Prática',
    tema: 'Álgebra Aplicada',
    descricao:
      'Resolva problemas com duas incógnitas simultâneas usando substituição e escalonamento em cenários reais de orçamento e produção.',
    objetivo:
      'Avançar de equações de 1º grau para modelagem com múltiplas variáveis.',
  },
  {
    titulo: 'Porcentagens Sucessivas e Juros Compostos',
    tema: 'Matemática Financeira',
    descricao:
      'Compare descontos acumulados, aumentos percentuais consecutivos e crescimento exponencial em investimentos de curto e longo prazo.',
    objetivo:
      'Aprofundar o raciocínio proporcional e evitar armadilhas clássicas de porcentagem.',
  },
  {
    titulo: 'Proporcionalidade Composta e Desafios Olímpicos',
    tema: 'Lógica e OBMEP',
    descricao:
      'Enfrente problemas com grandezas direta e inversamente proporcionais combinadas, inspirados em questões de nível 2 e 3 da OBMEP.',
    objetivo:
      'Desenvolver pensamento estratégico e resolução de problemas não rotineiros.',
  },
];

const PLANOS_MODELO_POR_TOPICO: Partial<
  Record<TopicoGapNivelamento, Omit<PlanoDeEstudoGap, 'nivel_urgencia'>>
> = {
  'Frações e Proporção': {
    topico: 'Frações e Proporção',
    explicacao_didatica: [
      '1. Ao dobrar ou triplicar uma receita (proporção direta), multiplique apenas o numerador da fração pelo fator de aumento e depois simplifique.',
      '2. Para somar frações com denominadores diferentes, nunca some os denominadores diretamente. Encontre um denominador comum (MMC), converta as frações para equivalentes e só então some os numeradores.',
      '3. Sempre verifique se a fração final pode ser simplificada dividindo numerador e denominador pelo mesmo número.',
    ].join('\n\n'),
    exemplo_resolvido: [
      'Problema: Uma mistura usa 1/2 litro de leite e 1/3 de litro de água. Qual é o volume total?',
      'Passo 1: O menor múltiplo comum entre 2 e 3 é 6.',
      'Passo 2: Convertemos cada fração: 1/2 = 3/6 e 1/3 = 2/6.',
      'Passo 3: Somamos os numeradores mantendo o denominador: 3/6 + 2/6 = 5/6 de litro.',
    ].join('\n'),
    questoes_reforco: [
      {
        enunciado:
          'Para preparar 6 litros de suco natural, uma lanchonete utiliza 2/3 de litro de concentrado. Mantendo a mesma proporção, quanto de concentrado será necessário para preparar 18 litros de suco?',
        alternativas: [
          { id: 'a', texto: '1 litro' },
          { id: 'b', texto: '4/3 de litro' },
          { id: 'c', texto: '2 litros' },
          { id: 'd', texto: '3 litros' },
        ],
        resposta_correta: 'c',
        comentario_resolucao:
          'Como 18 litros é o triplo de 6 litros, multiplicamos 2/3 por 3: (2 x 3) / 3 = 6/3 = 2 litros.',
      },
      {
        enunciado:
          'Lucas gastou 1/3 do seu tempo livre estudando Matemática e 1/6 lendo um livro. Que fração do tempo livre ele utilizou nessas duas atividades juntas?',
        alternativas: [
          { id: 'a', texto: '2/9' },
          { id: 'b', texto: '1/2' },
          { id: 'c', texto: '2/3' },
          { id: 'd', texto: '5/6' },
        ],
        resposta_correta: 'b',
        comentario_resolucao:
          'Igualando os denominadores para 6, temos 1/3 = 2/6. Somando: 2/6 + 1/6 = 3/6, que simplificado resulta em 1/2.',
      },
    ],
  },
  'Equação de 1º Grau': {
    topico: 'Equação de 1º Grau',
    explicacao_didatica: [
      '1. Enxergue a equação como uma balança equilibrada: o objetivo é deixar a letra (incógnita x) sozinha de um lado e os números do outro.',
      '2. Sempre que mover um termo para o outro lado da igualdade, aplique a operação inversa: soma vira subtração, subtração vira soma, multiplicação vira divisão.',
      '3. Em problemas de texto, traduza parte por parte antes de calcular ("dobro de um número" = 2x, "somado a 15" = + 15) e confira substituindo o resultado na frase original.',
    ].join('\n\n'),
    exemplo_resolvido: [
      'Problema: Resolva 4x - 6 = 18.',
      'Passo 1: Passe o -6 para o outro lado somando: 4x = 18 + 6.',
      'Passo 2: Calcule a soma: 4x = 24.',
      'Passo 3: Divida os dois lados por 4: x = 24 / 4 -> x = 6.',
      'Prova real: 4(6) - 6 = 24 - 6 = 18. Equação validada.',
    ].join('\n'),
    questoes_reforco: [
      {
        enunciado:
          'Resolva a equação de 1º grau: 5x + 12 = 37. Qual é o valor de x?',
        alternativas: [
          { id: 'a', texto: 'x = 4' },
          { id: 'b', texto: 'x = 5' },
          { id: 'c', texto: 'x = 7' },
          { id: 'd', texto: 'x = 9' },
        ],
        resposta_correta: 'b',
        comentario_resolucao:
          'Subtraindo 12 dos dois lados: 5x = 37 - 12 = 25. Dividindo por 5: x = 5.',
      },
      {
        enunciado:
          'Um ingresso de cinema custa x reais. Marina comprou 3 ingressos e pagou ainda R$ 14,00 pela pipoca, totalizando R$ 74,00. Qual é o valor de cada ingresso?',
        alternativas: [
          { id: 'a', texto: 'R$ 18,00' },
          { id: 'b', texto: 'R$ 20,00' },
          { id: 'c', texto: 'R$ 22,00' },
          { id: 'd', texto: 'R$ 24,00' },
        ],
        resposta_correta: 'b',
        comentario_resolucao:
          'Montando a equação: 3x + 14 = 74 -> 3x = 60 -> x = 20. Cada ingresso custou R$ 20,00.',
      },
    ],
  },
  'Porcentagem e Regra de Três': {
    topico: 'Porcentagem e Regra de Três',
    explicacao_didatica: [
      '1. Porcentagem significa "por 100". Para calcular 15% de um valor, você pode multiplicar por 15 e dividir por 100 — ou decompor em blocos fáceis (10% + 5%).',
      '2. Em problemas de desconto, lembre-se do passo final: subtraia o desconto do preço original (ou multiplique diretamente pelo percentual restante).',
      '3. Na regra de três simples direta, organize as grandezas em colunas alinhadas (mesma unidade na mesma coluna) e multiplique em cruz para isolar o valor desconhecido.',
    ].join('\n\n'),
    exemplo_resolvido: [
      'Problema: Um fone de R$ 200,00 teve 20% de desconto. Qual é o valor final?',
      'Passo 1: Calculamos 10% de 200 = R$ 20,00. Logo, 20% = R$ 40,00.',
      'Passo 2: Subtraímos o desconto do valor inicial: 200 - 40 = R$ 160,00.',
      'Atalho: pagar com 20% de desconto equivale a pagar 80% do valor -> 200 x 0,80 = R$ 160,00.',
    ].join('\n'),
    questoes_reforco: [
      {
        enunciado:
          'Uma mochila que custava R$ 120,00 entrou em promoção com 25% de desconto. Qual é o preço promocional da mochila?',
        alternativas: [
          { id: 'a', texto: 'R$ 85,00' },
          { id: 'b', texto: 'R$ 90,00' },
          { id: 'c', texto: 'R$ 95,00' },
          { id: 'd', texto: 'R$ 100,00' },
        ],
        resposta_correta: 'b',
        comentario_resolucao:
          '25% corresponde a 1/4 do valor: 120 / 4 = R$ 30,00 de desconto. Preço final: 120 - 30 = R$ 90,00.',
      },
      {
        enunciado:
          'Um carro percorre 180 km consumindo 15 litros de combustível. Mantendo o mesmo consumo médio, quantos quilômetros ele percorrerá com 25 litros?',
        alternativas: [
          { id: 'a', texto: '250 km' },
          { id: 'b', texto: '280 km' },
          { id: 'c', texto: '300 km' },
          { id: 'd', texto: '320 km' },
        ],
        resposta_correta: 'c',
        comentario_resolucao:
          'O carro faz 180 / 15 = 12 km por litro. Com 25 litros, percorre 12 x 25 = 300 km.',
      },
    ],
  },
};

/**
 * Fallback local determinístico caso o backend ou a GEMINI_API_KEY
 * não estejam configurados no ambiente local, mantendo o mesmo contrato
 * tipado do Structured Output da Gemini API.
 */
export function gerarTrilhaSimuladaPorGaps(
  diagnostico: DiagnosticoNivelamento,
  nomeAluno?: string,
): TrilhaPersonalizadaPorGaps {
  const nome = nomeAluno?.trim() ? nomeAluno.trim().split(' ')[0] : '';
  const agora = new Date().toISOString();

  if (diagnostico.gabaritou || diagnostico.gaps_detectados.length === 0) {
    return {
      diagnostico_geral: `${
        nome ? `Excelente trabalho, ${nome}.` : 'Excelente desempenho.'
      } Você acertou 100% da prova diagnóstica (${diagnostico.total_acertos}/${
        diagnostico.total_questoes
      } questões) e demonstrou domínio consistente em Frações e Proporção, Equação de 1º Grau e Porcentagem e Regra de Três. Nenhuma subturma de reforço foi necessária — selecionamos desafios avançados para elevar ainda mais seu nível.`,
      planos_de_estudo: [],
      modo_avancado: true,
      desafios_avancados: DESAFIOS_AVANCADOS_FALLBACK,
      modelo_utilizado: 'Modo demonstração',
      gerado_em: agora,
    };
  }

  const topicosDominados = diagnostico.analise_por_topico
    .filter((item) => item.total_erros === 0)
    .map((item) => item.topico_gap);

  const listaGapsTexto = diagnostico.gaps_detectados
    .map((g) => g.topico_gap)
    .join(' e ');

  const trechoDominados =
    topicosDominados.length > 0
      ? ` Você já demonstrou boa base em ${topicosDominados.join(', ')}.`
      : '';

  const planos: PlanoDeEstudoGap[] = diagnostico.gaps_detectados.map((gap) => {
    const base = PLANOS_MODELO_POR_TOPICO[gap.topico_gap] ?? {
      topico: gap.topico_gap,
      explicacao_didatica: [
        `1. Revise os conceitos centrais de ${gap.topico_gap} a partir das questões que apresentaram erro nesta avaliação diagnóstica.`,
        `2. Compare o passo a passo da resolução esperada com a sua tentativa para identificar onde ocorreu o desvio de raciocínio.`,
        `3. Pratique com exercícios progressivos antes de avançar para avaliações somativas.`,
      ].join('\n\n'),
      exemplo_resolvido:
        gap.questoes_erradas[0]?.explicacao_base ||
        `Revise o enunciado de "${gap.topico_gap}" identificando os dados principais e aplicando o método passo a passo.`,
      questoes_reforco: [
        {
          enunciado: `Questão de revisão em ${gap.topico_gap}: considerando o conteúdo trabalhado em sala, qual estratégia garante maior precisão na resolução?`,
          alternativas: [
            { id: 'a', texto: 'Responder sem verificar as condições do enunciado' },
            { id: 'b', texto: 'Organizar os dados fornecidos e validar cada etapa do cálculo/conceito' },
            { id: 'c', texto: 'Ignorar unidades e restrições do problema' },
            { id: 'd', texto: 'Chutar a alternativa mais longa' },
          ],
          resposta_correta: 'b',
          comentario_resolucao:
            'Organizar os dados e validar etapa por etapa reduz erros de interpretação e cálculo.',
        },
      ],
    };
    return {
      ...base,
      nivel_urgencia:
        gap.total_erros >= 2
          ? 'Alta — Gap Crítico'
          : 'Média — Atenção Direcionada',
    };
  });

  return {
    diagnostico_geral: `${
      nome ? `${nome}, seu` : 'Seu'
    } diagnóstico mapeou ${diagnostico.total_acertos} de ${
      diagnostico.total_questoes
    } acertos (${diagnostico.percentual_acerto}%).${trechoDominados} Montamos uma trilha direta e focada exclusivamente nos pontos de melhoria detectados (${listaGapsTexto}), começando pelo tópico de maior criticidade para destravar sua evolução rapidamente.`,
    planos_de_estudo: planos,
    modo_avancado: false,
    desafios_avancados: [],
    modelo_utilizado: 'Modo demonstração',
    gerado_em: agora,
  };
}
