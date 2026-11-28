import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  Bell,
  BookOpen,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  GraduationCap,
  Play,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  Activity,
  AuthUser,
  CalendarEvent,
  Exam,
  Notification,
  SchoolMember,
  Subject,
  UserRole,
} from '../types';
import Header from '../components/layout/Header';
import {
  CALENDAR_UPDATED_EVENT,
  getCalendarEvents,
} from '../lib/academicDataStore';
import { formatDate, getTimeRemaining } from '../utils/dateUtils';
import {
  formatarNota,
  getSituacaoFinalLabel,
} from '../utils/diarioClasseCalc';
import {
  buildStudentDashboardData,
  DIARIO_STORAGE_KEY,
  loadDiarioStateForStudent,
  StudentSubjectAcademicRecord,
  StudentTaskAlert,
} from '../utils/studentAcademicSummary';
import { DiarioClasseState, SituacaoFinalAluno } from '../types/diarioClasse';

interface DashboardProps {
  activities: Activity[];
  exams?: Exam[];
  subjects?: Subject[];
  schoolMembers?: SchoolMember[];
  currentUser?: AuthUser | null;
  onStartActivity: (id: string) => void;
  onStartExam?: (id: string) => void;
  onOpenActivities?: () => void;
  userName: string;
  role?: UserRole;
  onCreateActivity?: () => void;
  onOpenCalendar: () => void;
  onProfileClick: () => void;
  notifications: Notification[];
  onRemoveNotification: (id: string) => void;
  onMarkAsRead: (id: string) => void;
  isDarkMode: boolean;
}

type GradesAttendanceTab = 'resumo' | 'notas' | 'faltas';

const MONTHS_SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function getDeadlineBadgeInfo(deadlineDate: string): {
  label: string;
  tone: 'critico' | 'atencao' | 'normal';
} {
  const deadline = new Date(deadlineDate);
  if (Number.isNaN(deadline.getTime())) {
    return { label: 'Sem prazo', tone: 'normal' };
  }
  const diffMs = deadline.getTime() - Date.now();
  if (diffMs < 0) {
    return { label: 'Em atraso', tone: 'critico' };
  }
  if (diffMs <= 48 * 60 * 60 * 1000) {
    return { label: getTimeRemaining(deadlineDate), tone: 'atencao' };
  }
  return { label: getTimeRemaining(deadlineDate), tone: 'normal' };
}

function getExamDayMonth(dateIso: string): { day: string; month: string } {
  const parsed = new Date(dateIso);
  if (Number.isNaN(parsed.getTime())) {
    return { day: '--', month: '---' };
  }
  return {
    day: String(parsed.getDate()).padStart(2, '0'),
    month: MONTHS_SHORT[parsed.getMonth()] ?? '---',
  };
}

function getSituacaoBadgeClasses(situacao: SituacaoFinalAluno, isDarkMode: boolean): string {
  switch (situacao) {
    case 'APROVADO':
      return isDarkMode
        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
        : 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'REPROVADO_FALTA':
    case 'REPROVADO_NOTA':
      return isDarkMode
        ? 'bg-red-500/15 text-red-400 border-red-500/30'
        : 'bg-red-50 text-red-700 border-red-200';
    case 'EM_EXAME_P3':
      return isDarkMode
        ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
        : 'bg-amber-50 text-amber-700 border-amber-200';
    default:
      return isDarkMode
        ? 'bg-white/10 text-zinc-300 border-white/15'
        : 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export default function Dashboard({
  activities,
  exams = [],
  subjects = [],
  schoolMembers = [],
  currentUser,
  onStartActivity,
  onStartExam,
  onOpenActivities,
  userName,
  role = 'student',
  onOpenCalendar,
  onProfileClick,
  notifications,
  onRemoveNotification,
  onMarkAsRead,
  isDarkMode,
}: DashboardProps) {
  const isDemoMode = !currentUser?.institutionId;
  const [gradesAttendanceTab, setGradesAttendanceTab] = useState<GradesAttendanceTab>('resumo');

  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>(() =>
    getCalendarEvents(currentUser?.institutionId),
  );
  const [diarioState, setDiarioState] = useState<DiarioClasseState | null>(() =>
    loadDiarioStateForStudent(isDemoMode),
  );

  useEffect(() => {
    const syncCalendar = () => setCalendarEvents(getCalendarEvents(currentUser?.institutionId));
    const syncDiario = () => setDiarioState(loadDiarioStateForStudent(!currentUser?.institutionId));

    syncCalendar();
    syncDiario();

    const handleStorage = (ev: StorageEvent) => {
      if (!ev.key || ev.key === DIARIO_STORAGE_KEY) {
        syncDiario();
      }
      syncCalendar();
    };

    window.addEventListener(CALENDAR_UPDATED_EVENT, syncCalendar);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(CALENDAR_UPDATED_EVENT, syncCalendar);
      window.removeEventListener('storage', handleStorage);
    };
  }, [currentUser?.institutionId]);

  const dashboardData = useMemo(
    () =>
      buildStudentDashboardData({
        currentUser,
        activities,
        exams,
        subjects,
        schoolMembers,
        calendarEvents,
        diarioState,
      }),
    [currentUser, activities, exams, subjects, schoolMembers, calendarEvents, diarioState],
  );

  const {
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
  } = dashboardData;

  const criticalOrWarningAlertsCount = taskAlerts.filter(
    (a) => a.severity === 'critico' || a.severity === 'atencao',
  ).length;
  const availableExamNow = upcomingExams.find((e) => e.canStartNow && e.examId);
  const nextActivity = pendingActivities[0];

  const cardSurfaceClass = isDarkMode
    ? 'glass border-white/10'
    : 'bg-white border-zinc-200 shadow-xl';

  const innerCardClass = isDarkMode
    ? 'bg-white/[0.04] border-white/10 hover:border-orange-500/30'
    : 'bg-slate-50/80 border-zinc-200 hover:border-orange-500/35 shadow-sm';

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.06 },
    },
  };

  const item = {
    hidden: { opacity: 0, y: 16 },
    show: {
      opacity: 1,
      y: 0,
      transition: { type: 'spring' as const, stiffness: 280, damping: 24 },
    },
  };

  const handleAlertAction = (alert: StudentTaskAlert) => {
    if (alert.actionType === 'activity' && alert.actionTargetId) {
      onStartActivity(alert.actionTargetId);
    } else if (alert.actionType === 'exam' && alert.actionTargetId && onStartExam) {
      onStartExam(alert.actionTargetId);
    } else if (alert.actionType === 'calendar') {
      onOpenCalendar();
    } else if (onOpenActivities) {
      onOpenActivities();
    }
  };

  const renderAlertCard = (alert: StudentTaskAlert) => {
    const severityStyles =
      alert.severity === 'critico'
        ? isDarkMode
          ? 'bg-red-500/10 border-red-500/30 text-red-300'
          : 'bg-red-50/90 border-red-200 text-red-900'
        : alert.severity === 'atencao'
          ? isDarkMode
            ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
            : 'bg-amber-50/90 border-amber-200 text-amber-900'
          : isDarkMode
            ? 'bg-sky-500/10 border-sky-500/25 text-sky-200'
            : 'bg-sky-50/80 border-sky-200 text-sky-900';

    const badgeStyles =
      alert.severity === 'critico'
        ? 'bg-red-500/20 text-red-400 border-red-500/30'
        : alert.severity === 'atencao'
          ? 'bg-amber-500/20 text-amber-500 border-amber-500/30'
          : 'bg-sky-500/20 text-sky-500 border-sky-500/30';

    const IconComp =
      alert.category === 'frequencia' || alert.category === 'ocorrencia'
        ? ShieldAlert
        : alert.category === 'calendario'
          ? Bell
          : AlertTriangle;

    return (
      <div
        key={alert.id}
        className={`rounded-2xl border p-4 transition-all ${severityStyles}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="mt-0.5 shrink-0">
              <IconComp size={18} />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`text-xs font-extrabold px-2 py-0.5 rounded-full border ${badgeStyles}`}
                >
                  {alert.badgeText}
                </span>
                {alert.dateLabel && (
                  <span className="text-xs font-semibold opacity-75">
                    {alert.dateLabel}
                  </span>
                )}
              </div>
              <h4 className="text-sm font-bold leading-snug text-[var(--text-main)]">
                {alert.title}
              </h4>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                {alert.description}
              </p>
            </div>
          </div>

          {alert.actionLabel && (
            <button
              type="button"
              onClick={() => handleAlertAction(alert)}
              className="shrink-0 text-xs font-extrabold text-orange-500 hover:text-orange-400 inline-flex items-center gap-1 cursor-pointer mt-0.5"
            >
              <span>{alert.actionLabel}</span>
              <ChevronRight size={13} />
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderSubjectRecordCard = (rec: StudentSubjectAcademicRecord) => {
    const freqBarColor = rec.emRiscoLDB
      ? 'bg-red-500'
      : rec.proximoLimite
        ? 'bg-amber-500'
        : 'bg-emerald-500';

    const freqTextColor = rec.emRiscoLDB
      ? 'text-red-500'
      : rec.proximoLimite
        ? 'text-amber-500'
        : 'text-emerald-500';

    const showNotas = gradesAttendanceTab === 'resumo' || gradesAttendanceTab === 'notas';
    const showFaltas = gradesAttendanceTab === 'resumo' || gradesAttendanceTab === 'faltas';

    const mediaPercent =
      rec.mediaFinal !== null ? Math.min(100, Math.max(0, (rec.mediaFinal / 10) * 100)) : 0;

    return (
      <div
        key={rec.subjectId}
        className={`rounded-2xl border p-5 transition-all space-y-4 ${innerCardClass}`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold text-fg-2 bg-surface-3 px-2.5 py-0.5 rounded-full">
                {rec.subjectCode}
              </span>
              <span className="text-xs font-medium text-[var(--text-muted)] truncate">
                {rec.teacherName}
              </span>
            </div>
            <h4 className="text-base font-bold text-[var(--text-main)] truncate">
              {rec.subjectName}
            </h4>
          </div>

          <span
            className={`text-xs font-extrabold px-2.5 py-1 rounded-full border ${getSituacaoBadgeClasses(
              rec.situacaoFinal,
              isDarkMode,
            )}`}
          >
            {rec.situacaoFinal === 'PENDENTE' ? 'Em Curso' : getSituacaoFinalLabel(rec.situacaoFinal)}
          </span>
        </div>

        <div
          className={`grid gap-4 ${
            showNotas && showFaltas ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {showNotas && (
            <div
              className={`rounded-xl p-3.5 border space-y-2.5 ${
                isDarkMode ? 'bg-black/20 border-white/5' : 'bg-white border-zinc-200/80'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[var(--text-muted)]">
                  Notas & Média
                </span>
                <span className="text-lg font-extrabold font-display text-[var(--text-main)]">
                  {formatarNota(rec.mediaFinal)}
                  <span className="text-xs font-semibold text-[var(--text-muted)] ml-1">
                    / 10
                  </span>
                </span>
              </div>

              <div className="h-1.5 w-full rounded-full bg-zinc-500/20 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    rec.mediaFinal !== null && rec.mediaFinal < rec.notaMinimaAprovacao
                      ? 'bg-amber-500'
                      : 'bg-orange-500'
                  }`}
                  style={{ width: `${mediaPercent}%` }}
                />
              </div>

              {rec.avaliacoes.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {rec.avaliacoes.map((av) => (
                    <span
                      key={av.id}
                      title={`${av.nome}${av.nota !== null ? `: ${formatarNota(av.nota)}` : ': Pendente'}`}
                      className={`text-xs font-bold px-2 py-0.5 rounded-lg border ${
                        isDarkMode
                          ? 'bg-white/5 border-white/10 text-zinc-200'
                          : 'bg-slate-100 border-zinc-200 text-zinc-700'
                      }`}
                    >
                      {av.sigla}:{' '}
                      <span className={av.nota === null ? 'text-[var(--text-muted)]' : 'text-orange-500'}>
                        {formatarNota(av.nota)}
                      </span>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">
                  Nenhuma nota lançada até o momento.
                </p>
              )}
            </div>
          )}

          {showFaltas && (
            <div
              className={`rounded-xl p-3.5 border space-y-2.5 ${
                isDarkMode ? 'bg-black/20 border-white/5' : 'bg-white border-zinc-200/80'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[var(--text-muted)]">
                  Frequência & Faltas
                </span>
                <span className={`text-lg font-extrabold font-display ${freqTextColor}`}>
                  {rec.percentualFrequencia.toFixed(1).replace('.', ',')}%
                </span>
              </div>

              <div className="h-1.5 w-full rounded-full bg-zinc-500/20 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${freqBarColor}`}
                  style={{ width: `${Math.min(100, Math.max(0, rec.percentualFrequencia))}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[var(--text-muted)] pt-1">
                <span>
                  Faltas (F):{' '}
                  <strong className="text-[var(--text-main)]">{rec.totalFaltas}</strong>
                </span>
                <span>
                  Justif. (FJ):{' '}
                  <strong className="text-[var(--text-main)]">{rec.totalFaltasJustificadas}</strong>
                </span>
                <span>
                  Presenças:{' '}
                  <strong className="text-[var(--text-main)]">
                    {rec.totalPresencas}/{rec.totalAulasLancadas}
                  </strong>
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-8 pb-12"
    >
      {/* Cabeçalho */}
      <Header
        title="Central do Aluno"
        subtitle="Atividades pendentes, alertas de tarefas, faltas, notas e próximas provas."
        userName={userName}
        userRole={role}
        onProfileClick={onProfileClick}
        notifications={notifications}
        onRemoveNotification={onRemoveNotification}
        onMarkAsRead={onMarkAsRead}
      />

      {/* Banner Principal */}
      <motion.div
        variants={item}
        className="bg-surface rounded-2xl p-7 md:p-10 relative overflow-hidden"
      >
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <h2 className="text-2xl md:text-4xl font-extrabold font-display tracking-tight leading-tight">
              Olá, {userName.split(" ")[0]}. Aqui está a sua semana.
            </h2>
            <p className="text-fg-2 text-base leading-relaxed">
              Você tem{' '}
              <strong className={pendingActivities.length > 0 ? "text-warn" : "text-good"}>{pendingActivities.length} atividade(s) pendente(s)</strong>,{' '}
              <strong className={criticalOrWarningAlertsCount > 0 ? "text-bad" : "text-good"}>{criticalOrWarningAlertsCount} alerta(s) de atenção</strong> e{' '}
              <strong>{upcomingExams.length} próxima(s) prova(s)</strong> programada(s).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {nextActivity ? (
              <button
                type="button"
                onClick={() => onStartActivity(nextActivity.id)}
                className="bg-accent text-accent-fg px-5 min-h-11 rounded-md font-semibold text-sm flex items-center gap-2.5 hover:bg-accent-hover transition-colors cursor-pointer"
              >
                <Play size={18} fill="currentColor" />
                <span className="max-w-[220px] truncate">Iniciar {nextActivity.title}</span>
              </button>
            ) : availableExamNow && onStartExam ? (
              <button
                type="button"
                onClick={() => onStartExam(availableExamNow.examId!)}
                className="bg-accent text-accent-fg px-5 min-h-11 rounded-md font-semibold text-sm flex items-center gap-2.5 hover:bg-accent-hover transition-colors cursor-pointer"
              >
                <Play size={18} fill="currentColor" />
                <span className="max-w-[220px] truncate">Fazer {availableExamNow.title}</span>
              </button>
            ) : (
              <div className="bg-good-soft text-good px-4 min-h-11 rounded-md font-semibold text-sm flex items-center gap-2">
                <CheckCircle2 size={18} />
                <span>Atividades em dia!</span>
              </div>
            )}

            <button
              type="button"
              onClick={onOpenCalendar}
              className="bg-surface-2 hover:bg-surface-3 text-fg px-5 min-h-11 rounded-md font-semibold text-sm flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Calendar size={17} />
              <span>Calendário</span>
            </button>
          </div>
        </div>
      </motion.div>

      {/* Faixa de 4 KPIs Resumo */}
      <motion.div variants={item} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`border rounded-2xl p-5 transition-all ${cardSurfaceClass}`}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-extrabold text-[var(--text-muted)]">
              Atividades Pendentes
            </span>
            <div className="w-9 h-9 rounded-xl bg-orange-500/15 text-orange-500 flex items-center justify-center">
              <FileText size={18} />
            </div>
          </div>
          <p className="text-3xl font-extrabold font-display text-[var(--text-main)]">
            {pendingActivities.length}
          </p>
          <p className="text-xs font-medium text-[var(--text-muted)] mt-1">
            {overdueActivitiesCount > 0
              ? `${overdueActivitiesCount} em atraso • ${urgentActivitiesCount} urgente(s)`
              : urgentActivitiesCount > 0
                ? `${urgentActivitiesCount} com prazo menor que 48h`
                : 'Nenhuma entrega atrasada'}
          </p>
        </div>

        <div className={`border rounded-2xl p-5 transition-all ${cardSurfaceClass}`}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-extrabold text-[var(--text-muted)]">
              Alertas de Tarefas
            </span>
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                criticalOrWarningAlertsCount > 0
                  ? 'bg-amber-500/15 text-amber-500'
                  : 'bg-emerald-500/15 text-emerald-500'
              }`}
            >
              <Bell size={18} />
            </div>
          </div>
          <p className="text-3xl font-extrabold font-display text-[var(--text-main)]">
            {taskAlerts.length}
          </p>
          <p className="text-xs font-medium text-[var(--text-muted)] mt-1">
            {criticalOrWarningAlertsCount > 0
              ? `${criticalOrWarningAlertsCount} alerta(s) prioritário(s)`
              : 'Sem pendências críticas'}
          </p>
        </div>

        <div className={`border rounded-2xl p-5 transition-all ${cardSurfaceClass}`}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-extrabold text-[var(--text-muted)]">
              Frequência & Faltas
            </span>
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                subjectsAtAttendanceRisk > 0
                  ? 'bg-red-500/15 text-red-500'
                  : 'bg-emerald-500/15 text-emerald-500'
              }`}
            >
              <UserCheck size={18} />
            </div>
          </div>
          <p className="text-3xl font-extrabold font-display text-[var(--text-main)]">
            {overallFrequencyPercent.toFixed(1).replace('.', ',')}%
          </p>
          <p className="text-xs font-medium text-[var(--text-muted)] mt-1">
            {totalAulasLancadas > 0
              ? `${totalFaltas} falta(s) • ${totalFaltasJustificadas} justif. (LDB ≥ 75%)`
              : 'Aguardando lançamento de chamadas'}
          </p>
        </div>

        <div className={`border rounded-2xl p-5 transition-all ${cardSurfaceClass}`}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-extrabold text-[var(--text-muted)]">
              Média Geral & Provas
            </span>
            <div className="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-500 flex items-center justify-center">
              <Award size={18} />
            </div>
          </div>
          <p className="text-3xl font-extrabold font-display text-[var(--text-main)]">
            {formatarNota(overallAverage)}
          </p>
          <p className="text-xs font-medium text-[var(--text-muted)] mt-1">
            {upcomingExams.length > 0
              ? `${upcomingExams.length} próxima(s) prova(s) na agenda`
              : 'Nenhuma prova agendada'}
          </p>
        </div>
      </motion.div>

      {/* Linha 1: Atividades Pendentes + Alertas de Tarefas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Atividades Pendentes */}
        <motion.section
          variants={item}
          className={`lg:col-span-7 border rounded-2xl p-6 md:p-8 space-y-5 transition-all ${cardSurfaceClass}`}
        >
          <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
            <div>
              <h3 className="text-xl font-bold font-display text-[var(--text-main)]">
                Atividades Pendentes
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Tarefas ordenadas por proximidade do prazo de entrega.
              </p>
            </div>
            {onOpenActivities && (
              <button
                type="button"
                onClick={onOpenActivities}
                className="text-xs font-bold text-orange-500 hover:text-orange-400 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <span>Ver todas</span>
                <ArrowUpRight size={14} />
              </button>
            )}
          </div>

          {pendingActivities.length === 0 ? (
            <div
              className={`p-10 border border-dashed rounded-2xl text-center space-y-2.5 ${
                isDarkMode ? 'border-white/10 bg-white/[0.02]' : 'border-zinc-200 bg-slate-50/70'
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto">
                <CheckCircle2 size={24} />
              </div>
              <p className="text-sm font-bold text-[var(--text-main)]">
                Nenhuma atividade pendente!
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Você concluiu todas as tarefas disponíveis até agora.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pendingActivities.slice(0, 6).map((act) => {
                const badge = getDeadlineBadgeInfo(act.deadlineDate);
                const badgeClass =
                  badge.tone === 'critico'
                    ? 'bg-red-500/15 text-red-500 border-red-500/30'
                    : badge.tone === 'atencao'
                      ? 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                      : 'bg-transparent text-muted border-line';

                return (
                  <div
                    key={act.id}
                    onClick={() => onStartActivity(act.id)}
                    className={`border rounded-2xl p-4 cursor-pointer transition-all group flex flex-col justify-between gap-3 ${innerCardClass}`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold bg-surface-3 text-fg-2 px-2.5 py-0.5 rounded-full truncate">
                          {act.subject}
                        </span>
                        <span
                          className={`text-xs font-extrabold px-2 py-0.5 rounded-full border flex items-center gap-1 shrink-0 ${badgeClass}`}
                        >
                          <Clock size={10} />
                          {badge.label}
                        </span>
                      </div>

                      <h4 className="font-bold text-sm text-[var(--text-main)] group-hover:text-orange-500 transition-colors line-clamp-2">
                        {act.title}
                      </h4>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[var(--border)] text-xs font-semibold text-[var(--text-muted)]">
                      <span>Prazo: {formatDate(act.deadlineDate)}</span>
                      <span className="text-orange-500 font-extrabold inline-flex items-center gap-0.5">
                        {act.totalPoints} pts
                        <ChevronRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.section>

        {/* Alertas de Tarefas */}
        <motion.section
          variants={item}
          className={`lg:col-span-5 border rounded-2xl p-6 md:p-8 space-y-5 transition-all ${cardSurfaceClass}`}
        >
          <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
            <div>
              <h3 className="text-xl font-bold font-display text-[var(--text-main)]">
                Alertas de Tarefas
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Prazos críticos, notificações docentes e avisos de frequência.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenCalendar}
              className="text-xs font-bold text-orange-500 hover:text-orange-400 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <span>Calendário</span>
              <ArrowUpRight size={14} />
            </button>
          </div>

          {taskAlerts.length === 0 ? (
            <div
              className={`p-10 border border-dashed rounded-2xl text-center space-y-2.5 ${
                isDarkMode ? 'border-white/10 bg-white/[0.02]' : 'border-zinc-200 bg-slate-50/70'
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto">
                <CheckCircle2 size={24} />
              </div>
              <p className="text-sm font-bold text-[var(--text-main)]">
                Nenhum alerta no momento
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Seus prazos, frequência e avisos escolares estão em ordem.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1 custom-scrollbar">
              {taskAlerts.map(renderAlertCard)}
            </div>
          )}
        </motion.section>
      </div>

      {/* Linha 2: Faltas e Notas + Próximas Provas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Faltas e Notas */}
        <motion.section
          variants={item}
          className={`lg:col-span-7 border rounded-2xl p-6 md:p-8 space-y-5 transition-all ${cardSurfaceClass}`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border)]">
            <div>
              <h3 className="text-xl font-bold font-display text-[var(--text-main)]">
                Faltas e Notas
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Desempenho avaliativo e controle de frequência por disciplina (mínimo LDB: 75%).
              </p>
            </div>

            <div
              className={`inline-flex items-center p-1 rounded-xl border ${
                isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-100 border-zinc-200'
              }`}
            >
              {([
                { id: 'resumo', label: 'Resumo' },
                { id: 'notas', label: 'Notas' },
                { id: 'faltas', label: 'Faltas' },
              ] as const).map((tab) => {
                const active = gradesAttendanceTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setGradesAttendanceTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-orange-500 text-white shadow-sm'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {subjectRecords.length === 0 ? (
            <div
              className={`p-10 border border-dashed rounded-2xl text-center space-y-2.5 ${
                isDarkMode ? 'border-white/10 bg-white/[0.02]' : 'border-zinc-200 bg-slate-50/70'
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-orange-500/15 text-orange-500 flex items-center justify-center mx-auto">
                <BookOpen size={22} />
              </div>
              <p className="text-sm font-bold text-[var(--text-main)]">
                Nenhuma disciplina matriculada encontrada
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Assim que você for vinculado às disciplinas, suas notas e faltas aparecerão aqui.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {subjectRecords.map(renderSubjectRecordCard)}
            </div>
          )}
        </motion.section>

        {/* Próximas Provas */}
        <motion.section
          variants={item}
          className={`lg:col-span-5 border rounded-2xl p-6 md:p-8 space-y-5 transition-all ${cardSurfaceClass}`}
        >
          <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
            <div>
              <h3 className="text-xl font-bold font-display text-[var(--text-main)]">
                Próximas Provas
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Avaliações disponíveis para realização e datas no calendário.
              </p>
            </div>
            {onOpenActivities && (
              <button
                type="button"
                onClick={onOpenActivities}
                className="text-xs font-bold text-orange-500 hover:text-orange-400 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <span>Ver provas</span>
                <ArrowUpRight size={14} />
              </button>
            )}
          </div>

          {upcomingExams.length === 0 ? (
            <div
              className={`p-10 border border-dashed rounded-2xl text-center space-y-3 ${
                isDarkMode ? 'border-white/10 bg-white/[0.02]' : 'border-zinc-200 bg-slate-50/70'
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-sky-500/15 text-sky-500 flex items-center justify-center mx-auto">
                <CalendarClock size={22} />
              </div>
              <p className="text-sm font-bold text-[var(--text-main)]">
                Nenhuma prova futura agendada
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Consulte o calendário acadêmico para acompanhar futuras semanas de provas.
              </p>
              <button
                type="button"
                onClick={onOpenCalendar}
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-orange-500 hover:text-orange-400 cursor-pointer"
              >
                <span>Abrir Calendário</span>
                <ArrowUpRight size={14} />
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {upcomingExams.map((examItem) => {
                const { day, month } = getExamDayMonth(examItem.dateIso);
                const statusBadgeClass = examItem.canStartNow
                  ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                  : examItem.source === 'calendario'
                    ? 'bg-teal-400/15 text-teal-400 border-teal-400/30'
                    : 'bg-orange-500/15 text-orange-500 border-orange-500/30';

                return (
                  <div
                    key={examItem.id}
                    className={`border rounded-2xl p-4 transition-all space-y-3 ${innerCardClass}`}
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`w-12 h-14 rounded-xl border flex flex-col items-center justify-center shrink-0 ${
                          isDarkMode
                            ? 'bg-white/5 border-white/10 text-white'
                            : 'bg-white border-zinc-200 text-zinc-900'
                        }`}
                      >
                        <span className="text-lg font-extrabold font-display leading-none">
                          {day}
                        </span>
                        <span className="text-xs font-bold text-orange-500 mt-1">
                          {month}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-xs font-extrabold px-2 py-0.5 rounded-full border ${statusBadgeClass}`}
                          >
                            {examItem.statusLabel}
                          </span>
                          {examItem.durationMinutes && (
                            <span className="text-xs font-semibold text-[var(--text-muted)]">
                              {examItem.durationMinutes} min
                            </span>
                          )}
                          {examItem.weight && (
                            <span className="text-xs font-semibold text-[var(--text-muted)]">
                              • Peso {examItem.weight}
                            </span>
                          )}
                        </div>

                        <h4 className="text-sm font-bold text-[var(--text-main)] leading-snug">
                          {examItem.title}
                        </h4>
                        <p className="text-xs text-[var(--text-muted)] line-clamp-2">
                          {examItem.subject}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--border)]">
                      <span className="text-xs font-semibold text-[var(--text-muted)]">
                        {examItem.deadlineDateIso
                          ? `Até ${formatDate(examItem.deadlineDateIso)}`
                          : `Data: ${formatDate(examItem.dateIso).slice(0, 10)}`}
                      </span>

                      {examItem.canStartNow && examItem.examId && onStartExam ? (
                        <button
                          type="button"
                          onClick={() => onStartExam(examItem.examId!)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-extrabold transition-all cursor-pointer shadow-sm"
                        >
                          <Play size={12} fill="currentColor" />
                          <span>Iniciar Prova</span>
                        </button>
                      ) : examItem.source === 'calendario' ? (
                        <button
                          type="button"
                          onClick={onOpenCalendar}
                          className="inline-flex items-center gap-1 text-xs font-extrabold text-orange-500 hover:text-orange-400 cursor-pointer"
                        >
                          <span>Ver no Calendário</span>
                          <ChevronRight size={13} />
                        </button>
                      ) : (
                        onOpenActivities && (
                          <button
                            type="button"
                            onClick={onOpenActivities}
                            className="inline-flex items-center gap-1 text-xs font-extrabold text-orange-500 hover:text-orange-400 cursor-pointer"
                          >
                            <span>Detalhes</span>
                            <ChevronRight size={13} />
                          </button>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.section>
      </div>
    </motion.div>
  );
}
