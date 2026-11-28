import { Schema, Type } from '@google/genai';

/**
 * 📌 ONDE MEXER (Contratos JSON garantidos pelo Gemini):
 * O recurso Structured Outputs (`responseSchema`) obriga o Gemini a responder
 * exatamente com estes campos e tipos — eliminando erros de JSON quebrado.
 * Se você adicionar um campo aqui, atualize também `insight-result.interface.ts`.
 */

export const SUBMISSION_INSIGHT_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    overallSummary: {
      type: Type.STRING,
      description:
        'Resumo pedagógico geral do desempenho do aluno nesta entrega.',
    },
    suggestedTotalScore: {
      type: Type.NUMBER,
      description:
        'Soma sugerida das notas de todas as questões (considerando objetivas e dissertativas).',
    },
    strengths: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Lista de pontos fortes demonstrados nas respostas.',
    },
    improvements: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Lista de pontos que precisam de revisão ou reforço.',
    },
    questionAnalyses: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          questionId: {
            type: Type.STRING,
            description: 'ID exato da questão analisada.',
          },
          isCorrectOrAdequate: {
            type: Type.BOOLEAN,
            description:
              'Indica se a resposta está correta (objetivas) ou pedagogicamente adequada (dissertativas).',
          },
          suggestedScore: {
            type: Type.NUMBER,
            description:
              'Pontuação sugerida entre 0 e o valor máximo de pontos da questão.',
          },
          pedagogicalFeedback: {
            type: Type.STRING,
            description:
              'Feedback construtivo em português explicando acertos, lacunas e como melhorar.',
          },
          conceptGap: {
            type: Type.STRING,
            description:
              'Conceito ou tópico principal que gerou dúvida (string vazia se não houver lacuna).',
          },
        },
        required: [
          'questionId',
          'isCorrectOrAdequate',
          'suggestedScore',
          'pedagogicalFeedback',
          'conceptGap',
        ],
      },
    },
  },
  required: [
    'overallSummary',
    'suggestedTotalScore',
    'strengths',
    'improvements',
    'questionAnalyses',
  ],
};

export const STUDENT_INSIGHT_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    overallSummary: {
      type: Type.STRING,
      description:
        'Visão geral da evolução e consistência do aluno nas avaliações analisadas.',
    },
    estimatedStudyFocus: {
      type: Type.STRING,
      description:
        'Tema ou habilidade prioritária para o próximo ciclo de estudos.',
    },
    strengths: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING },
          description: { type: Type.STRING },
          evidence: {
            type: Type.STRING,
            description:
              'Evidência concreta baseada nas questões acertadas ou bem argumentadas.',
          },
        },
        required: ['topic', 'description', 'evidence'],
      },
    },
    focusAreas: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING },
          description: { type: Type.STRING },
          recommendedAction: {
            type: Type.STRING,
            description: 'Ação prática recomendada para superar a dificuldade.',
          },
        },
        required: ['topic', 'description', 'recommendedAction'],
      },
    },
    studyRecommendations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Lista objetiva de passos recomendados para estudo.',
    },
  },
  required: [
    'overallSummary',
    'estimatedStudyFocus',
    'strengths',
    'focusAreas',
    'studyRecommendations',
  ],
};

export const CLASS_INSIGHT_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    highEngagementTopics: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING },
          completionRatePct: { type: Type.NUMBER },
          observation: { type: Type.STRING },
        },
        required: ['topic', 'completionRatePct', 'observation'],
      },
    },
    highDifficultyTopics: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING },
          averageScoreOn10: { type: Type.NUMBER },
          mainErrorPattern: { type: Type.STRING },
        },
        required: ['topic', 'averageScoreOn10', 'mainErrorPattern'],
      },
    },
    teachingRecommendations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          category: { type: Type.STRING },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
        },
        required: ['category', 'title', 'description'],
      },
    },
    studentsAtRisk: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          studentId: { type: Type.STRING },
          studentName: { type: Type.STRING },
          riskLevel: {
            type: Type.STRING,
            description: 'Alto, Médio ou Baixo',
          },
          reason: { type: Type.STRING },
          suggestedIntervention: { type: Type.STRING },
        },
        required: [
          'studentId',
          'studentName',
          'riskLevel',
          'reason',
          'suggestedIntervention',
        ],
      },
    },
  },
  required: [
    'highEngagementTopics',
    'highDifficultyTopics',
    'teachingRecommendations',
    'studentsAtRisk',
  ],
};

export const GENERATED_QUESTIONS_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          type: {
            type: Type.STRING,
            enum: ['multiple_choice', 'true_false', 'essay', 'pad'],
            description: 'Tipo da questão gerada.',
          },
          text: {
            type: Type.STRING,
            description: 'Enunciado claro e completo da questão em português.',
          },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Para multiple_choice, exatamente 4 alternativas.',
          },
          correctAnswer: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description:
              'Para multiple_choice, 1 alternativa correta; para true_false, ["true"] ou ["false"].',
          },
        },
        required: ['type', 'text'],
      },
    },
  },
  required: ['questions'],
};

