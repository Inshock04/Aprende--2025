import {
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

export interface QuestionPayload {
  id: string;
  text: string;
  type: 'multiple_choice' | 'true_false' | 'essay' | string;
  options?: string[];
  correctAnswer?: any;
  points: number;
}

export interface EvaluationDataset {
  evaluationId: string;
  kind: 'activity' | 'exam';
  title: string;
  subjectName: string;
  studentId?: string;
  studentName?: string;
  questions: QuestionPayload[];
  answers: Record<string, any>;
  score?: number | null;
  submittedAt?: string;
}

@Injectable()
export class SupabaseService {
  private readonly logger = new Logger(SupabaseService.name);
  private client: SupabaseClient | null = null;

  constructor(private readonly configService: ConfigService) {
    const url = this.configService.get<string>('app.supabaseUrl')?.trim();
    const key = this.configService
      .get<string>('app.supabaseServiceRoleKey')
      ?.trim();

    const isValidUrl =
      Boolean(url) &&
      url !== 'sua_supabase_url_aqui' &&
      (url!.startsWith('http://') || url!.startsWith('https://'));
    const isValidKey =
      Boolean(key) && key !== 'sua_service_role_key_aqui';

    if (isValidUrl && isValidKey) {
      this.client = createClient(url!, key!, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      });
      this.logger.log('Cliente Supabase inicializado no backend.');
    } else {
      this.logger.warn(
        'SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY não configurados. O Modo Payload Direto continua funcionando normalmente.',
      );
    }
  }

  isConfigured(): boolean {
    return this.client !== null;
  }

  getClient(): SupabaseClient {
    if (!this.client) {
      throw new ServiceUnavailableException(
        'Supabase não está configurado no backend. Preencha SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY em backend/.env ou envie os dados diretamente no payload.',
      );
    }
    return this.client;
  }

  async getSubmissionWithQuestions(
    submissionId: string,
    kind: 'activity' | 'exam',
  ): Promise<EvaluationDataset> {
    const client = this.getClient();
    const table =
      kind === 'exam' ? 'exam_submissions' : 'activity_submissions';
    const parentTable = kind === 'exam' ? 'exams' : 'activities';

    const { data, error } = await client
      .from(table)
      .select(
        `id, student_id, answers, final_score, auto_score, submitted_at, users(name, email), ${parentTable}(id, title, questions, subjects(name))`,
      )
      .eq('id', submissionId)
      .single();

    if (error || !data) {
      throw new NotFoundException(
        `Submissão ${submissionId} (${kind}) não encontrada no Supabase.`,
      );
    }

    const row = data as Record<string, any>;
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
      answers:
        row.answers && typeof row.answers === 'object' ? row.answers : {},
      score: row.final_score ?? row.auto_score ?? null,
      submittedAt: row.submitted_at,
    };
  }

  async getStudentSubmissionsHistory(
    studentId: string,
    subjectId?: string,
  ): Promise<{ studentName: string; evaluations: EvaluationDataset[] }> {
    const client = this.getClient();

    const { data: userRow } = await client
      .from('users')
      .select('name')
      .eq('id', studentId)
      .single();

    const [actRes, examRes] = await Promise.all([
      client
        .from('activity_submissions')
        .select(
          'id, answers, final_score, auto_score, submitted_at, activities(id, title, subject_id, questions, subjects(name))',
        )
        .eq('student_id', studentId),
      client
        .from('exam_submissions')
        .select(
          'id, answers, final_score, auto_score, submitted_at, exams(id, title, subject_id, questions, subjects(name))',
        )
        .eq('student_id', studentId),
    ]);

    const evaluations: EvaluationDataset[] = [];

    for (const row of (actRes.data || []) as Record<string, any>[]) {
      const activity = Array.isArray(row.activities)
        ? row.activities[0]
        : row.activities;
      if (!activity) continue;
      if (subjectId && activity.subject_id !== subjectId) continue;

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

    for (const row of (examRes.data || []) as Record<string, any>[]) {
      const exam = Array.isArray(row.exams) ? row.exams[0] : row.exams;
      if (!exam) continue;
      if (subjectId && exam.subject_id !== subjectId) continue;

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
      throw new NotFoundException(
        `Nenhuma submissão encontrada para o aluno ${studentId}.`,
      );
    }

    return {
      studentName: userRow?.name || 'Aluno',
      evaluations,
    };
  }

  async getClassSubmissionsSummary(
    subjectId: string,
  ): Promise<{ subjectName: string; evaluations: EvaluationDataset[] }> {
    const client = this.getClient();

    const { data: subjectRow } = await client
      .from('subjects')
      .select('name')
      .eq('id', subjectId)
      .single();

    const [activitiesRes, examsRes] = await Promise.all([
      client
        .from('activities')
        .select(
          'id, title, questions, activity_submissions(id, student_id, answers, final_score, auto_score, submitted_at, users(name))',
        )
        .eq('subject_id', subjectId),
      client
        .from('exams')
        .select(
          'id, title, questions, exam_submissions(id, student_id, answers, final_score, auto_score, submitted_at, users(name))',
        )
        .eq('subject_id', subjectId),
    ]);

    const subjectName = subjectRow?.name || 'Disciplina';
    const evaluations: EvaluationDataset[] = [];

    for (const act of (activitiesRes.data || []) as Record<string, any>[]) {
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

    for (const exam of (examsRes.data || []) as Record<string, any>[]) {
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
      throw new NotFoundException(
        `Nenhuma submissão encontrada para a disciplina ${subjectId}.`,
      );
    }

    return {
      subjectName,
      evaluations,
    };
  }
}
