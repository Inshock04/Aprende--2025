"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stripAnswerKeyForStudent = stripAnswerKeyForStudent;
exports.calculateObjectiveQuestionScore = calculateObjectiveQuestionScore;
exports.calculateSubmissionAutoScore = calculateSubmissionAutoScore;
exports.resolveSubmissionStatus = resolveSubmissionStatus;
function stripAnswerKeyForStudent(questions, isCompleted, allowReview = true) {
    if (!Array.isArray(questions))
        return [];
    if (isCompleted && allowReview) {
        return questions;
    }
    return questions.map(({ correctAnswer: _omitted, ...rest }) => rest);
}
function calculateObjectiveQuestionScore(question, userAnswer) {
    const maxPoints = Number(question.points) || 0;
    if (maxPoints <= 0)
        return 0;
    if (question.type === 'multiple_choice') {
        const correctAnswers = Array.isArray(question.correctAnswer)
            ? question.correctAnswer
            : question.correctAnswer !== undefined && question.correctAnswer !== null
                ? [question.correctAnswer]
                : [];
        const userAnswers = Array.isArray(userAnswer)
            ? userAnswer.filter((v) => v !== undefined && v !== null && v !== '')
            : userAnswer !== undefined && userAnswer !== null && userAnswer !== ''
                ? [userAnswer]
                : [];
        if (correctAnswers.length === 0 || userAnswers.length === 0) {
            return 0;
        }
        const pointsPerCorrect = maxPoints / correctAnswers.length;
        let qScore = 0;
        let hasWrongAnswer = false;
        for (const ua of userAnswers) {
            if (correctAnswers.includes(ua)) {
                qScore += pointsPerCorrect;
            }
            else {
                hasWrongAnswer = true;
            }
        }
        if (userAnswers.length > correctAnswers.length || hasWrongAnswer) {
            return 0;
        }
        return Math.round(Math.min(qScore, maxPoints) * 100) / 100;
    }
    if (question.type === 'true_false') {
        const normalizeBool = (val) => {
            if (val === true || val === 'true')
                return true;
            if (val === false || val === 'false')
                return false;
            return val;
        };
        if (userAnswer !== undefined &&
            userAnswer !== null &&
            normalizeBool(userAnswer) === normalizeBool(question.correctAnswer)) {
            return Math.round(maxPoints * 100) / 100;
        }
    }
    return 0;
}
function calculateSubmissionAutoScore(questions, answers = {}) {
    let autoScore = 0;
    let totalPoints = 0;
    let hasEssayQuestions = false;
    const questionScores = {};
    for (const q of questions || []) {
        const qPoints = Number(q.points) || 0;
        totalPoints += qPoints;
        if (q.type === 'essay') {
            hasEssayQuestions = true;
            questionScores[q.id] = 0;
            continue;
        }
        const score = calculateObjectiveQuestionScore(q, answers?.[q.id]);
        questionScores[q.id] = score;
        autoScore += score;
    }
    return {
        autoScore: Math.round(autoScore * 100) / 100,
        totalPoints: Math.round(totalPoints * 100) / 100,
        hasEssayQuestions,
        questionScores,
    };
}
function resolveSubmissionStatus(deadlineDate, hasEssayQuestions, now = new Date()) {
    if (deadlineDate) {
        const parsed = Date.parse(deadlineDate);
        if (!Number.isNaN(parsed) && now.getTime() > parsed) {
            return 'late';
        }
    }
    if (hasEssayQuestions === false) {
        return 'graded';
    }
    return 'submitted';
}
//# sourceMappingURL=grading-rules.util.js.map