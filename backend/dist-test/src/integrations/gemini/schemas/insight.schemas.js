"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GENERATED_QUESTIONS_SCHEMA = exports.CLASS_INSIGHT_SCHEMA = exports.STUDENT_INSIGHT_SCHEMA = exports.SUBMISSION_INSIGHT_SCHEMA = void 0;
const genai_1 = require("@google/genai");
exports.SUBMISSION_INSIGHT_SCHEMA = {
    type: genai_1.Type.OBJECT,
    properties: {
        overallSummary: {
            type: genai_1.Type.STRING,
            description: 'Resumo pedagógico geral do desempenho do aluno nesta entrega.',
        },
        suggestedTotalScore: {
            type: genai_1.Type.NUMBER,
            description: 'Soma sugerida das notas de todas as questões (considerando objetivas e dissertativas).',
        },
        strengths: {
            type: genai_1.Type.ARRAY,
            items: { type: genai_1.Type.STRING },
            description: 'Lista de pontos fortes demonstrados nas respostas.',
        },
        improvements: {
            type: genai_1.Type.ARRAY,
            items: { type: genai_1.Type.STRING },
            description: 'Lista de pontos que precisam de revisão ou reforço.',
        },
        questionAnalyses: {
            type: genai_1.Type.ARRAY,
            items: {
                type: genai_1.Type.OBJECT,
                properties: {
                    questionId: {
                        type: genai_1.Type.STRING,
                        description: 'ID exato da questão analisada.',
                    },
                    isCorrectOrAdequate: {
                        type: genai_1.Type.BOOLEAN,
                        description: 'Indica se a resposta está correta (objetivas) ou pedagogicamente adequada (dissertativas).',
                    },
                    suggestedScore: {
                        type: genai_1.Type.NUMBER,
                        description: 'Pontuação sugerida entre 0 e o valor máximo de pontos da questão.',
                    },
                    pedagogicalFeedback: {
                        type: genai_1.Type.STRING,
                        description: 'Feedback construtivo em português explicando acertos, lacunas e como melhorar.',
                    },
                    conceptGap: {
                        type: genai_1.Type.STRING,
                        description: 'Conceito ou tópico principal que gerou dúvida (string vazia se não houver lacuna).',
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
exports.STUDENT_INSIGHT_SCHEMA = {
    type: genai_1.Type.OBJECT,
    properties: {
        overallSummary: {
            type: genai_1.Type.STRING,
            description: 'Visão geral da evolução e consistência do aluno nas avaliações analisadas.',
        },
        estimatedStudyFocus: {
            type: genai_1.Type.STRING,
            description: 'Tema ou habilidade prioritária para o próximo ciclo de estudos.',
        },
        strengths: {
            type: genai_1.Type.ARRAY,
            items: {
                type: genai_1.Type.OBJECT,
                properties: {
                    topic: { type: genai_1.Type.STRING },
                    description: { type: genai_1.Type.STRING },
                    evidence: {
                        type: genai_1.Type.STRING,
                        description: 'Evidência concreta baseada nas questões acertadas ou bem argumentadas.',
                    },
                },
                required: ['topic', 'description', 'evidence'],
            },
        },
        focusAreas: {
            type: genai_1.Type.ARRAY,
            items: {
                type: genai_1.Type.OBJECT,
                properties: {
                    topic: { type: genai_1.Type.STRING },
                    description: { type: genai_1.Type.STRING },
                    recommendedAction: {
                        type: genai_1.Type.STRING,
                        description: 'Ação prática recomendada para superar a dificuldade.',
                    },
                },
                required: ['topic', 'description', 'recommendedAction'],
            },
        },
        studyRecommendations: {
            type: genai_1.Type.ARRAY,
            items: { type: genai_1.Type.STRING },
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
exports.CLASS_INSIGHT_SCHEMA = {
    type: genai_1.Type.OBJECT,
    properties: {
        highEngagementTopics: {
            type: genai_1.Type.ARRAY,
            items: {
                type: genai_1.Type.OBJECT,
                properties: {
                    topic: { type: genai_1.Type.STRING },
                    completionRatePct: { type: genai_1.Type.NUMBER },
                    observation: { type: genai_1.Type.STRING },
                },
                required: ['topic', 'completionRatePct', 'observation'],
            },
        },
        highDifficultyTopics: {
            type: genai_1.Type.ARRAY,
            items: {
                type: genai_1.Type.OBJECT,
                properties: {
                    topic: { type: genai_1.Type.STRING },
                    averageScoreOn10: { type: genai_1.Type.NUMBER },
                    mainErrorPattern: { type: genai_1.Type.STRING },
                },
                required: ['topic', 'averageScoreOn10', 'mainErrorPattern'],
            },
        },
        teachingRecommendations: {
            type: genai_1.Type.ARRAY,
            items: {
                type: genai_1.Type.OBJECT,
                properties: {
                    category: { type: genai_1.Type.STRING },
                    title: { type: genai_1.Type.STRING },
                    description: { type: genai_1.Type.STRING },
                },
                required: ['category', 'title', 'description'],
            },
        },
        studentsAtRisk: {
            type: genai_1.Type.ARRAY,
            items: {
                type: genai_1.Type.OBJECT,
                properties: {
                    studentId: { type: genai_1.Type.STRING },
                    studentName: { type: genai_1.Type.STRING },
                    riskLevel: {
                        type: genai_1.Type.STRING,
                        description: 'Alto, Médio ou Baixo',
                    },
                    reason: { type: genai_1.Type.STRING },
                    suggestedIntervention: { type: genai_1.Type.STRING },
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
exports.GENERATED_QUESTIONS_SCHEMA = {
    type: genai_1.Type.OBJECT,
    properties: {
        questions: {
            type: genai_1.Type.ARRAY,
            items: {
                type: genai_1.Type.OBJECT,
                properties: {
                    type: {
                        type: genai_1.Type.STRING,
                        enum: ['multiple_choice', 'true_false', 'essay', 'pad'],
                        description: 'Tipo da questão gerada.',
                    },
                    text: {
                        type: genai_1.Type.STRING,
                        description: 'Enunciado claro e completo da questão em português.',
                    },
                    options: {
                        type: genai_1.Type.ARRAY,
                        items: { type: genai_1.Type.STRING },
                        description: 'Para multiple_choice, exatamente 4 alternativas.',
                    },
                    correctAnswer: {
                        type: genai_1.Type.ARRAY,
                        items: { type: genai_1.Type.STRING },
                        description: 'Para multiple_choice, 1 alternativa correta; para true_false, ["true"] ou ["false"].',
                    },
                },
                required: ['type', 'text'],
            },
        },
    },
    required: ['questions'],
};
//# sourceMappingURL=insight.schemas.js.map