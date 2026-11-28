"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ActivitiesService = void 0;
const common_1 = require("@nestjs/common");
const supabase_service_1 = require("../../integrations/supabase/supabase.service");
const grading_rules_util_1 = require("./grading-rules.util");
let ActivitiesService = class ActivitiesService {
    supabaseService;
    constructor(supabaseService) {
        this.supabaseService = supabaseService;
    }
    async listActivities(query) {
        const client = this.supabaseService.getClient();
        let subjectIds = null;
        if (query.subjectId) {
            subjectIds = [query.subjectId];
        }
        else if (query.institutionId) {
            const { data: subjectsData } = await client
                .from('subjects')
                .select('id')
                .eq('institution_id', query.institutionId);
            subjectIds = (subjectsData || []).map((s) => s.id);
            if (subjectIds.length === 0)
                return [];
        }
        let builder = client
            .from('activities')
            .select('*, subjects(id, name, code)');
        if (subjectIds) {
            builder = builder.in('subject_id', subjectIds);
        }
        const { data: actData, error } = await builder.order('created_at', {
            ascending: false,
        });
        if (error) {
            throw new common_1.BadRequestException(`Erro ao listar atividades: ${error.message}`);
        }
        let completedActivityIds = new Set();
        if (query.role === 'student' && query.studentId) {
            const { data: submData } = await client
                .from('activity_submissions')
                .select('activity_id')
                .eq('student_id', query.studentId);
            completedActivityIds = new Set((submData || []).map((s) => s.activity_id));
        }
        return (actData || []).map((row) => {
            const isStudent = query.role === 'student';
            const isCompleted = completedActivityIds.has(row.id);
            const questions = Array.isArray(row.questions)
                ? row.questions
                : [];
            const safeQuestions = isStudent
                ? (0, grading_rules_util_1.stripAnswerKeyForStudent)(questions, isCompleted, row.allow_review ?? true)
                : questions;
            const subject = Array.isArray(row.subjects)
                ? row.subjects[0]
                : row.subjects;
            return {
                id: row.id,
                title: row.title,
                subjectId: row.subject_id,
                teacherId: row.teacher_id,
                subject: subject?.name || 'Disciplina',
                instructions: row.instructions,
                deadlineDate: row.deadline_date,
                status: isStudent
                    ? isCompleted
                        ? 'Concluída'
                        : row.status === 'published'
                            ? 'Pendente'
                            : row.status
                    : row.status,
                questions: safeQuestions,
                totalPoints: row.total_points,
                createdAt: row.created_at,
            };
        });
    }
    async createActivity(dto) {
        const client = this.supabaseService.getClient();
        if (!dto.questions || dto.questions.length === 0) {
            throw new common_1.BadRequestException('A atividade deve conter pelo menos uma questão.');
        }
        const authoritativeTotalPoints = dto.questions.reduce((sum, q) => sum + (Number(q.points) || 0), 0);
        const { data, error } = await client
            .from('activities')
            .insert([
            {
                subject_id: dto.subjectId,
                teacher_id: dto.teacherId,
                title: dto.title,
                instructions: dto.instructions || null,
                questions: dto.questions,
                total_points: Math.round(authoritativeTotalPoints * 100) / 100,
                deadline_date: dto.deadlineDate || null,
                status: dto.status || 'published',
            },
        ])
            .select()
            .single();
        if (error) {
            throw new common_1.BadRequestException(`Erro ao criar atividade: ${error.message}`);
        }
        return data;
    }
    async submitEvaluation(evaluationId, dto) {
        const client = this.supabaseService.getClient();
        const kind = dto.kind || 'activity';
        const parentTable = kind === 'exam' ? 'exams' : 'activities';
        const subTable = kind === 'exam' ? 'exam_submissions' : 'activity_submissions';
        const fkColumn = kind === 'exam' ? 'exam_id' : 'activity_id';
        const { data: evaluation, error: evalError } = await client
            .from(parentTable)
            .select('id, title, questions, deadline_date')
            .eq('id', evaluationId)
            .single();
        if (evalError || !evaluation) {
            throw new common_1.NotFoundException(`Avaliação ${evaluationId} (${kind}) não encontrada.`);
        }
        const questions = Array.isArray(evaluation.questions)
            ? evaluation.questions
            : [];
        const summary = (0, grading_rules_util_1.calculateSubmissionAutoScore)(questions, dto.answers);
        const status = (0, grading_rules_util_1.resolveSubmissionStatus)(evaluation.deadline_date, summary.hasEssayQuestions);
        const insertPayload = {
            [fkColumn]: evaluationId,
            student_id: dto.studentId,
            answers: dto.answers,
            auto_score: summary.autoScore,
            status,
        };
        if (status === 'graded') {
            insertPayload.final_score = summary.autoScore;
            insertPayload.graded_at = new Date().toISOString();
        }
        const { data: saved, error: insertError } = await client
            .from(subTable)
            .insert([insertPayload])
            .select()
            .single();
        if (insertError) {
            throw new common_1.BadRequestException(`Erro ao registrar submissão: ${insertError.message}`);
        }
        return {
            submission: saved,
            autoScore: summary.autoScore,
            totalPoints: summary.totalPoints,
            hasEssayQuestions: summary.hasEssayQuestions,
            questionScores: summary.questionScores,
            status,
        };
    }
    async gradeSubmission(submissionId, dto) {
        const client = this.supabaseService.getClient();
        const table = dto.kind === 'exam' ? 'exam_submissions' : 'activity_submissions';
        const parentTable = dto.kind === 'exam' ? 'exams' : 'activities';
        const { data: existing, error: fetchError } = await client
            .from(table)
            .select(`*, ${parentTable}(questions, total_points)`)
            .eq('id', submissionId)
            .single();
        if (fetchError || !existing) {
            throw new common_1.NotFoundException(`Submissão ${submissionId} não encontrada.`);
        }
        const parent = Array.isArray(existing[parentTable])
            ? existing[parentTable][0]
            : existing[parentTable];
        const questions = Array.isArray(parent?.questions)
            ? parent.questions
            : [];
        const maxAllowedTotal = Number(parent?.total_points) ||
            questions.reduce((acc, q) => acc + (Number(q.points) || 0), 0);
        const autoSummary = (0, grading_rules_util_1.calculateSubmissionAutoScore)(questions, existing.answers || {});
        const combinedQuestionFeedback = {};
        let computedFinalScore = 0;
        for (const q of questions) {
            const maxQ = Number(q.points) || 0;
            const providedScore = dto.questionScores?.[q.id];
            const rawScore = providedScore !== undefined && !Number.isNaN(Number(providedScore))
                ? Number(providedScore)
                : (autoSummary.questionScores[q.id] ?? 0);
            const clampedScore = Math.round(Math.min(Math.max(rawScore, 0), maxQ) * 100) / 100;
            computedFinalScore += clampedScore;
            combinedQuestionFeedback[q.id] = {
                feedback: dto.questionFeedback?.[q.id] || '',
                score: clampedScore,
            };
        }
        const finalScore = Math.round(Math.min(Math.max(computedFinalScore, 0), maxAllowedTotal) * 100) /
            100;
        const updatePayload = {
            manual_score: finalScore,
            final_score: finalScore,
            status: 'graded',
            graded_at: new Date().toISOString(),
            question_feedback: combinedQuestionFeedback,
        };
        if (dto.teacherFeedback !== undefined) {
            updatePayload.teacher_feedback = dto.teacherFeedback;
        }
        const { data: updated, error: updateError } = await client
            .from(table)
            .update(updatePayload)
            .eq('id', submissionId)
            .select()
            .single();
        if (updateError) {
            throw new common_1.BadRequestException(`Erro ao salvar correção: ${updateError.message}`);
        }
        return {
            submission: updated,
            finalScore,
            questionFeedback: combinedQuestionFeedback,
        };
    }
};
exports.ActivitiesService = ActivitiesService;
exports.ActivitiesService = ActivitiesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_1.SupabaseService])
], ActivitiesService);
//# sourceMappingURL=activities.service.js.map