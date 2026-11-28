import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { SupabaseService } from '../../integrations/supabase/supabase.service';

@Injectable()
export class TeachersService {
  constructor(private readonly supabaseService: SupabaseService) {}

  async listTeachers(institutionId?: string) {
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
      throw new BadRequestException(
        `Erro ao listar professores: ${error.message}`,
      );
    }

    const teacherIds = (teachers || []).map((t: any) => t.id);
    if (teacherIds.length === 0) return [];

    const { data: subjects } = await client
      .from('subjects')
      .select('id, name, code, teacher_id')
      .in('teacher_id', teacherIds);

    return (teachers || []).map((teacher: any) => ({
      ...teacher,
      subjects: (subjects || []).filter(
        (s: any) => s.teacher_id === teacher.id,
      ),
    }));
  }

  async getTeacherDashboard(teacherId: string) {
    const client = this.supabaseService.getClient();

    const { data: teacher, error: userError } = await client
      .from('users')
      .select('id, name, email, institution_id')
      .eq('id', teacherId)
      .single();

    if (userError || !teacher) {
      throw new NotFoundException(`Professor ${teacherId} não encontrado.`);
    }

    const [subjectsRes, activitiesRes, examsRes] = await Promise.all([
      client
        .from('subjects')
        .select('id, name, code, class_id')
        .eq('teacher_id', teacherId),
      client
        .from('activities')
        .select(
          'id, title, subject_id, total_points, activity_submissions(id, student_id, status, final_score, auto_score, submitted_at)',
        )
        .eq('teacher_id', teacherId),
      client
        .from('exams')
        .select(
          'id, title, subject_id, total_points, exam_submissions(id, student_id, status, final_score, auto_score, submitted_at)',
        )
        .eq('teacher_id', teacherId),
    ]);

    const subjects = subjectsRes.data || [];
    const subjectIds = subjects.map((s: any) => s.id);

    const { data: enrollments } =
      subjectIds.length > 0
        ? await client
            .from('subject_enrollments')
            .select('subject_id, student_id')
            .in('subject_id', subjectIds)
        : { data: [] as any[] };

    let totalSubmissions = 0;
    let pendingGradingCount = 0;
    const pendingGradingQueue: Array<{
      submissionId: string;
      evaluationId: string;
      title: string;
      kind: 'activity' | 'exam';
      studentId: string;
      status: string;
      submittedAt: string;
    }> = [];

    for (const act of (activitiesRes.data || []) as any[]) {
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

    for (const exam of (examsRes.data || []) as any[]) {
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

    const subjectMetrics = subjects.map((sub: any) => {
      const enrolledCount = (enrollments || []).filter(
        (e: any) => e.subject_id === sub.id,
      ).length;
      const subActs = (activitiesRes.data || []).filter(
        (a: any) => a.subject_id === sub.id,
      );
      const subExams = (examsRes.data || []).filter(
        (e: any) => e.subject_id === sub.id,
      );
      const expectedTotal = enrolledCount * (subActs.length + subExams.length);
      const actualSubCount =
        subActs.reduce(
          (acc: number, a: any) =>
            acc + (a.activity_submissions?.length || 0),
          0,
        ) +
        subExams.reduce(
          (acc: number, e: any) => acc + (e.exam_submissions?.length || 0),
          0,
        );

      const completionRatePct =
        expectedTotal > 0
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
}
