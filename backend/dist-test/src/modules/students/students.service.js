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
exports.StudentsService = void 0;
const common_1 = require("@nestjs/common");
const supabase_service_1 = require("../../integrations/supabase/supabase.service");
let StudentsService = class StudentsService {
    supabaseService;
    constructor(supabaseService) {
        this.supabaseService = supabaseService;
    }
    async listStudents(query) {
        const client = this.supabaseService.getClient();
        let enrolledStudentIds = null;
        if (query.subjectId) {
            const { data: enrollments, error: enrollError } = await client
                .from('subject_enrollments')
                .select('student_id')
                .eq('subject_id', query.subjectId);
            if (enrollError) {
                throw new common_1.BadRequestException(`Erro ao buscar matrículas: ${enrollError.message}`);
            }
            enrolledStudentIds = (enrollments || []).map((e) => e.student_id);
            if (enrolledStudentIds.length === 0)
                return [];
        }
        let builder = client
            .from('users')
            .select('id, name, email, role, institution_id, class_id, created_at')
            .eq('role', 'student');
        if (query.institutionId) {
            builder = builder.eq('institution_id', query.institutionId);
        }
        if (query.classId) {
            builder = builder.eq('class_id', query.classId);
        }
        if (enrolledStudentIds) {
            builder = builder.in('id', enrolledStudentIds);
        }
        const { data, error } = await builder.order('name', { ascending: true });
        if (error) {
            throw new common_1.BadRequestException(`Erro ao listar alunos: ${error.message}`);
        }
        return data || [];
    }
    async getStudentSubmissions(studentId) {
        const client = this.supabaseService.getClient();
        const [actRes, examRes] = await Promise.all([
            client
                .from('activity_submissions')
                .select('id, activity_id, auto_score, manual_score, final_score, teacher_feedback, submitted_at, graded_at, status, activities(id, title, subject_id, total_points, deadline_date, subjects(name))')
                .eq('student_id', studentId)
                .order('submitted_at', { ascending: false }),
            client
                .from('exam_submissions')
                .select('id, exam_id, auto_score, manual_score, final_score, teacher_feedback, submitted_at, graded_at, status, exams(id, title, subject_id, total_points, deadline_date, subjects(name))')
                .eq('student_id', studentId)
                .order('submitted_at', { ascending: false }),
        ]);
        if (actRes.error || examRes.error) {
            throw new common_1.BadRequestException(`Erro ao buscar submissões do aluno: ${actRes.error?.message || examRes.error?.message}`);
        }
        return {
            activities: actRes.data || [],
            exams: examRes.data || [],
        };
    }
    async getStudentOverview(studentId) {
        const client = this.supabaseService.getClient();
        const { data: student, error: userError } = await client
            .from('users')
            .select('id, name, email, institution_id, class_id')
            .eq('id', studentId)
            .single();
        if (userError || !student) {
            throw new common_1.NotFoundException(`Aluno ${studentId} não encontrado.`);
        }
        const { data: enrollments } = await client
            .from('subject_enrollments')
            .select('subject_id')
            .eq('student_id', studentId);
        const enrolledSubjectIds = (enrollments || []).map((e) => e.subject_id);
        const [submissions, activitiesRes, examsRes] = await Promise.all([
            this.getStudentSubmissions(studentId),
            enrolledSubjectIds.length > 0
                ? client
                    .from('activities')
                    .select('id')
                    .in('subject_id', enrolledSubjectIds)
                : Promise.resolve({ data: [] }),
            enrolledSubjectIds.length > 0
                ? client
                    .from('exams')
                    .select('id')
                    .in('subject_id', enrolledSubjectIds)
                : Promise.resolve({ data: [] }),
        ]);
        const totalAssigned = (activitiesRes.data?.length || 0) + (examsRes.data?.length || 0);
        const completedIds = new Set([
            ...submissions.activities.map((s) => s.activity_id),
            ...submissions.exams.map((s) => s.exam_id),
        ]);
        const completedCount = completedIds.size;
        const pendingCount = Math.max(totalAssigned - completedCount, 0);
        const normalizedScores = [];
        let lateCount = 0;
        for (const sub of submissions.activities) {
            if (sub.status === 'late')
                lateCount++;
            const score = sub.final_score ?? sub.auto_score;
            const parent = Array.isArray(sub.activities)
                ? sub.activities[0]
                : sub.activities;
            const maxPts = Number(parent?.total_points) || 10;
            if (score !== null && score !== undefined && maxPts > 0) {
                normalizedScores.push((Number(score) / maxPts) * 10);
            }
        }
        for (const sub of submissions.exams) {
            if (sub.status === 'late')
                lateCount++;
            const score = sub.final_score ?? sub.auto_score;
            const parent = Array.isArray(sub.exams) ? sub.exams[0] : sub.exams;
            const maxPts = Number(parent?.total_points) || 10;
            if (score !== null && score !== undefined && maxPts > 0) {
                normalizedScores.push((Number(score) / maxPts) * 10);
            }
        }
        const averageScoreOn10 = normalizedScores.length > 0
            ? Math.round((normalizedScores.reduce((a, b) => a + b, 0) /
                normalizedScores.length) *
                100) / 100
            : null;
        const riskReasons = [];
        if (averageScoreOn10 !== null && averageScoreOn10 < 6) {
            riskReasons.push(`Média atual ${averageScoreOn10.toFixed(1)} / 10`);
        }
        if (pendingCount >= 3) {
            riskReasons.push(`${pendingCount} avaliações pendentes`);
        }
        if (lateCount >= 2) {
            riskReasons.push(`${lateCount} entregas em atraso`);
        }
        const riskLevel = riskReasons.length >= 2 ||
            (averageScoreOn10 !== null && averageScoreOn10 < 5)
            ? 'Alto'
            : riskReasons.length === 1
                ? 'Médio'
                : 'Baixo';
        return {
            student: {
                id: student.id,
                name: student.name,
                email: student.email,
                classId: student.class_id,
            },
            metrics: {
                enrolledSubjectsCount: enrolledSubjectIds.length,
                totalAssigned,
                completedCount,
                pendingCount,
                lateCount,
                averageScoreOn10,
                atRisk: riskLevel !== 'Baixo',
                riskLevel,
                riskReasons,
            },
        };
    }
};
exports.StudentsService = StudentsService;
exports.StudentsService = StudentsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_1.SupabaseService])
], StudentsService);
//# sourceMappingURL=students.service.js.map