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
exports.TeachersService = void 0;
const common_1 = require("@nestjs/common");
const supabase_service_1 = require("../../integrations/supabase/supabase.service");
let TeachersService = class TeachersService {
    supabaseService;
    constructor(supabaseService) {
        this.supabaseService = supabaseService;
    }
    async listTeachers(institutionId) {
        const client = this.supabaseService.getClient();
        let builder = client
            .from('users')
            .select('id, name, email, institution_id, created_at')
            .eq('role', 'teacher');
        if (institutionId) {
            builder = builder.eq('institution_id', institutionId);
        }
        const { data: teachers, error } = await builder.order('name', {
            ascending: true,
        });
        if (error) {
            throw new common_1.BadRequestException(`Erro ao listar professores: ${error.message}`);
        }
        const teacherIds = (teachers || []).map((t) => t.id);
        if (teacherIds.length === 0)
            return [];
        const { data: subjects } = await client
            .from('subjects')
            .select('id, name, code, teacher_id')
            .in('teacher_id', teacherIds);
        return (teachers || []).map((teacher) => ({
            ...teacher,
            subjects: (subjects || []).filter((s) => s.teacher_id === teacher.id),
        }));
    }
    async getTeacherDashboard(teacherId) {
        const client = this.supabaseService.getClient();
        const { data: teacher, error: userError } = await client
            .from('users')
            .select('id, name, email, institution_id')
            .eq('id', teacherId)
            .single();
        if (userError || !teacher) {
            throw new common_1.NotFoundException(`Professor ${teacherId} não encontrado.`);
        }
        const [subjectsRes, activitiesRes, examsRes] = await Promise.all([
            client
                .from('subjects')
                .select('id, name, code, class_id')
                .eq('teacher_id', teacherId),
            client
                .from('activities')
                .select('id, title, subject_id, total_points, activity_submissions(id, student_id, status, final_score, auto_score, submitted_at)')
                .eq('teacher_id', teacherId),
            client
                .from('exams')
                .select('id, title, subject_id, total_points, exam_submissions(id, student_id, status, final_score, auto_score, submitted_at)')
                .eq('teacher_id', teacherId),
        ]);
        const subjects = subjectsRes.data || [];
        const subjectIds = subjects.map((s) => s.id);
        const { data: enrollments } = subjectIds.length > 0
            ? await client
                .from('subject_enrollments')
                .select('subject_id, student_id')
                .in('subject_id', subjectIds)
            : { data: [] };
        let totalSubmissions = 0;
        let pendingGradingCount = 0;
        const pendingGradingQueue = [];
        for (const act of (activitiesRes.data || [])) {
            const subs = Array.isArray(act.activity_submissions)
                ? act.activity_submissions
                : [];
            totalSubmissions += subs.length;
            for (const s of subs) {
                if (s.status !== 'graded') {
                    pendingGradingCount++;
                    pendingGradingQueue.push({
                        submissionId: s.id,
                        evaluationId: act.id,
                        title: act.title,
                        kind: 'activity',
                        studentId: s.student_id,
                        status: s.status,
                        submittedAt: s.submitted_at,
                    });
                }
            }
        }
        for (const exam of (examsRes.data || [])) {
            const subs = Array.isArray(exam.exam_submissions)
                ? exam.exam_submissions
                : [];
            totalSubmissions += subs.length;
            for (const s of subs) {
                if (s.status !== 'graded') {
                    pendingGradingCount++;
                    pendingGradingQueue.push({
                        submissionId: s.id,
                        evaluationId: exam.id,
                        title: exam.title,
                        kind: 'exam',
                        studentId: s.student_id,
                        status: s.status,
                        submittedAt: s.submitted_at,
                    });
                }
            }
        }
        const subjectMetrics = subjects.map((sub) => {
            const enrolledCount = (enrollments || []).filter((e) => e.subject_id === sub.id).length;
            const subActs = (activitiesRes.data || []).filter((a) => a.subject_id === sub.id);
            const subExams = (examsRes.data || []).filter((e) => e.subject_id === sub.id);
            const expectedTotal = enrolledCount * (subActs.length + subExams.length);
            const actualSubCount = subActs.reduce((acc, a) => acc + (a.activity_submissions?.length || 0), 0) +
                subExams.reduce((acc, e) => acc + (e.exam_submissions?.length || 0), 0);
            const completionRatePct = expectedTotal > 0
                ? Math.min(Math.round((actualSubCount / expectedTotal) * 100), 100)
                : 0;
            return {
                subjectId: sub.id,
                name: sub.name,
                code: sub.code,
                enrolledStudents: enrolledCount,
                evaluationsCount: subActs.length + subExams.length,
                submissionsCount: actualSubCount,
                completionRatePct,
            };
        });
        return {
            teacher,
            summary: {
                subjectsCount: subjects.length,
                activitiesCount: activitiesRes.data?.length || 0,
                examsCount: examsRes.data?.length || 0,
                totalSubmissions,
                pendingGradingCount,
            },
            subjectMetrics,
            pendingGradingQueue,
        };
    }
};
exports.TeachersService = TeachersService;
exports.TeachersService = TeachersService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_1.SupabaseService])
], TeachersService);
//# sourceMappingURL=teachers.service.js.map