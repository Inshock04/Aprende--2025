import {
  Activity,
  AuthUser,
  CalendarEvent,
  Exam,
  SchoolMember,
  Subject,
} from '../types';
import {
  AulaChamada,
  DiarioClasseState,
  Disciplina,
  FrequenciaRegistro,
  PlanoAvaliacaoItem,
  PlanoAvaliativoConfig,
  SituacaoFinalAluno,
} from '../types/diarioClasse';
import {
  calcularFrequenciaAluno,
  calcularNotasAluno,
  formatarDataCompleta,
} from './diarioClasseCalc';
import { criarEstadoInicialDiario } from '../data/diarioClasseMock';
import { formatDate } from './dateUtils';

export const DIARIO_STORAGE_KEY = 'aprende_diario_classe_v4';

export interface StudentAssessmentGrade {
  id: string;
  sigla: string;
  nome: string;
  nota: number | null;
  valorMaximo: number;
  dataPrevista?: string;
  origem: 'diario' | 'prova' | 'atividade';
}

export interface StudentSubjectAcademicRecord {
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  teacherName: string;
  mediaParcial: number | null;
  mediaFinal: number | null;
  notaMinimaAprovacao: number;
  situacaoFinal: SituacaoFinalAluno;
  avaliacoes: StudentAssessmentGrade[];
  totalAulasLancadas: number;
  totalPresencas: number;
  totalFaltas: number;
  totalFaltasJustificadas: number;
  percentualFrequencia: number;
  emRiscoLDB: boolean;
  proximoLimite: boolean;
  cargaHoraria?: number;
  origemDados: 'diario' | 'plataforma';
}

export interface StudentTaskAlert {
  id: string;
  severity: 'critico' | 'atencao' | 'info';
  category: 'atividade' | 'prova' | 'ocorrencia' | 'frequencia' | 'calendario';
  title: string;
  description: string;
  badgeText: string;
  dateLabel?: string;
  actionType?: 'activity' | 'exam' | 'calendar' | 'activities';
  actionTargetId?: string;
  actionLabel?: string;
}

export interface StudentUpcomingExamItem {
  id: string;
  title: string;
  subject: string;
  dateIso: string;
  startDateIso?: string;
  deadlineDateIso?: string;
  durationMinutes?: string;
  weight?: string;
  questionsCount?: number;
  statusLabel: string;
  source: 'plataforma' | 'calendario' | 'plano';
  canStartNow: boolean;
  examId?: string;
}

export interface StudentDashboardData {
  pendingActivities: Activity[];
  overdueActivitiesCount: number;
  urgentActivitiesCount: number;
  taskAlerts: StudentTaskAlert[];
  subjectRecords: StudentSubjectAcademicRecord[];
  overallAverage: number | null;
  overallFrequencyPercent: number;
  totalFaltas: number;
  totalFaltasJustificadas: number;
  totalAulasLancadas: number;
  subjectsAtAttendanceRisk: number;
  upcomingExams: StudentUpcomingExamItem[];
}

export interface BuildStudentDashboardInput {
  currentUser?: AuthUser | null;
  activities: Activity[];
  exams: Exam[];
  subjects: Subject[];
  schoolMembers: SchoolMember[];
  calendarEvents: CalendarEvent[];
  diarioState: DiarioClasseState | null;
  now?: Date;
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function extractBaseSubjectName(value: string): string {
  const beforeDash = value.split(/[—–-]/)[0] ?? value;
  return normalizeText(beforeDash);
}

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDateSafe(dateValue?: string): Date | null {
  if (!dateValue) return null;
  const parsed = new Date(dateValue);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Carrega o estado salvo do Diário de Classe no localStorage ou retorna o seed em modo demo.
 */
export function loadDiarioStateForStudent(isDemoMode: boolean): DiarioClasseState | null {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(DIARIO_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DiarioClasseState;
        if (
          parsed &&
          Array.isArray(parsed.disciplinas) &&
          Array.isArray(parsed.alunos) &&
          Array.isArray(parsed.planoItens)
        ) {
          return parsed;
        }
      }
    } catch {
      // ignora erro de leitura/parse no localStorage
    }
  }

  return isDemoMode ? criarEstadoInicialDiario() : null;
}

function findMatchingDiarioDisciplina(
  subject: Pick<Subject, 'id' | 'name' | 'code'>,
  disciplinas: Disciplina[],
): Disciplina | null {
  if (disciplinas.length === 0) return null;

  const preferidas = disciplinas.filter((d) => d.anoSemestre === '2026 / 1º Semestre');
  const pool = preferidas.length > 0 ? preferidas : disciplinas;

  const baseTarget = extractBaseSubjectName(subject.name);
  const fullTarget = normalizeText(subject.name);

  const exact = pool.find(
    (d) =>
      normalizeText(d.nome) === baseTarget ||
      normalizeText(d.labelCompleto) === fullTarget ||
      normalizeText(d.turmaCodigo) === normalizeText(subject.code),
  );
  if (exact) return exact;

  const partial = pool.find((d) => {
    const discBase = normalizeText(d.nome);
    return baseTarget.includes(discBase) || discBase.includes(baseTarget);
  });
  if (partial) return partial;

  return null;
}

function findDiarioAluno(
  disciplinaId: string,
  diarioState: DiarioClasseState,
  currentUser: AuthUser | null | undefined,
  isDemoMode: boolean,
) {
  const alunosDisc = diarioState.alunos
    .filter((a) => a.disciplinaId === disciplinaId && a.ativo)
    .sort((a, b) => a.numeroChamada - b.numeroChamada);

  if (alunosDisc.length === 0) return null;

  if (currentUser?.name) {
    const userNorm = normalizeText(currentUser.name);
    const byName = alunosDisc.find((a) => {
      const alunoNorm = normalizeText(a.nomeCompleto);
      return alunoNorm === userNorm || alunoNorm.includes(userNorm) || userNorm.includes(alunoNorm);
    });
    if (byName) return byName;
  }

  if (isDemoMode) {
    const demoCandidates = [3, 6, 11, 2, 0];
    const seedIdx = demoCandidates[hashString(`${currentUser?.id ?? 'demo'}-${disciplinaId}`) % demoCandidates.length];
    return alunosDisc[seedIdx] ?? alunosDisc[0];
  }

  return null;
}

function getDefaultPlanoConfig(disciplinaId: string): PlanoAvaliativoConfig {
  return {
    id: `plano-${disciplinaId}-SEMESTRE`,
    disciplinaId,
    periodo: 'SEMESTRE',
    regraCalculo: 'media_ponderada',
    criterioTextoLivre: '',
    regraP3: 'substitui_menor_p1_p2',
    permitirP3Aprovados: false,
    limitarPosExameMediaCorte: false,
    notaMinimaAprovacao: 6.0,
  };
}

function resolveDiarioPeriodoAndAulas(
  disciplinaId: string,
  diarioState: DiarioClasseState,
): { aulas: AulaChamada[]; config: PlanoAvaliativoConfig; itens: PlanoAvaliacaoItem[] } {
  const aulas = diarioState.aulasChamada
    .filter((a) => a.disciplinaId === disciplinaId)
    .sort((a, b) => (a.data !== b.data ? a.data.localeCompare(b.data) : a.numeroAula - b.numeroAula));

  const config =
    diarioState.planosConfig.find(
      (c) => c.disciplinaId === disciplinaId && c.periodo === 'SEMESTRE',
    ) ??
    diarioState.planosConfig.find((c) => c.disciplinaId === disciplinaId) ??
    getDefaultPlanoConfig(disciplinaId);

  const itens = diarioState.planoItens
    .filter((i) => i.disciplinaId === disciplinaId && i.periodo === config.periodo)
    .sort((a, b) => a.ordem - b.ordem);

  return { aulas, config, itens };
}

function buildPlatformGradesForSubject(
  subjectId: string,
  exams: Exam[],
  activities: Activity[],
): StudentAssessmentGrade[] {
  const grades: StudentAssessmentGrade[] = [];

  exams.forEach((exam) => {
    if (exam.subjectId !== subjectId) return;
    if (exam.grade !== undefined && exam.grade !== null && exam.grade !== '') {
      const parsed = Number(String(exam.grade).replace(',', '.'));
      if (!Number.isNaN(parsed)) {
        const totalPts =
          exam.questions && exam.questions.length > 0
            ? exam.questions.reduce((acc, q) => acc + (q.points || 0), 0) || 10
            : 10;
        const normalizedTo10 = totalPts > 0 && totalPts !== 10 ? Math.round((parsed / totalPts) * 100) / 10 : parsed;
        grades.push({
          id: `exam-${exam.id}`,
          sigla: 'Prova',
          nome: exam.title,
          nota: Math.min(10, Math.max(0, normalizedTo10)),
          valorMaximo: 10,
          dataPrevista: exam.deadlineDate ? exam.deadlineDate.slice(0, 10) : undefined,
          origem: 'prova',
        });
      }
    }
  });

  activities.forEach((act) => {
    if (act.subjectId !== subjectId) return;
    if (typeof act.score === 'number' && !Number.isNaN(act.score)) {
      const maxPts = act.totalPoints > 0 ? act.totalPoints : 10;
      const normalizedTo10 = maxPts !== 10 ? Math.round((act.score / maxPts) * 100) / 10 : act.score;
      grades.push({
        id: `act-${act.id}`,
        sigla: 'Ativ.',
        nome: act.title,
        nota: Math.min(10, Math.max(0, normalizedTo10)),
        valorMaximo: 10,
        dataPrevista: act.deadlineDate ? act.deadlineDate.slice(0, 10) : undefined,
        origem: 'atividade',
      });
    }
  });

  return grades;
}

/**
 * Consolida atividades pendentes, alertas de tarefas, faltas, notas e próximas provas para a Central do Aluno.
 */
export function buildStudentDashboardData({
  currentUser,
  activities,
  exams,
  subjects,
  schoolMembers,
  calendarEvents,
  diarioState,
  now = new Date(),
}: BuildStudentDashboardInput): StudentDashboardData {
  const isDemoMode = !currentUser?.institutionId;
  const todayIso = toLocalIsoDate(now);
  const studentMember = schoolMembers.find((m) => m.id === currentUser?.id);

  // 1. Atividades Pendentes ordenadas por prazo
  const pendingActivities = activities
    .filter((a) => a.status !== 'Concluída')
    .sort((a, b) => {
      const da = parseDateSafe(a.deadlineDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
      const db = parseDateSafe(b.deadlineDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
      return da - db;
    });

  let overdueActivitiesCount = 0;
  let urgentActivitiesCount = 0;

  pendingActivities.forEach((act) => {
    const deadline = parseDateSafe(act.deadlineDate);
    if (!deadline) return;
    const diffMs = deadline.getTime() - now.getTime();
    if (diffMs < 0) {
      overdueActivitiesCount += 1;
    } else if (diffMs <= 48 * 60 * 60 * 1000) {
      urgentActivitiesCount += 1;
    }
  });

  // 2. Faltas e Notas por Disciplina
  const frequenciaMap = new Map<string, FrequenciaRegistro>();
  if (diarioState) {
    diarioState.frequenciaRegistros.forEach((reg) => {
      frequenciaMap.set(`${reg.aulaChamadaId}::${reg.alunoId}`, reg);
    });
  }

  const effectiveSubjects: Array<{
    id: string;
    name: string;
    code: string;
    teacherName: string;
    diarioDisciplina?: Disciplina;
  }> = subjects.map((sub) => ({
    id: sub.id,
    name: sub.name,
    code: sub.code,
    teacherName: sub.teacherName,
    diarioDisciplina: diarioState ? findMatchingDiarioDisciplina(sub, diarioState.disciplinas) ?? undefined : undefined,
  }));

  if (effectiveSubjects.length === 0 && diarioState && currentUser?.name) {
    const userNorm = normalizeText(currentUser.name);
    const seenDisc = new Set<string>();
    diarioState.alunos.forEach((al) => {
      if (!al.ativo) return;
      const alNorm = normalizeText(al.nomeCompleto);
      if (alNorm === userNorm || alNorm.includes(userNorm) || userNorm.includes(alNorm)) {
        const disc = diarioState.disciplinas.find(
          (d) => d.id === al.disciplinaId && d.anoSemestre === '2026 / 1º Semestre',
        ) ?? diarioState.disciplinas.find((d) => d.id === al.disciplinaId);
        if (disc && !seenDisc.has(disc.id)) {
          seenDisc.add(disc.id);
          effectiveSubjects.push({
            id: disc.id,
            name: disc.labelCompleto,
            code: disc.turmaCodigo,
            teacherName: disc.professorNome,
            diarioDisciplina: disc,
          });
        }
      }
    });
  }

  const matchedDiarioDiscIds = new Set<string>();
  const subjectRecords: StudentSubjectAcademicRecord[] = effectiveSubjects.map((sub) => {
    const platformGrades = buildPlatformGradesForSubject(sub.id, exams, activities);
    const diarioDisc = sub.diarioDisciplina;
    const diarioAluno =
      diarioState && diarioDisc
        ? findDiarioAluno(diarioDisc.id, diarioState, currentUser, isDemoMode)
        : null;

    if (diarioState && diarioDisc && diarioAluno) {
      matchedDiarioDiscIds.add(diarioDisc.id);
      const { aulas, config, itens } = resolveDiarioPeriodoAndAulas(diarioDisc.id, diarioState);
      const resumoFreq = calcularFrequenciaAluno(diarioAluno.id, aulas, frequenciaMap);

      const notasMap = new Map<string, number | null>();
      itens.forEach((item) => {
        const reg = diarioState.notasAluno.find(
          (n) => n.avaliacaoItemId === item.id && n.alunoId === diarioAluno.id,
        );
        notasMap.set(item.id, reg?.nota ?? null);
      });

      const p3Reg = diarioState.notasSubstitutiva.find(
        (s) =>
          s.disciplinaId === diarioDisc.id &&
          s.periodo === config.periodo &&
          s.alunoId === diarioAluno.id,
      );
      const notaP3 = p3Reg?.nota ?? null;

      const resumoNotas = calcularNotasAluno(itens, notasMap, notaP3, config, resumoFreq);

      const avaliacoes: StudentAssessmentGrade[] = itens.map((item) => ({
        id: item.id,
        sigla: item.sigla,
        nome: item.nomeDescricao,
        nota: notasMap.get(item.id) ?? null,
        valorMaximo: item.valorMaximo,
        dataPrevista: item.dataPrevista,
        origem: 'diario',
      }));

      if (notaP3 !== null) {
        avaliacoes.push({
          id: `p3-${diarioDisc.id}`,
          sigla: 'P3',
          nome: config.regraP3 === 'exame_final' ? 'Exame Final (P3)' : 'Prova Substitutiva (P3)',
          nota: notaP3,
          valorMaximo: 10,
          origem: 'diario',
        });
      }

      platformGrades.forEach((pg) => {
        if (!avaliacoes.some((a) => normalizeText(a.nome) === normalizeText(pg.nome))) {
          avaliacoes.push(pg);
        }
      });

      return {
        subjectId: sub.id,
        subjectName: sub.name,
        subjectCode: sub.code,
        teacherName: sub.teacherName,
        mediaParcial: resumoNotas.mediaParcial,
        mediaFinal: resumoNotas.mediaFinal,
        notaMinimaAprovacao: config.notaMinimaAprovacao,
        situacaoFinal: resumoNotas.situacaoFinal,
        avaliacoes,
        totalAulasLancadas: resumoFreq.totalAulasLancadas,
        totalPresencas: resumoFreq.totalPresencas,
        totalFaltas: resumoFreq.totalFaltas,
        totalFaltasJustificadas: resumoFreq.totalFaltasJustificadas,
        percentualFrequencia: resumoFreq.percentualFrequencia,
        emRiscoLDB: resumoFreq.emRiscoLDB,
        proximoLimite: resumoFreq.proximoLimite,
        cargaHoraria: diarioDisc.cargaHoraria,
        origemDados: 'diario',
      };
    }

    // Fallback para dados da plataforma (e demo determinístico apenas se isDemoMode)
    let mediaFinal: number | null = null;
    if (platformGrades.length > 0) {
      const valid = platformGrades.filter((g) => g.nota !== null);
      if (valid.length > 0) {
        const sum = valid.reduce((acc, g) => acc + (g.nota ?? 0), 0);
        mediaFinal = Math.round((sum / valid.length) * 10) / 10;
      }
    } else if (isDemoMode && studentMember?.difficultSubjects) {
      const diffSub = studentMember.difficultSubjects.find((ds) => ds.subjectId === sub.id);
      if (diffSub) {
        mediaFinal = diffSub.averageGrade;
      }
    }

    let totalAulasLancadas = 0;
    let totalFaltas = 0;
    let totalFaltasJustificadas = 0;
    let totalPresencas = 0;
    let percentualFrequencia = 100;

    if (isDemoMode) {
      const h = hashString(`${currentUser?.id ?? 'student-1'}-${sub.id}`);
      totalAulasLancadas = 24;
      totalFaltas = 1 + (h % 4);
      totalFaltasJustificadas = h % 2;
      totalPresencas = Math.max(0, totalAulasLancadas - totalFaltas - totalFaltasJustificadas);
      percentualFrequencia = Number(
        (((totalAulasLancadas - totalFaltas) / totalAulasLancadas) * 100).toFixed(1),
      );
    }

    const emRiscoLDB = totalAulasLancadas > 0 && percentualFrequencia < 75;
    const proximoLimite = totalAulasLancadas > 0 && percentualFrequencia >= 75 && percentualFrequencia < 80;
    const notaMinima = 6.0;

    let situacaoFinal: SituacaoFinalAluno = 'PENDENTE';
    if (emRiscoLDB) situacaoFinal = 'REPROVADO_FALTA';
    else if (mediaFinal !== null) {
      situacaoFinal = mediaFinal >= notaMinima ? 'APROVADO' : 'EM_EXAME_P3';
    }

    return {
      subjectId: sub.id,
      subjectName: sub.name,
      subjectCode: sub.code,
      teacherName: sub.teacherName,
      mediaParcial: mediaFinal,
      mediaFinal,
      notaMinimaAprovacao: notaMinima,
      situacaoFinal,
      avaliacoes: platformGrades,
      totalAulasLancadas,
      totalPresencas,
      totalFaltas,
      totalFaltasJustificadas,
      percentualFrequencia,
      emRiscoLDB,
      proximoLimite,
      origemDados: 'plataforma',
    };
  });

  const subjectsWithGrade = subjectRecords.filter((r) => r.mediaFinal !== null);
  const overallAverage =
    subjectsWithGrade.length > 0
      ? Math.round(
          (subjectsWithGrade.reduce((acc, r) => acc + (r.mediaFinal ?? 0), 0) /
            subjectsWithGrade.length) *
            10,
        ) / 10
      : null;

  const totalAulasLancadas = subjectRecords.reduce((acc, r) => acc + r.totalAulasLancadas, 0);
  const totalFaltas = subjectRecords.reduce((acc, r) => acc + r.totalFaltas, 0);
  const totalFaltasJustificadas = subjectRecords.reduce(
    (acc, r) => acc + r.totalFaltasJustificadas,
    0,
  );
  const overallFrequencyPercent =
    totalAulasLancadas === 0
      ? 100
      : Number((((totalAulasLancadas - totalFaltas) / totalAulasLancadas) * 100).toFixed(1));
  const subjectsAtAttendanceRisk = subjectRecords.filter(
    (r) => r.emRiscoLDB || r.proximoLimite,
  ).length;

  // 3. Próximas Provas (Plataforma + Calendário + Plano Avaliativo futuro)
  const upcomingExams: StudentUpcomingExamItem[] = [];

  exams.forEach((exam) => {
    if (exam.status === 'Concluída' || exam.status === 'Encerrada') return;
    const deadline = parseDateSafe(exam.deadlineDate);
    if (deadline && deadline.getTime() < now.getTime() && exam.status !== 'Disponível') return;

    const start = parseDateSafe(exam.startDate);
    const canStartNow =
      exam.status === 'Disponível' && (!start || start.getTime() <= now.getTime());

    upcomingExams.push({
      id: `exam-plat-${exam.id}`,
      examId: exam.id,
      title: exam.title,
      subject: exam.subject,
      dateIso: exam.startDate || exam.deadlineDate,
      startDateIso: exam.startDate,
      deadlineDateIso: exam.deadlineDate,
      durationMinutes: exam.duration,
      weight: exam.weight,
      questionsCount: exam.questionsCount || exam.questions?.length,
      statusLabel: canStartNow ? 'Disponível agora' : 'Agendada',
      source: 'plataforma',
      canStartNow,
    });
  });

  calendarEvents.forEach((ev) => {
    if (ev.type !== 'exam' || ev.date < todayIso) return;
    upcomingExams.push({
      id: `exam-cal-${ev.id}`,
      title: ev.tag || 'Avaliação no Calendário',
      subject: ev.observation,
      dateIso: `${ev.date}T08:00:00`,
      statusLabel: ev.tag || 'Calendário',
      source: 'calendario',
      canStartNow: false,
    });
  });

  if (diarioState) {
    matchedDiarioDiscIds.forEach((discId) => {
      const disc = diarioState.disciplinas.find((d) => d.id === discId);
      const { itens } = resolveDiarioPeriodoAndAulas(discId, diarioState);
      itens.forEach((item) => {
        if (item.dataPrevista < todayIso) return;
        const siglaUpper = item.sigla.toUpperCase();
        const nomeLower = normalizeText(item.nomeDescricao);
        const isExamItem =
          siglaUpper.startsWith('P') ||
          nomeLower.includes('prova') ||
          nomeLower.includes('exame') ||
          nomeLower.includes('avaliacao');
        if (!isExamItem) return;

        upcomingExams.push({
          id: `exam-plan-${item.id}`,
          title: `${item.sigla} — ${item.nomeDescricao}`,
          subject: disc?.labelCompleto ?? 'Disciplina',
          dateIso: `${item.dataPrevista}T08:00:00`,
          statusLabel: 'Plano Avaliativo',
          source: 'plano',
          canStartNow: false,
        });
      });
    });
  }

  upcomingExams.sort((a, b) => {
    const da = parseDateSafe(a.dateIso)?.getTime() ?? Number.MAX_SAFE_INTEGER;
    const db = parseDateSafe(b.dateIso)?.getTime() ?? Number.MAX_SAFE_INTEGER;
    return da - db;
  });

  // 4. Alertas de Tarefas
  const taskAlerts: StudentTaskAlert[] = [];

  pendingActivities.forEach((act) => {
    const deadline = parseDateSafe(act.deadlineDate);
    if (!deadline) return;
    const diffHours = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (diffHours < 0) {
      taskAlerts.push({
        id: `alert-act-late-${act.id}`,
        severity: 'critico',
        category: 'atividade',
        title: `Entrega atrasada: ${act.title}`,
        description: `${act.subject} — prazo encerrado em ${formatDate(act.deadlineDate)}.`,
        badgeText: 'Em atraso',
        dateLabel: formatDate(act.deadlineDate),
        actionType: 'activity',
        actionTargetId: act.id,
        actionLabel: 'Abrir tarefa',
      });
    } else if (diffHours <= 48) {
      taskAlerts.push({
        id: `alert-act-urgent-${act.id}`,
        severity: 'atencao',
        category: 'atividade',
        title: `Prazo crítico: ${act.title}`,
        description: `${act.subject} — entrega até ${formatDate(act.deadlineDate)}.`,
        badgeText: diffHours <= 24 ? 'Vence hoje/amanhã' : 'Prazo < 48h',
        dateLabel: formatDate(act.deadlineDate),
        actionType: 'activity',
        actionTargetId: act.id,
        actionLabel: 'Responder agora',
      });
    }
  });

  // Se houver poucos alertas críticos/atenção de prazo, adiciona até 2 lembretes próximos (48h..120h)
  pendingActivities
    .filter((act) => {
      const deadline = parseDateSafe(act.deadlineDate);
      if (!deadline) return false;
      const diffHours = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60);
      return diffHours > 48 && diffHours <= 120;
    })
    .slice(0, 2)
    .forEach((act) => {
      taskAlerts.push({
        id: `alert-act-soon-${act.id}`,
        severity: 'info',
        category: 'atividade',
        title: `Entrega próxima: ${act.title}`,
        description: `${act.subject} — prazo final em ${formatDate(act.deadlineDate)}.`,
        badgeText: 'Entrega próxima',
        dateLabel: formatDate(act.deadlineDate),
        actionType: 'activity',
        actionTargetId: act.id,
        actionLabel: 'Ver tarefa',
      });
    });

  exams.forEach((exam) => {
    if (exam.status !== 'Disponível') return;
    const deadline = parseDateSafe(exam.deadlineDate);
    if (!deadline) return;
    const diffHours = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60);
    if (diffHours >= 0 && diffHours <= 72) {
      taskAlerts.push({
        id: `alert-exam-${exam.id}`,
        severity: 'atencao',
        category: 'prova',
        title: `Prova disponível: ${exam.title}`,
        description: `${exam.subject} — janela fecha em ${formatDate(exam.deadlineDate)}.`,
        badgeText: 'Prova aberta',
        dateLabel: formatDate(exam.deadlineDate),
        actionType: 'exam',
        actionTargetId: exam.id,
        actionLabel: 'Iniciar prova',
      });
    }
  });

  if (studentMember?.calls) {
    studentMember.calls
      .filter((c) => c.status === 'ativo')
      .forEach((call) => {
        taskAlerts.push({
          id: `alert-call-${call.id}`,
          severity: call.negativePoints >= 3 ? 'critico' : 'atencao',
          category: 'ocorrencia',
          title: call.title,
          description: `${call.subjectName} (${call.teacherName}) — ${call.description}`,
          badgeText: 'Alerta do professor',
          dateLabel: formatarDataCompleta(call.date),
        });
      });
  }

  subjectRecords.forEach((rec) => {
    if (rec.emRiscoLDB) {
      taskAlerts.push({
        id: `alert-freq-risk-${rec.subjectId}`,
        severity: 'critico',
        category: 'frequencia',
        title: `Frequência abaixo do mínimo em ${rec.subjectName}`,
        description: `${rec.percentualFrequencia.toFixed(1).replace('.', ',')}% de presença (${rec.totalFaltas} faltas). Mínimo LDB: 75%.`,
        badgeText: 'Risco LDB (< 75%)',
      });
    } else if (rec.proximoLimite) {
      taskAlerts.push({
        id: `alert-freq-warn-${rec.subjectId}`,
        severity: 'atencao',
        category: 'frequencia',
        title: `Atenção à frequência em ${rec.subjectName}`,
        description: `${rec.percentualFrequencia.toFixed(1).replace('.', ',')}% de presença (${rec.totalFaltas} faltas). Próximo ao limite de 75%.`,
        badgeText: 'Limite próximo',
      });
    }
  });

  const maxNoticeDate = new Date(now);
  maxNoticeDate.setDate(maxNoticeDate.getDate() + 14);
  const maxNoticeIso = toLocalIsoDate(maxNoticeDate);

  calendarEvents
    .filter((ev) => ev.type === 'notice' && ev.date >= todayIso && ev.date <= maxNoticeIso)
    .slice(0, 3)
    .forEach((ev) => {
      taskAlerts.push({
        id: `alert-cal-${ev.id}`,
        severity: 'info',
        category: 'calendario',
        title: ev.tag || 'Comunicado Acadêmico',
        description: ev.observation,
        badgeText: ev.tag || 'Aviso',
        dateLabel: formatarDataCompleta(ev.date),
        actionType: 'calendar',
        actionLabel: 'Ver calendário',
      });
    });

  const severityOrder: Record<StudentTaskAlert['severity'], number> = {
    critico: 0,
    atencao: 1,
    info: 2,
  };
  taskAlerts.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  return {
    pendingActivities,
    overdueActivitiesCount,
    urgentActivitiesCount,
    taskAlerts,
    subjectRecords,
    overallAverage,
    overallFrequencyPercent,
    totalFaltas,
    totalFaltasJustificadas,
    totalAulasLancadas,
    subjectsAtAttendanceRisk,
    upcomingExams,
  };
}
