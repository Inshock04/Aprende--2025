"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PEDAGOGICAL_SYSTEM_INSTRUCTION = void 0;
exports.buildSubmissionInsightPrompt = buildSubmissionInsightPrompt;
exports.buildStudentInsightPrompt = buildStudentInsightPrompt;
exports.buildClassInsightPrompt = buildClassInsightPrompt;
exports.buildGenerateQuestionsPrompt = buildGenerateQuestionsPrompt;
exports.PEDAGOGICAL_SYSTEM_INSTRUCTION = `
Você é um tutor e analista pedagógico sênior da plataforma educacional Aprende+.
Sua missão é cruzar com precisão as perguntas propostas pelo professor (enunciado, tipo, gabarito esperado e pontuação) com as respostas reais enviadas pelos alunos.

Diretrizes obrigatórias:
1. Responda sempre em português do Brasil claro, acolhedor e objetivo.
2. Nunca invente fatos ou questões que não estejam nos dados fornecidos.
3. Em sugestões de nota ("suggestedScore"), respeite estritamente o limite de 0 até "points" da questão.
4. Em questões objetivas ("multiple_choice" / "true_false"), explique por que a alternativa escolhida diverge ou acerta em relação ao conceito do enunciado.
5. Em questões dissertativas ("essay"), avalie clareza, domínio conceitual, completude e dê feedback construtivo acionável.
`.trim();
function formatQuestionsAndAnswers(questions, answers) {
    return JSON.stringify(questions.map((q, index) => ({
        order: index + 1,
        questionId: q.id,
        type: q.type,
        points: q.points,
        questionText: q.text,
        options: q.options ?? null,
        expectedCorrectAnswer: q.correctAnswer ?? null,
        studentAnswer: answers?.[q.id] ?? null,
    })), null, 2);
}
function buildSubmissionInsightPrompt(input) {
    return `
Analise a submissão individual abaixo e gere insights detalhados questão a questão.

Contexto:
- Avaliação: ${input.title}
- Disciplina: ${input.subjectName || 'Não informada'}
- Aluno: ${input.studentName || 'Aluno'}

Perguntas x Respostas do Aluno:
${formatQuestionsAndAnswers(input.questions, input.answers)}

Instruções de saída:
- Preencha "questionAnalyses" contendo exatamente uma entrada para cada "questionId" listado acima.
- Calcule "suggestedTotalScore" como a soma das notas sugeridas de todas as questões.
`.trim();
}
function buildStudentInsightPrompt(input) {
    const serializedEvaluations = input.evaluations.map((ev) => ({
        title: ev.title,
        subject: ev.subjectName || 'Disciplina',
        items: ev.questions.map((q) => ({
            questionId: q.id,
            type: q.type,
            points: q.points,
            questionText: q.text,
            expectedCorrectAnswer: q.correctAnswer ?? null,
            studentAnswer: ev.answers?.[q.id] ?? null,
        })),
    }));
    return `
Analise o histórico consolidado de perguntas e respostas do(a) aluno(a) "${input.studentName}" para diagnosticar seu perfil de aprendizagem.

Avaliações e respostas:
${JSON.stringify(serializedEvaluations, null, 2)}

Instruções de saída:
- Identifique padrões reais de acertos ("strengths") e dificuldades recorrentes ("focusAreas") citando os temas presentes nas questões.
- Gere recomendações práticas e acionáveis em "studyRecommendations".
`.trim();
}
function buildClassInsightPrompt(input) {
    const serializedEvaluations = input.evaluations.map((ev) => ({
        title: ev.title,
        studentId: ev.studentId || 'unknown',
        studentName: ev.studentName || 'Aluno',
        items: ev.questions.map((q) => ({
            questionId: q.id,
            type: q.type,
            points: q.points,
            questionText: q.text,
            expectedCorrectAnswer: q.correctAnswer ?? null,
            studentAnswer: ev.answers?.[q.id] ?? null,
        })),
    }));
    return `
Analise os resultados consolidados da turma na disciplina "${input.subjectName}" cruzando as perguntas com as respostas de todos os alunos.

Submissões da turma:
${JSON.stringify(serializedEvaluations, null, 2)}

Instruções de saída:
- Identifique tópicos de maior engajamento/acerto ("highEngagementTopics") e tópicos de maior dificuldade ("highDifficultyTopics") com padrões de erro observados.
- Proponha ações didáticas concretas em "teachingRecommendations" para as próximas aulas.
- Liste em "studentsAtRisk" apenas os alunos com sinais claros de dificuldade ou baixa entrega com base nos dados fornecidos (classifique "riskLevel" como "Alto", "Médio" ou "Baixo").
`.trim();
}
function buildGenerateQuestionsPrompt(input) {
    const topicsText = input.topics.length > 0 ? input.topics.join(', ') : input.subjectName;
    return [
        `Crie exatamente ${input.count} questões pedagógicas inéditas em português do Brasil para uma ${input.kind === 'exam' ? 'prova formal' : 'atividade escolar'}.`,
        `Disciplina: ${input.subjectName}`,
        `Público-alvo / Turma: ${input.targetName}`,
        `Tópicos / Palavras-chave obrigatórios: ${topicsText}`,
        `Nível de dificuldade: ${input.difficulty}`,
        '',
        'Regras de formato:',
        '- Varie os tipos entre: "multiple_choice" (4 alternativas claras e exatamente 1 correta em correctAnswer array), "true_false" (correctAnswer deve ser ["true"] ou ["false"]), "essay" (dissertativa reflexiva)' +
            (input.includePad
                ? ' e "pad" (questão prática para o aluno resolver/desenhar na Lousa Digital Paint/PAD).'
                : '.'),
        '- Em "multiple_choice", preencha "options" com exatamente 4 textos de alternativas e "correctAnswer" com um array contendo exatamente 1 dessas alternativas.',
        '- Em "true_false", "correctAnswer" deve ser ["true"] ou ["false"].',
        '- Em "essay" e "pad", omita "options" e "correctAnswer".',
        '- Escreva enunciados objetivos, contextualizados e alinhados à BNCC.',
    ].join('\n');
}
//# sourceMappingURL=insight.prompts.js.map