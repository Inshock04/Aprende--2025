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
var SupabaseService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SupabaseService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const supabase_js_1 = require("@supabase/supabase-js");
let SupabaseService = SupabaseService_1 = class SupabaseService {
    configService;
    logger = new common_1.Logger(SupabaseService_1.name);
    client = null;
    constructor(configService) {
        this.configService = configService;
        const url = this.configService.get('app.supabaseUrl')?.trim();
        const key = this.configService
            .get('app.supabaseServiceRoleKey')
            ?.trim();
        const isValidUrl = Boolean(url) &&
            url !== 'sua_supabase_url_aqui' &&
            (url.startsWith('http://') || url.startsWith('https://'));
        const isValidKey = Boolean(key) && key !== 'sua_service_role_key_aqui';
        if (isValidUrl && isValidKey) {
            this.client = (0, supabase_js_1.createClient)(url, key, {
                auth: {
                    autoRefreshToken: false,
                    persistSession: false,
                },
            });
            this.logger.log('Cliente Supabase inicializado no backend.');
        }
        else {
            this.logger.warn('SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY não configurados. O Modo Payload Direto continua funcionando normalmente.');
        }
    }
    isConfigured() {
        return this.client !== null;
    }
    getClient() {
        if (!this.client) {
            throw new common_1.ServiceUnavailableException('Supabase não está configurado no backend. Preencha SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY em backend/.env ou envie os dados diretamente no payload.');
        }
        return this.client;
    }
    async getSubmissionWithQuestions(submissionId, kind) {
        const client = this.getClient();
        const table = kind === 'exam' ? 'exam_submissions' : 'activity_submissions';
        const parentTable = kind === 'exam' ? 'exams' : 'activities';
        const { data, error } = await client
            .from(table)
            .select(`id, student_id, answers, final_score, auto_score, submitted_at, users(name, email), ${parentTable}(id, title, questions, subjects(name))`)
            .eq('id', submissionId)
            .single();
        if (error || !data) {
            throw new common_1.NotFoundException(`Submissão ${submissionId} (${kind}) não encontrada no Supabase.`);
        }
        const row = data;
        const parent = Array.isArray(row[parentTable])
            ? row[parentTable][0]
            : row[parentTable];
        const student = Array.isArray(row.users) ? row.users[0] : row.users;
        const subject = Array.isArray(parent?.subjects)
            ? parent.subjects[0]
            : parent?.subjects;
        return {
            evaluationId: parent?.id || submissionId,
            kind,
            title: parent?.title || 'Avaliação',
            subjectName: subject?.name || 'Disciplina',
            studentId: row.student_id,
            studentName: student?.name || 'Aluno',
            questions: Array.isArray(parent?.questions) ? parent.questions : [],
            answers: row.answers && typeof row.answers === 'object' ? row.answers : {},
            score: row.final_score ?? row.auto_score ?? null,
            submittedAt: row.submitted_at,
        };
    }
    async getStudentSubmissionsHistory(studentId, subjectId) {
        const client = this.getClient();
        const { data: userRow } = await client
            .from('users')
            .select('name')
            .eq('id', studentId)
            .single();
        const [actRes, examRes] = await Promise.all([
            client
                .from('activity_submissions')
                .select('id, answers, final_score, auto_score, submitted_at, activities(id, title, subject_id, questions, subjects(name))')
                .eq('student_id', studentId),
            client
                .from('exam_submissions')
                .select('id, answers, final_score, auto_score, submitted_at, exams(id, title, subject_id, questions, subjects(name))')
                .eq('student_id', studentId),
        ]);
        const evaluations = [];
        for (const row of (actRes.data || [])) {
            const activity = Array.isArray(row.activities)
                ? row.activities[0]
                : row.activities;
            if (!activity)
                continue;
            if (subjectId && activity.subject_id !== subjectId)
                continue;
            const subject = Array.isArray(activity.subjects)
                ? activity.subjects[0]
                : activity.subjects;
            evaluations.push({
                evaluationId: activity.id,
                kind: 'activity',
                title: activity.title,
                subjectName: subject?.name || 'Disciplina',
                studentId,
                studentName: userRow?.name || 'Aluno',
                questions: Array.isArray(activity.questions) ? activity.questions : [],
                answers: row.answers || {},
                score: row.final_score ?? row.auto_score ?? null,
                submittedAt: row.submitted_at,
            });
        }
        for (const row of (examRes.data || [])) {
            const exam = Array.isArray(row.exams) ? row.exams[0] : row.exams;
            if (!exam)
                continue;
            if (subjectId && exam.subject_id !== subjectId)
                continue;
            const subject = Array.isArray(exam.subjects)
                ? exam.subjects[0]
                : exam.subjects;
            evaluations.push({
                evaluationId: exam.id,
                kind: 'exam',
                title: exam.title,
                subjectName: subject?.name || 'Disciplina',
                studentId,
                studentName: userRow?.name || 'Aluno',
                questions: Array.isArray(exam.questions) ? exam.questions : [],
                answers: row.answers || {},
                score: row.final_score ?? row.auto_score ?? null,
                submittedAt: row.submitted_at,
            });
        }
        if (evaluations.length === 0) {
            throw new common_1.NotFoundException(`Nenhuma submissão encontrada para o aluno ${studentId}.`);
        }
        return {
            studentName: userRow?.name || 'Aluno',
            evaluations,
        };
    }
    async getClassSubmissionsSummary(subjectId) {
        const client = this.getClient();
        const { data: subjectRow } = await client
            .from('subjects')
            .select('name')
            .eq('id', subjectId)
            .single();
        const [activitiesRes, examsRes] = await Promise.all([
            client
                .from('activities')
                .select('id, title, questions, activity_submissions(id, student_id, answers, final_score, auto_score, submitted_at, users(name))')
                .eq('subject_id', subjectId),
            client
                .from('exams')
                .select('id, title, questions, exam_submissions(id, student_id, answers, final_score, auto_score, submitted_at, users(name))')
                .eq('subject_id', subjectId),
        ]);
        const subjectName = subjectRow?.name || 'Disciplina';
        const evaluations = [];
        for (const act of (activitiesRes.data || [])) {
            const subs = Array.isArray(act.activity_submissions)
                ? act.activity_submissions
                : [];
            for (const sub of subs) {
                const student = Array.isArray(sub.users) ? sub.users[0] : sub.users;
                evaluations.push({
                    evaluationId: act.id,
                    kind: 'activity',
                    title: act.title,
                    subjectName,
                    studentId: sub.student_id,
                    studentName: student?.name || 'Aluno',
                    questions: Array.isArray(act.questions) ? act.questions : [],
                    answers: sub.answers || {},
                    score: sub.final_score ?? sub.auto_score ?? null,
                    submittedAt: sub.submitted_at,
                });
            }
        }
        for (const exam of (examsRes.data || [])) {
            const subs = Array.isArray(exam.exam_submissions)
                ? exam.exam_submissions
                : [];
            for (const sub of subs) {
                const student = Array.isArray(sub.users) ? sub.users[0] : sub.users;
                evaluations.push({
                    evaluationId: exam.id,
                    kind: 'exam',
                    title: exam.title,
                    subjectName,
                    studentId: sub.student_id,
                    studentName: student?.name || 'Aluno',
                    questions: Array.isArray(exam.questions) ? exam.questions : [],
                    answers: sub.answers || {},
                    score: sub.final_score ?? sub.auto_score ?? null,
                    submittedAt: sub.submitted_at,
                });
            }
        }
        if (evaluations.length === 0) {
            throw new common_1.NotFoundException(`Nenhuma submissão encontrada para a disciplina ${subjectId}.`);
        }
        return {
            subjectName,
            evaluations,
        };
    }
};
exports.SupabaseService = SupabaseService;
exports.SupabaseService = SupabaseService = SupabaseService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], SupabaseService);
//# sourceMappingURL=supabase.service.js.map