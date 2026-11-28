import { Activity, Exam, Question, SchoolMember } from '../types';

// Entregas do modo demonstração. Ficam só na memória do app, no mesmo formato
// das linhas de activity_submissions/exam_submissions do Supabase, para que as
// telas de correção funcionem igual nos dois modos.

export type DemoSubmissionKind = 'activity' | 'exam';

export interface DemoSubmission {
  id: string;
  kind: DemoSubmissionKind;
  item_id: string;
  student_id: string;
  users: { name: string; email: string };
  answers: Record<string, any>;
  auto_score: number;
  final_score: number | null;
  status: 'submitted' | 'late' | 'graded';
  teacher_feedback: string | null;
  question_feedback: Record<string, any> | null;
  created_at: string;
}

export function scoreAnswers(questions: readonly Question[], answers: Record<string, any>): number {
  let total = 0;
  for (const q of questions) {
    const answer = answers[q.id];
    if (q.type === 'multiple_choice') {
      const correct = Array.isArray(q.correctAnswer) ? q.correctAnswer : [q.correctAnswer];
      const given = Array.isArray(answer) ? answer : [answer].filter(Boolean);
      if (given.length > 0 && given.length === correct.length && given.every((g) => correct.includes(g))) {
        total += q.points;
      }
    } else if (q.type === 'true_false') {
      const correct = q.correctAnswer === true || q.correctAnswer === 'true';
      if (answer === correct) total += q.points;
    }
  }
  return Math.round(total * 100) / 100;
}

function seedAnswer(q: Question, right: boolean): any {
  if (q.type === 'multiple_choice') {
    const correct = Array.isArray(q.correctAnswer) ? q.correctAnswer : [q.correctAnswer];
    if (right) return correct;
    const wrong = (q.options ?? []).find((o) => !correct.includes(o));
    return wrong ? [wrong] : correct;
  }
  if (q.type === 'true_false') {
    const correct = q.correctAnswer === true || q.correctAnswer === 'true';
    return right ? correct : !correct;
  }
  return right
    ? 'Resolvi isolando a incógnita e conferi substituindo o valor na equação.'
    : 'Não lembrei o passo a passo, tentei pelo resultado.';
}

/**
 * Entregas iniciais de outros alunos da turma, para a lista de correção do
 * professor não começar vazia. O aluno da demonstração fica de fora: as
 * atividades dele começam pendentes.
 */
export function buildSeedSubmissions(
  activities: readonly Activity[],
  exams: readonly Exam[],
  members: readonly SchoolMember[],
  demoStudentId: string,
): DemoSubmission[] {
  const students = members.filter((m) => m.role === 'student' && m.id !== demoStudentId);
  const seeds: DemoSubmission[] = [];
  const items: { kind: DemoSubmissionKind; item: Activity | Exam }[] = [
    ...activities.map((item) => ({ kind: 'activity' as const, item })),
    ...exams.map((item) => ({ kind: 'exam' as const, item })),
  ];

  items.forEach(({ kind, item }, itemIndex) => {
    const enrolled = students.filter((s) => (s.subjectIds ?? []).includes(item.subjectId ?? ''));
    const closed = kind === 'exam' && (item as Exam).status === 'Encerrada';
    enrolled.slice(0, 2).forEach((student, studentIndex) => {
      const answers: Record<string, any> = {};
      item.questions.forEach((q, qi) => {
        answers[q.id] = seedAnswer(q, (qi + studentIndex + itemIndex) % 3 !== 2);
      });
      const auto = scoreAnswers(item.questions, answers);
      seeds.push({
        id: `demo-sub-${kind}-${item.id}-${student.id}`,
        kind,
        item_id: item.id,
        student_id: student.id,
        users: { name: student.name, email: student.email },
        answers,
        auto_score: auto,
        final_score: closed ? auto : null,
        status: closed ? 'graded' : 'submitted',
        teacher_feedback: closed ? 'Bom trabalho. Revise os pontos marcados.' : null,
        question_feedback: null,
        created_at: new Date(Date.now() - (studentIndex + 1) * 3 * 60 * 60 * 1000).toISOString(),
      });
    });
  });

  return seeds;
}

export interface DemoSubmissionEntry {
  kind: DemoSubmissionKind;
  itemId: string;
  student: { id: string; name: string; email: string };
  answers: Record<string, any>;
  score: number;
  status: 'submitted' | 'late';
}

/** Grava (ou substitui) a entrega de um aluno numa atividade ou prova. */
export function upsertDemoSubmission(prev: DemoSubmission[], entry: DemoSubmissionEntry): DemoSubmission[] {
  const id = `demo-sub-${entry.kind}-${entry.itemId}-${entry.student.id}`;
  const next: DemoSubmission = {
    id,
    kind: entry.kind,
    item_id: entry.itemId,
    student_id: entry.student.id,
    users: { name: entry.student.name, email: entry.student.email },
    answers: entry.answers,
    auto_score: entry.score,
    final_score: null,
    status: entry.status,
    teacher_feedback: null,
    question_feedback: null,
    created_at: new Date().toISOString(),
  };
  return [next, ...prev.filter((s) => s.id !== id)];
}
