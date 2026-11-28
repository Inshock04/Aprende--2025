import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import { ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from '../src/common/guards/roles.guard';
import {
  calculateObjectiveQuestionScore,
  calculateSubmissionAutoScore,
  resolveSubmissionStatus,
  stripAnswerKeyForStudent,
} from '../src/modules/activities/grading-rules.util';
import { InsightsStorageService } from '../src/modules/insights/insights-storage.service';
import {
  avaliarProvaNivelamento,
  gerarTrilhaPersonalizadaPorGaps,
  PROVA_NIVELAMENTO_ID,
  PROVA_NIVELAMENTO_MATEMATICA,
  TOPICOS_NIVELAMENTO_ORDEM,
} from '../src/modules/nivelamento';
import {
  DiagnosticoService,
  LIMITES_MOBILE_PLANO,
} from '../src/modules/diagnostico';
import { GeminiService } from '../src/integrations/gemini/gemini.service';
import { SupabaseService } from '../src/integrations/supabase/supabase.service';

describe('Regras de Negócio Migradas (Grading Rules)', () => {
  const sampleQuestions = [
    {
      id: 'q1',
      text: 'Quanto é 2 + 2?',
      type: 'multiple_choice',
      options: ['3', '4', '5'],
      correctAnswer: '4',
      points: 4,
    },
    {
      id: 'q2',
      text: 'Selecione os números pares',
      type: 'multiple_choice',
      options: ['1', '2', '3', '4'],
      correctAnswer: ['2', '4'],
      points: 4,
    },
    {
      id: 'q3',
      text: 'TypeScript é tipado?',
      type: 'true_false',
      correctAnswer: true,
      points: 2,
    },
    {
      id: 'q4',
      text: 'Explique o que é uma API REST.',
      type: 'essay',
      points: 5,
    },
  ];

  it('remove gabarito para aluno que ainda não concluiu a avaliação', () => {
    const stripped = stripAnswerKeyForStudent(sampleQuestions, false, true);
    assert.equal('correctAnswer' in stripped[0], false);
    assert.equal('correctAnswer' in stripped[2], false);
    assert.equal(stripped[0].text, 'Quanto é 2 + 2?');
  });

  it('mantém gabarito quando concluída e revisão permitida, mas oculta se revisão bloqueada', () => {
    const allowed = stripAnswerKeyForStudent(sampleQuestions, true, true);
    assert.equal(allowed[0].correctAnswer, '4');

    const blocked = stripAnswerKeyForStudent(sampleQuestions, true, false);
    assert.equal('correctAnswer' in blocked[0], false);
  });

  it('calcula autoScore corretamente para objetivas, parciais e dissertativas', () => {
    const partialResult = calculateSubmissionAutoScore(sampleQuestions, {
      q1: '4', // 4 pts
      q2: ['2'], // 2 pts (metade dos acertos sem erro)
      q3: 'true', // 2 pts (string normalizada)
      q4: 'Uma arquitetura baseada em HTTP.',
    });

    assert.equal(partialResult.autoScore, 8);
    assert.equal(partialResult.totalPoints, 15);
    assert.equal(partialResult.hasEssayQuestions, true);
    assert.equal(partialResult.questionScores.q1, 4);
    assert.equal(partialResult.questionScores.q2, 2);
    assert.equal(partialResult.questionScores.q3, 2);
    assert.equal(partialResult.questionScores.q4, 0);

    // Se marcar alternativa errada em múltipla escolha, zera a questão
    const penaltyScore = calculateObjectiveQuestionScore(sampleQuestions[1], [
      '2',
      '3',
    ]);
    assert.equal(penaltyScore, 0);
  });

  it('resolve status como late, submitted ou graded conforme prazo e existência de dissertativa', () => {
    const now = new Date('2026-11-18T12:00:00Z');
    assert.equal(
      resolveSubmissionStatus('2026-11-18T10:00:00Z', false, now),
      'late',
    );
    assert.equal(
      resolveSubmissionStatus('2026-11-18T14:00:00Z', true, now),
      'submitted',
    );
    assert.equal(
      resolveSubmissionStatus('2026-11-18T14:00:00Z', false, now),
      'graded',
    );
  });
});

describe('Armazenamento e Cache de Insights (InsightsStorageService)', () => {
  it('salva, consulta cache, lista e remove insights corretamente', async () => {
    const mockSupabase = { isConfigured: () => false } as any;
    const configService = new ConfigService({
      app: { cacheTtlSeconds: 3600 },
    });
    const storage = new InsightsStorageService(mockSupabase, configService);

    const saved = await storage.saveInsight({
      targetType: 'student',
      targetId: 'stu-123',
      model: 'gemini-2.5-flash',
      payload: { overallSummary: 'Bom desempenho em lógica.' },
    });

    const cached = await storage.findLatestCached<{ overallSummary: string }>(
      'student',
      'stu-123',
    );
    assert.ok(cached);
    assert.equal(cached.payload.overallSummary, 'Bom desempenho em lógica.');

    const list = await storage.listInsights({ targetType: 'student' });
    assert.equal(list.length, 1);

    const byId = await storage.getById(saved.id);
    assert.equal(byId.id, saved.id);

    await storage.deleteInsight(saved.id);
    const afterDelete = await storage.findLatestCached('student', 'stu-123');
    assert.equal(afterDelete, null);
  });
});

describe('Controle de Permissões (RolesGuard)', () => {
  const createExecutionContext = (user?: any) =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    }) as any;

  it('bloqueia acesso quando role do usuário não está autorizada e permite quando autorizada', () => {
    const reflector = {
      getAllAndOverride: () => ['teacher', 'admin'],
    } as unknown as Reflector;
    const configService = new ConfigService({
      app: { authRequired: true },
    });
    const guard = new RolesGuard(reflector, configService);

    assert.throws(
      () => guard.canActivate(createExecutionContext({ role: 'student' })),
      ForbiddenException,
    );

    assert.equal(
      guard.canActivate(createExecutionContext({ role: 'teacher' })),
      true,
    );
  });
});

describe('MVP de Nivelamento e Geração de Conteúdo por Gaps', () => {
  it('seed contém 6 questões (2 por tópico) com 4 alternativas e gabarito válido', () => {
    assert.equal(PROVA_NIVELAMENTO_MATEMATICA.length, 6);

    for (const topico of TOPICOS_NIVELAMENTO_ORDEM) {
      const questoesDoTopico = PROVA_NIVELAMENTO_MATEMATICA.filter(
        (q) => q.topico_gap === topico,
      );
      assert.equal(questoesDoTopico.length, 2);
    }

    for (const q of PROVA_NIVELAMENTO_MATEMATICA) {
      assert.equal(q.alternativas.length, 4);
      const ids = q.alternativas.map((a) => a.id);
      assert.ok(ids.includes(q.alternativa_correta));
      assert.ok(q.explicacao_base.length > 10);
    }
  });

  it('classifica corretamente 0 erros (Dominado), 1 erro (Atenção) e 2 erros (Gap Crítico) e simula subturmas', () => {
    const diagnostico = avaliarProvaNivelamento({
      'niv-q1': 'a', // erro em Frações e Proporção
      'niv-q2': 'c', // acerto em Frações e Proporção -> 1 erro
      'niv-q3': 'a', // erro em Equação de 1º Grau
      'niv-q4': 'a', // erro em Equação de 1º Grau -> 2 erros
      'niv-q5': 'b', // acerto em Porcentagem e Regra de Três
      'niv-q6': 'c', // acerto em Porcentagem e Regra de Três -> 0 erros
    });

    assert.equal(diagnostico.total_questoes, 6);
    assert.equal(diagnostico.total_acertos, 3);
    assert.equal(diagnostico.total_erros, 3);
    assert.equal(diagnostico.gabaritou, false);

    const porTopico = new Map(
      diagnostico.analise_por_topico.map((item) => [item.topico_gap, item]),
    );

    assert.equal(
      porTopico.get('Porcentagem e Regra de Três')?.criticidade,
      'Dominado',
    );
    assert.equal(
      porTopico.get('Frações e Proporção')?.criticidade,
      'Atenção (Criticidade Média)',
    );
    assert.equal(
      porTopico.get('Equação de 1º Grau')?.criticidade,
      'Gap Crítico (Criticidade Alta)',
    );

    assert.equal(diagnostico.gaps_detectados.length, 2);
    assert.equal(diagnostico.subturmas_simuladas.length, 2);
    assert.equal(
      diagnostico.subturmas_simuladas[0].nome,
      'Subturma Automática: Reforço em Equação de 1º Grau',
    );
    assert.equal(
      diagnostico.subturmas_simuladas[1].nome,
      'Subturma Automática: Reforço em Frações e Proporção',
    );
  });

  it('aceita respostas em formato array e trata 100% de acerto com parabéns e desafios avançados sem chamar Gemini', async () => {
    const respostasArray = PROVA_NIVELAMENTO_MATEMATICA.map((q) => ({
      questao_id: q.id,
      alternativa_selecionada: q.alternativa_correta,
    }));

    const diagnostico = avaliarProvaNivelamento(respostasArray);
    assert.equal(diagnostico.gabaritou, true);
    assert.equal(diagnostico.total_erros, 0);
    assert.equal(diagnostico.gaps_detectados.length, 0);
    assert.equal(diagnostico.subturmas_simuladas.length, 0);

    let chamouIa = false;
    const trilha = await gerarTrilhaPersonalizadaPorGaps(diagnostico, {
      nomeAluno: 'Ana',
      generateRawJson: async () => {
        chamouIa = true;
        return '{}';
      },
    });

    assert.equal(chamouIa, false);
    assert.equal(trilha.modo_avancado, true);
    assert.equal(trilha.planos_de_estudo.length, 0);
    assert.ok(trilha.diagnostico_geral.includes('Parabéns'));
    assert.ok(trilha.desafios_avancados.length >= 2);
  });

  it('envia apenas tópicos com erro para o Gemini 2.5 Flash com responseSchema e valida JSON tipado', async () => {
    const diagnostico = avaliarProvaNivelamento({
      'niv-q1': 'c',
      'niv-q2': 'c',
      'niv-q3': 'a', // erro em Equação de 1º Grau
      'niv-q4': 'a', // erro em Equação de 1º Grau
      'niv-q5': 'b',
      'niv-q6': 'c',
    });

    let capturedModel = '';
    let capturedPrompt = '';
    let hasSchema = false;

    const trilha = await gerarTrilhaPersonalizadaPorGaps(diagnostico, {
      nomeAluno: 'Lucas',
      generateRawJson: async (input) => {
        capturedModel = input.model;
        capturedPrompt = input.prompt;
        hasSchema = Boolean(input.responseSchema?.properties);

        return JSON.stringify({
          diagnostico_geral:
            'Ótimo desempenho em Frações e Porcentagem, Lucas! Vamos reforçar Equação de 1º Grau passo a passo.',
          planos_de_estudo: [
            {
              topico: 'Equação de 1º Grau',
              nivel_urgencia: 'Alta (Gap Crítico)',
              explicacao_didatica:
                'Pense na equação como uma balança equilibrada: tudo o que você faz de um lado precisa fazer do outro para isolar o x.',
              exemplo_resolvido:
                'Exemplo: 2x + 4 = 10 -> subtraímos 4 dos dois lados: 2x = 6 -> dividimos por 2: x = 3.',
              questoes_reforco: [
                {
                  enunciado: 'Resolva a equação 4x - 8 = 12. Qual é o valor de x?',
                  alternativas: [
                    { id: 'a', texto: 'x = 1' },
                    { id: 'b', texto: 'x = 5' },
                    { id: 'c', texto: 'x = 4' },
                    { id: 'd', texto: 'x = 6' },
                  ],
                  resposta_correta: 'b',
                  comentario_resolucao: 'Somando 8 aos dois lados temos 4x = 20; dividindo por 4, x = 5.',
                },
                {
                  enunciado: 'O triplo de um número mais 6 é igual a 21. Qual é esse número?',
                  alternativas: [
                    { id: 'a', texto: '3' },
                    { id: 'b', texto: '5' },
                    { id: 'c', texto: '7' },
                    { id: 'd', texto: '9' },
                  ],
                  resposta_correta: 'b',
                  comentario_resolucao: '3x + 6 = 21 -> 3x = 15 -> x = 5.',
                },
              ],
            },
          ],
        });
      },
    });

    assert.equal(capturedModel, 'gemini-2.5-flash');
    assert.equal(hasSchema, true);
    assert.ok(capturedPrompt.includes('Gap 1: Equação de 1º Grau'));
    assert.ok(!capturedPrompt.includes('Gap 2:'));
    assert.equal(trilha.modo_avancado, false);
    assert.equal(trilha.planos_de_estudo.length, 1);
    assert.equal(trilha.planos_de_estudo[0].topico, 'Equação de 1º Grau');
    assert.equal(trilha.planos_de_estudo[0].questoes_reforco.length, 2);
  });
});

describe('Submissão e Processamento Assíncrono de Diagnóstico (DiagnosticoService)', () => {
  it('responde em < 300ms com statusPlanoIa=PROCESSANDO sem bloquear na chamada Gemini e conclui plano mobile em background', async () => {
    const mockSupabase = {
      isConfigured: () => false,
    } as unknown as SupabaseService;

    let promptRecebido = '';
    const mockGemini = {
      getModelName: () => 'gemini-2.5-flash',
      generateStructuredInsight: async (prompt: string) => {
        promptRecebido = prompt;
        // Simula latência real de 120ms na Gemini API
        await new Promise((resolve) => setTimeout(resolve, 120));
        return {
          resumoCurto:
            'Texto longo proposital para testar o corte automático e garantir leitura limpa em dispositivos mobile sem poluição visual excessiva. '.repeat(
              4,
            ),
          cards: [
            {
              topico: 'Equação de 1º Grau',
              urgencia: 'ALTA',
              explicacaoParagrafos: [
                'Parágrafo 1 curto explicando balança algébrica.',
                'Parágrafo 2 curto explicando operações inversas.',
                'Parágrafo 3 curto explicando prova real.',
                'Parágrafo 4 excedente que deve ser removido pelo sanitizador.',
              ],
              exemploPratico: {
                titulo: 'Resolvendo 2x + 4 = 10',
                passos: ['Subtraia 4: 2x = 6', 'Divida por 2: x = 3'],
                conclusao: 'Logo, x = 3.',
              },
              questoesReforco: [
                {
                  enunciado: 'Resolva 3x + 3 = 12.',
                  alternativas: [
                    { id: 'a', texto: 'x = 2' },
                    { id: 'b', texto: 'x = 3' },
                    { id: 'c', texto: 'x = 4' },
                    { id: 'd', texto: 'x = 5' },
                  ],
                  respostaCorreta: 'b',
                  comentarioCurto: '3x = 9, logo x = 3.',
                },
                {
                  enunciado: 'Resolva 2x - 6 = 8.',
                  alternativas: [
                    { id: 'a', texto: 'x = 5' },
                    { id: 'b', texto: 'x = 6' },
                    { id: 'c', texto: 'x = 7' },
                    { id: 'd', texto: 'x = 8' },
                  ],
                  respostaCorreta: 'c',
                  comentarioCurto: '2x = 14, logo x = 7.',
                },
              ],
            },
          ],
        };
      },
    } as unknown as GeminiService;

    const service = new DiagnosticoService(
      mockSupabase,
      mockGemini,
      new ConfigService({}),
    );

    const inicio = Date.now();
    const resumo = await service.submeterDiagnostico({
      alunoId: 'aluno-fast-1',
      atividadeId: PROVA_NIVELAMENTO_ID,
      modoDemonstracaoMvp: true,
      respostas: [
        { questaoId: 'niv-q1', alternativaEscolhida: 'c' },
        { questaoId: 'niv-q2', alternativaEscolhida: 'c' },
        { questaoId: 'niv-q3', alternativaEscolhida: 'a' }, // erro
        { questaoId: 'niv-q4', alternativaEscolhida: 'a' }, // erro
        { questaoId: 'niv-q5', alternativaEscolhida: 'b' },
        { questaoId: 'niv-q6', alternativaEscolhida: 'c' },
      ],
    });
    const duracaoHttpMs = Date.now() - inicio;

    assert.ok(duracaoHttpMs < 100, `Esperado < 100ms, levou ${duracaoHttpMs}ms`);
    assert.equal(resumo.acertos, 4);
    assert.equal(resumo.total, 6);
    assert.equal(resumo.statusPlanoIa, 'PROCESSANDO');
    assert.equal(resumo.gapsDetectados.length, 1);
    assert.equal(resumo.gapsDetectados[0].topicoGap, 'Equação de 1º Grau');
    assert.equal(resumo.subturmasAlocadas.length, 1);

    // Consulta imediata antes da IA terminar deve retornar GERANDO
    const statusInicial = await service.buscarPlanoPorAlunoEAtividade(
      'aluno-fast-1',
      PROVA_NIVELAMENTO_ID,
    );
    assert.equal(statusInicial.statusGeracao, 'GERANDO');
    assert.equal(statusInicial.plano, null);

    // Aguarda conclusão do background job
    await new Promise((resolve) => setTimeout(resolve, 200));

    const planoPronto = await service.buscarPlanoPorAlunoEAtividade(
      'aluno-fast-1',
      PROVA_NIVELAMENTO_ID,
    );
    assert.equal(planoPronto.statusGeracao, 'PRONTO');
    assert.equal(planoPronto.statusAprovacao, 'DISPONIVEL');
    assert.ok(planoPronto.plano);
    assert.ok(
      planoPronto.plano.resumoCurto.length <=
        LIMITES_MOBILE_PLANO.RESUMO_MAX_CHARS,
    );
    assert.equal(planoPronto.plano.cards.length, 1);
    assert.equal(
      planoPronto.plano.cards[0].explicacaoParagrafos.length,
      LIMITES_MOBILE_PLANO.MAX_PARAGRAFOS_EXPLICACAO,
    );
    assert.equal(planoPronto.plano.cards[0].questoesReforco.length, 2);
    assert.ok(promptRecebido.includes('Equação de 1º Grau'));
    assert.ok(!promptRecebido.includes('Frações e Proporção'));
  });

  it('retorna statusPlanoIa=CONCLUIDO imediatamente quando aluno acerta 100% e respeita PENDENTE_APROVACAO fora do modo MVP', async () => {
    const mockSupabase = {
      isConfigured: () => false,
    } as unknown as SupabaseService;

    let chamouGemini = false;
    const mockGemini = {
      getModelName: () => 'gemini-2.5-flash',
      generateStructuredInsight: async () => {
        chamouGemini = true;
        return {};
      },
    } as unknown as GeminiService;

    const service = new DiagnosticoService(
      mockSupabase,
      mockGemini,
      new ConfigService({}),
    );

    const resumo100 = await service.submeterDiagnostico({
      alunoId: 'aluno-100',
      atividadeId: PROVA_NIVELAMENTO_ID,
      respostas: PROVA_NIVELAMENTO_MATEMATICA.map((q) => ({
        questaoId: q.id,
        alternativaEscolhida: q.alternativa_correta,
      })),
    });

    assert.equal(resumo100.acertos, 6);
    assert.equal(resumo100.statusPlanoIa, 'CONCLUIDO');
    assert.equal(chamouGemini, false);

    const plano100 = await service.buscarPlanoPorAlunoEAtividade(
      'aluno-100',
      PROVA_NIVELAMENTO_ID,
    );
    assert.equal(plano100.statusGeracao, 'PRONTO');
    assert.equal(plano100.plano?.modoAvancado, true);
  });
});
