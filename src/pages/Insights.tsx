import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { 
  TrendingUp, 
  Award, 
  BookOpen, 
  Users, 
  AlertCircle, 
  Lightbulb, 
  Sparkles,
  CheckCircle,
  ThumbsUp,
  ThumbsDown,
  ChevronDown,
  ChevronRight,
  Loader2,
  RefreshCw,
  ClipboardList,
  Eye,
  UserX,
  Compass,
  PlusCircle,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  BarChart3
} from 'lucide-react';
import Header from '../components/layout/Header';
import StudentProfileModal from '../components/modals/StudentProfileModal';
import {
  UserRole,
  Activity,
  Exam,
  Subject,
  SchoolMember,
  Notification,
  SchoolClass,
  AuthUser,
} from '../types';
import {
  ClassInsightResult,
  getClassInsightsWithAI,
  getStudentInsightsWithAI,
  StudentInsightResult,
} from '../lib/insightsApi';
import { supabase } from '../lib/supabase';
import { formatarNota } from '../utils/diarioClasseCalc';
import {
  DIARIO_STORAGE_KEY,
  loadDiarioStateForStudent,
} from '../utils/studentAcademicSummary';
import { DiarioClasseState } from '../types/diarioClasse';
import {
  buildTeacherInsightsData,
  TeacherTeachingTrack,
} from '../utils/teacherInsightsAnalytics';

interface InsightsProps {
  userRole: UserRole;
  activities: Activity[];
  exams?: Exam[];
  subjects: Subject[];
  schoolMembers: SchoolMember[];
  classes?: SchoolClass[];
  currentUser?: AuthUser | null;
  userName: string;
  notifications: Notification[];
  onRemoveNotification: (id: string) => void;
  onMarkAsRead: (id: string) => void;
  onProfileClick: () => void;
  selectedAdminSubjectId?: string | null;
  setSelectedAdminSubjectId?: (id: string | null) => void;
  onNavigate?: (section: string) => void;
  onTriggerTrackActivity?: (subjectId: string, topics: string[], targetName?: string) => void;
  isDarkMode: boolean;
}

type TeacherInsightsTab = 'visao_geral' | 'alunos' | 'topicos' | 'trilhas';

export default function Insights({
  userRole,
  activities,
  exams = [],
  subjects,
  schoolMembers,
  classes = [],
  currentUser,
  userName,
  notifications,
  onRemoveNotification,
  onMarkAsRead,
  onProfileClick,
  selectedAdminSubjectId,
  setSelectedAdminSubjectId,
  onNavigate,
  onTriggerTrackActivity,
  isDarkMode
}: InsightsProps) {
  // ==========================================
  // FRAMER MOTION CONFIG
  // ==========================================
  const containerVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { duration: 0.15 } },
  };

  const itemVariants = {
    hidden: { opacity: 1 },
    show: { opacity: 1 },
  };

  const isAdminRole = userRole === 'admin' || userRole === 'super_admin';
  const isAdminView = isAdminRole && setSelectedAdminSubjectId !== undefined;
  const isDemoMode = !currentUser?.institutionId;

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiStudentInsight, setAiStudentInsight] = useState<StudentInsightResult | null>(null);
  const [aiClassInsight, setAiClassInsight] = useState<ClassInsightResult | null>(null);
  const [selectedStudentForProfile, setSelectedStudentForProfile] = useState<SchoolMember | null>(null);

  const [teacherSubjectFilter, setTeacherSubjectFilter] = useState<string>(
    selectedAdminSubjectId || 'all',
  );
  const [teacherTab, setTeacherTab] = useState<TeacherInsightsTab>('visao_geral');
  const [diarioState, setDiarioState] = useState<DiarioClasseState | null>(() =>
    loadDiarioStateForStudent(isDemoMode),
  );

  useEffect(() => {
    setDiarioState(loadDiarioStateForStudent(!currentUser?.institutionId));
    const handleStorage = (ev: StorageEvent) => {
      if (!ev.key || ev.key === DIARIO_STORAGE_KEY) {
        setDiarioState(loadDiarioStateForStudent(!currentUser?.institutionId));
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [currentUser?.institutionId]);

  const teacherAnalytics = useMemo(
    () =>
      buildTeacherInsightsData({
        subjects,
        schoolMembers,
        activities,
        exams,
        selectedSubjectId: teacherSubjectFilter,
        diarioState,
        aiClassInsight,
        isDemoMode,
      }),
    [
      subjects,
      schoolMembers,
      activities,
      exams,
      teacherSubjectFilter,
      diarioState,
      aiClassInsight,
      isDemoMode,
    ],
  );

  const handleGenerateInsights = async (forceRefresh: boolean = false) => {
    setAiLoading(true);
    setAiError(null);

    try {
      const { data: authData } = await supabase.auth.getUser().catch(() => ({
        data: { user: null },
      }));

      if (userRole === 'student') {
        let res = authData.user?.id
          ? await getStudentInsightsWithAI({
              studentId: authData.user.id,
              forceRefresh,
            })
          : { data: null, error: 'Sem sessão ativa' };

        if (!res.data) {
          const validActivities = activities.filter(
            (a) => Array.isArray(a.questions) && a.questions.length > 0,
          );
          if (validActivities.length > 0) {
            res = await getStudentInsightsWithAI({
              studentName: userName,
              evaluations: validActivities.slice(0, 6).map((a) => ({
                title: a.title,
                subject: a.subject,
                questions: a.questions,
                answers: Object.fromEntries(
                  a.questions.map((q) => [q.id, q.correctAnswer ?? 'Resposta registrada']),
                ),
              })),
              forceRefresh,
            });
          }
        }

        if (res.error || !res.data) {
          setAiError(res.error || 'Não foi possível gerar insights para o aluno.');
        } else {
          setAiStudentInsight(res.data);
        }
      } else {
        const targetSubjectId =
          (userRole === 'teacher' && teacherSubjectFilter !== 'all'
            ? teacherSubjectFilter
            : selectedAdminSubjectId) || subjects[0]?.id;
        let res = targetSubjectId
          ? await getClassInsightsWithAI({
              subjectId: targetSubjectId,
              forceRefresh,
            })
          : { data: null, error: 'Nenhuma disciplina selecionada' };

        if (!res.data) {
          const filtered = targetSubjectId
            ? activities.filter((a) => a.subjectId === targetSubjectId)
            : activities;
          const validActivities = filtered.filter(
            (a) => Array.isArray(a.questions) && a.questions.length > 0,
          );
          if (validActivities.length > 0) {
            const students = schoolMembers.filter((m) => m.role === 'student');
            const fallbackStudent = students[0];
            const subjectLabel =
              subjects.find((s) => s.id === targetSubjectId)?.name || 'Disciplina';

            res = await getClassInsightsWithAI({
              subjectName: subjectLabel,
              evaluations: validActivities.slice(0, 6).map((a) => ({
                title: a.title,
                studentId: fallbackStudent?.id || 'demo-student',
                studentName: fallbackStudent?.name || 'Turma',
                questions: a.questions,
                answers: Object.fromEntries(
                  a.questions.map((q) => [q.id, q.correctAnswer ?? 'Resposta registrada']),
                ),
              })),
              forceRefresh,
            });
          }
        }

        if (res.error || !res.data) {
          setAiError(res.error || 'Não foi possível gerar insights da turma.');
        } else {
          setAiClassInsight(res.data);
        }
      }
    } finally {
      setAiLoading(false);
    }
  };

  // ==========================================
  // VIEW: ADMINISTRATOR
  // ==========================================
  const renderAdminInsights = () => {
    const allStudents = schoolMembers.filter(m => m.role === 'student');

    type AttentionCardItem = {
      member: SchoolMember;
      avatarCode: string;
      primarySubject: string;
      reason: string;
      risk: string;
      activeCallsCount: number;
      negativePoints: number;
    };

    const memberAttentionItems: AttentionCardItem[] = allStudents
      .filter(s => {
        const hasCalls = (s.activeCallsCount || 0) > 0 || (s.calls?.length || 0) > 0;
        const hasNegative = (s.negativePoints || 0) > 0;
        const hasDifficulty = s.difficultSubjects?.some(d => d.level !== 'Adequado');
        return hasCalls || hasNegative || hasDifficulty;
      })
      .sort((a, b) => {
        const scoreA = (a.negativePoints || 0) * 3 + (a.activeCallsCount || 0) * 5;
        const scoreB = (b.negativePoints || 0) * 3 + (b.activeCallsCount || 0) * 5;
        return scoreB - scoreA;
      })
      .map(s => {
        const latestCall = s.calls?.find(c => c.status === 'ativo') || s.calls?.[0];
        const hardestSubject = s.difficultSubjects?.[0];
        const activeCallsCount = s.activeCallsCount ?? (s.calls?.filter(c => c.status === 'ativo').length || 0);
        const negativePoints = s.negativePoints ?? 0;

        const isHighRisk =
          negativePoints >= 4 ||
          activeCallsCount >= 2 ||
          hardestSubject?.level === 'Alta Dificuldade';

        const reason = latestCall
          ? `${latestCall.title} (${latestCall.teacherName})`
          : hardestSubject
            ? `Média ${hardestSubject.averageGrade.toFixed(1)}/10 em ${hardestSubject.subjectName}`
            : 'Acompanhamento preventivo recomendado';

        return {
          member: s,
          avatarCode: s.name.charAt(0).toUpperCase(),
          primarySubject: latestCall?.subjectName || hardestSubject?.subjectName || 'Geral',
          reason,
          risk: isHighRisk ? 'Alto' : 'Médio',
          activeCallsCount,
          negativePoints,
        };
      });

    const attentionStudents: AttentionCardItem[] = aiClassInsight?.studentsAtRisk?.length
      ? aiClassInsight.studentsAtRisk.map((s, idx) => {
          const matchedMember =
            allStudents.find(m => m.id === s.studentId) ||
            allStudents.find(m => m.name.toLowerCase() === s.studentName.toLowerCase()) ||
            ({
              id: s.studentId || `ai-student-${idx}`,
              name: s.studentName,
              email: 'aluno@instituicao.edu.br',
              role: 'student',
              status: 'ativo',
              joinedAt: new Date().toISOString(),
              ra: `RA-AI-${idx + 1}`,
              guardianName: 'Responsável cadastrado',
              guardianPhone: 'Consultar secretaria',
              negativePoints: 0,
              activeCallsCount: 0,
              calls: [],
              difficultSubjects: [],
            } as SchoolMember);

          return {
            member: matchedMember,
            avatarCode: s.studentName.charAt(0).toUpperCase(),
            primarySubject: s.suggestedIntervention || 'Acompanhamento IA',
            reason: s.reason,
            risk: s.riskLevel,
            activeCallsCount: matchedMember.activeCallsCount || 0,
            negativePoints: matchedMember.negativePoints || 0,
          };
        })
      : memberAttentionItems;

    // Se admin view ativa e sem turma selecionada, mostra grid de turmas
    if (isAdminView && selectedAdminSubjectId === null) {
      return (
        <div className="space-y-8">
          {/* Seletor de Turma Dropdown para Administrador */}
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`border rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-6 transition-all duration-300 ${
              isDarkMode ? 'glass border border-[var(--border)]' : 'bg-white border-zinc-200/80 shadow-md'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-orange-500/10 text-orange-500 rounded-xl flex items-center justify-center">
                <BookOpen size={20} />
              </div>
              <div>
                <p className="text-xs font-extrabold text-[var(--text-muted)]">Filtro de Gestão</p>
                <h4 className="text-sm font-bold text-[var(--text-main)]">Selecione uma Disciplina / Turma</h4>
              </div>
            </div>
            <div className="relative w-full sm:w-80">
              <select
                value={selectedAdminSubjectId || 'all'}
                onChange={(e) => setSelectedAdminSubjectId!(e.target.value === 'all' ? null : e.target.value)}
                className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-xl py-3 px-5 text-xs font-bold text-[var(--text-main)] appearance-none pr-12 focus:outline-none focus:border-orange-500/50 transition-all cursor-pointer"
              >
                <option value="all">Ver Todas as Turmas (Grid)</option>
                {subjects.map(sub => (
                  <option key={sub.id} value={sub.id}>{sub.code} — {sub.name}</option>
                ))}
              </select>
              <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
            </div>
          </motion.div>

          {/* Grid de Turmas com Insights resumidos */}
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
          >
            {subjects.map(sub => {
              const subActivities = activities.filter(a => a.subjectId === sub.id);
              const completedCount = subActivities.filter(a => a.status === 'Concluída').length;
              const totalCount = subActivities.length;
              const completionPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
              return (
                <motion.div
                  key={sub.id}
                  variants={itemVariants}
                  onClick={() => setSelectedAdminSubjectId!(sub.id)}
                  className={`border rounded-3xl p-8 transition-all cursor-pointer group flex flex-col justify-between h-56 hover:shadow-2xl ${
                    isDarkMode ? 'glass border-[var(--border)] hover:border-orange-500/30' : 'bg-white border-zinc-200 hover:border-orange-500/35 shadow-sm'
                  }`}
                >
                  <div>
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-xs font-extrabold text-orange-500 bg-orange-500/10 px-3 py-1 rounded border border-orange-500/10">
                        {sub.code}
                      </span>
                      <span className={`text-xs font-extrabold px-2 py-0.5 rounded ${completionPct >= 80 ? 'text-emerald-500 bg-emerald-500/10' : completionPct >= 50 ? 'text-orange-500 bg-orange-500/10' : 'text-red-500 bg-red-500/10'}`}>
                        {completionPct}% Conclusão
                      </span>
                    </div>
                    <h3 className="text-xl font-extrabold text-[var(--text-main)] group-hover:text-orange-500 transition-colors line-clamp-2">
                      {sub.name}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)] font-bold mt-2">
                      Professor(a): {sub.teacherName}
                    </p>
                  </div>
                  <div className="flex justify-between items-center pt-4 border-t border-[var(--border)] text-xs font-extrabold text-[var(--text-muted)] mt-4">
                    <span>Insights</span>
                    <span className="text-orange-500 flex items-center gap-2">
                      <span className="text-emerald-500">{completedCount} Feitas</span> • <span className="text-orange-500">{totalCount - completedCount} Pendentes</span>
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      );
    }

    // Filtrar dados caso uma turma esteja selecionada
    const filteredActivities = isAdminView && selectedAdminSubjectId
      ? activities.filter(a => a.subjectId === selectedAdminSubjectId)
      : activities;

    const selectedSubject = selectedAdminSubjectId 
      ? subjects.find(s => s.id === selectedAdminSubjectId) 
      : null;

    const completedFiltered = filteredActivities.filter(a => a.status === 'Concluída').length;
    const totalFiltered = filteredActivities.length;
    const completionRateFiltered = totalFiltered > 0 
      ? Math.round((completedFiltered / totalFiltered) * 100) 
      : 85;

    // Barras de conclusão - filtradas por turma ou globais
    const completionBars = isAdminView && selectedAdminSubjectId
      ? [{ name: selectedSubject?.name || 'Turma', pct: completionRateFiltered, count: filteredActivities.length }]
      : [
        { name: 'Desenvolvimento Web Front-end', pct: 92, count: 28 },
        { name: 'Estruturas de Dados e Algoritmos', pct: 78, count: 22 },
        { name: 'Introdução a Banco de Dados', pct: 88, count: 32 },
        { name: 'Engenharia de Requisitos', pct: 95, count: 18 }
      ];

    return (
      <div className="space-y-8">
        {/* Seletor de Turma Dropdown para Administrador */}
        {isAdminView && setSelectedAdminSubjectId && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`border rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-6 transition-all duration-300 ${
              isDarkMode ? 'glass border border-[var(--border)]' : 'bg-white border-zinc-200/80 shadow-md'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-orange-500/10 text-orange-500 rounded-xl flex items-center justify-center">
                <BookOpen size={20} />
              </div>
              <div>
                <p className="text-xs font-extrabold text-[var(--text-muted)]">Filtro de Gestão</p>
                <h4 className="text-sm font-bold text-[var(--text-main)]">Selecione uma Disciplina / Turma</h4>
              </div>
            </div>
            <div className="relative w-full sm:w-80">
              <select
                value={selectedAdminSubjectId || 'all'}
                onChange={(e) => setSelectedAdminSubjectId(e.target.value === 'all' ? null : e.target.value)}
                className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-xl py-3 px-5 text-xs font-bold text-[var(--text-main)] appearance-none pr-12 focus:outline-none focus:border-orange-500/50 transition-all cursor-pointer"
              >
                <option value="all">Ver Todas as Turmas (Grid)</option>
                {subjects.map(sub => (
                  <option key={sub.id} value={sub.id}>{sub.code} — {sub.name}</option>
                ))}
              </select>
              <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
            </div>
          </motion.div>
        )}

        {/* KPIs Admin */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass border border-[var(--border)] rounded-3xl p-6 flex items-center gap-6">
            <div className="p-4 rounded-2xl bg-orange-500/10 text-orange-500">
              <Users size={24} />
            </div>
            <div>
              <p className="text-xs font-extrabold text-[var(--text-muted)]">Engajamento Total</p>
              <h4 className="text-2xl font-black text-[var(--text-main)] mt-1">94.2%</h4>
              <p className="text-xs text-emerald-500 font-bold mt-0.5">+2.4% este semestre</p>
            </div>
          </div>

          <div className="glass border border-[var(--border)] rounded-3xl p-6 flex items-center gap-6">
            <div className="p-4 rounded-2xl bg-emerald-500/10 text-emerald-500">
              <Award size={24} />
            </div>
            <div>
              <p className="text-xs font-extrabold text-[var(--text-muted)]">Média Acadêmica Global</p>
              <h4 className="text-2xl font-black text-[var(--text-main)] mt-1">8.4 / 10</h4>
              <p className="text-xs text-[var(--text-muted)] font-bold mt-0.5">Baseado em 140 provas</p>
            </div>
          </div>

          <div className="glass border border-[var(--border)] rounded-3xl p-6 flex items-center gap-6">
            <div className="p-4 rounded-2xl bg-blue-500/10 text-blue-500">
              <CheckCircle size={24} />
            </div>
            <div>
              <p className="text-xs font-extrabold text-[var(--text-muted)]">Atividades Entregues</p>
              <h4 className="text-2xl font-black text-[var(--text-main)] mt-1">{isAdminView && selectedAdminSubjectId ? completedFiltered : '1.280'}</h4>
              <p className="text-xs text-emerald-500 font-bold mt-0.5">{completionRateFiltered}% de taxa de conclusão</p>
            </div>
          </div>
        </div>

        {/* Distribuição por Turma & Alunos em Risco */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Gráfico customizado de conclusão por turma */}
          <div className="glass border border-[var(--border)] rounded-2xl p-8 space-y-6">
            <div>
              <h3 className="text-lg font-bold font-display text-[var(--text-main)]">Taxa de Conclusão por Turma</h3>
              <p className="text-xs text-[var(--text-muted)] mt-1">Porcentagem de tarefas enviadas pelos alunos.</p>
            </div>

            <div className="space-y-5">
              {completionBars.map((barItem, idx) => (
                <div key={idx} className="space-y-2">
                  <div className="flex justify-between items-center text-xs font-bold">
                    <span className="text-[var(--text-main)] truncate max-w-[200px] sm:max-w-none">{barItem.name}</span>
                    <span className="text-orange-500">{barItem.pct}%</span>
                  </div>
                  <div className={`h-2 w-full rounded-full overflow-hidden ${isDarkMode ? 'bg-zinc-800' : 'bg-slate-100'}`}>
                    <div className="h-full sidebar-grad rounded-full" style={{ width: `${barItem.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Alunos em Risco */}
          <div className="glass border border-[var(--border)] rounded-2xl p-8 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold font-display text-red-500 flex items-center gap-2">
                  <AlertCircle size={20} />
                  Atenção Acadêmica
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Clique no aluno para abrir o perfil, colher os insights da IA, ver matérias com dificuldade e avisos dos professores.
                </p>
              </div>
              {attentionStudents.length > 0 && (
                <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-red-500/10 text-red-500 border border-red-500/20 shrink-0">
                  {attentionStudents.length} em atenção
                </span>
              )}
            </div>

            {attentionStudents.length === 0 ? (
              <div className={`p-8 border border-dashed rounded-2xl text-center text-xs font-medium text-[var(--text-muted)] ${
                isDarkMode ? 'border-white/10 bg-white/[0.02]' : 'border-zinc-200 bg-slate-50'
              }`}>
                Nenhum aluno com chamados ativos ou dificuldade crítica no momento.
              </div>
            ) : (
              <div className="space-y-3">
                {attentionStudents.map((item, idx) => (
                  <button
                    key={item.member.id || idx}
                    type="button"
                    onClick={() => setSelectedStudentForProfile(item.member)}
                    className={`w-full text-left p-4 border rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all duration-200 cursor-pointer group ${
                      isDarkMode
                        ? 'bg-white/5 border-white/5 hover:border-orange-500/40 hover:bg-white/[0.08]'
                        : 'bg-slate-50 border-slate-200/80 hover:border-orange-500/40 hover:bg-white shadow-sm'
                    }`}
                  >
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center font-bold font-display shrink-0">
                        {item.avatarCode}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-bold text-[var(--text-main)] group-hover:text-orange-500 transition-colors">
                            {item.member.name}
                          </h4>
                          {item.activeCallsCount > 0 && (
                            <span className="inline-flex items-center gap-1 text-xs font-extrabold px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-500 border border-orange-500/20">
                              <ClipboardList size={10} />
                              {item.activeCallsCount} chamado(s)
                            </span>
                          )}
                          {item.negativePoints > 0 && (
                            <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-red-500/10 text-red-500 border border-red-500/20">
                              -{item.negativePoints} pts
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--text-muted)] font-medium mt-1 line-clamp-2">
                          <strong className="text-[var(--text-main)]">{item.primarySubject}:</strong> {item.reason}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                      <span className={`text-xs font-extrabold px-2.5 py-1 rounded-full border ${
                        item.risk === 'Alto' ? 'bg-red-500/10 text-red-500 border-red-500/20' : 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                      }`}>
                        Risco {item.risk}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-orange-500 group-hover:translate-x-0.5 transition-transform">
                        <Eye size={13} />
                        + Detalhes
                        <ChevronRight size={14} />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // ==========================================
  // VIEW: TEACHER
  // ==========================================
  const handleTrackAction = (track: TeacherTeachingTrack) => {
    if (track.actionKind === 'open_diario') {
      onNavigate?.('diario');
      return;
    }
    if (track.actionKind === 'create_activity') {
      if (track.subjectId && onTriggerTrackActivity) {
        onTriggerTrackActivity(track.subjectId, track.topics, track.title);
        return;
      }
      onNavigate?.('activities');
      return;
    }
    onNavigate?.('lessons');
  };

  const renderTeacherInsights = () => {
    const {
      monitoredStudentsCount,
      studentsNeedingAttentionCount,
      classAverageGrade,
      belowCutoffCount,
      averageFrequencyPercent,
      studentsAtLdbRiskCount,
      studentsNearLdbLimitCount,
      averageEngagementPct,
      criticalTopicsCount,
      hasAttendanceData,
      studentsWithDifficulty,
      studentsWithAbsences,
      difficultyTopics,
      engagementTopics,
      teachingTracks,
    } = teacherAnalytics;

    // ---- Derivados para o topo da tela (resumo, situação e números) ----
    type Tone = 'good' | 'warn' | 'bad' | 'muted';
    const topDifficultyTopic = difficultyTopics[0];
    const primaryTrack = teachingTracks[0];

    const classStatus: { tone: Exclude<Tone, 'muted'>; label: string } =
      studentsAtLdbRiskCount > 0 || belowCutoffCount >= 3
        ? { tone: 'bad', label: 'Turma em risco' }
        : studentsNeedingAttentionCount > 0
          ? { tone: 'warn', label: 'Turma em atenção' }
          : { tone: 'good', label: 'Turma em dia' };

    const summarySubline =
      aiClassInsight?.teachingRecommendations?.[0]?.description ||
      topDifficultyTopic?.observation ||
      'Os números abaixo vêm das atividades, provas e do diário de classe.';

    // Mesma base da frase principal: os alunos listados em "dificuldade".
    const criticalCount = studentsWithDifficulty.filter((s) => s.riskLevel === 'Crítico').length;
    const attentionOnly = Math.max(studentsNeedingAttentionCount - criticalCount, 0);
    const classDistribution = [
      { label: 'Situação crítica', count: criticalCount, bar: 'bg-bad' },
      { label: 'Em atenção', count: attentionOnly, bar: 'bg-warn' },
      { label: 'Em dia', count: Math.max(monitoredStudentsCount - studentsNeedingAttentionCount, 0), bar: 'bg-good' },
    ];

    const gradeTone: Tone =
      classAverageGrade === null ? 'muted' : classAverageGrade >= 7 ? 'good' : classAverageGrade >= 6 ? 'warn' : 'bad';
    const frequencyTone: Tone = !hasAttendanceData
      ? 'muted'
      : studentsAtLdbRiskCount > 0
        ? 'bad'
        : studentsNearLdbLimitCount > 0
          ? 'warn'
          : 'good';
    const engagementTone: Tone = averageEngagementPct >= 70 ? 'good' : averageEngagementPct >= 50 ? 'warn' : 'bad';

    const teacherKpis: { label: string; value: string; suffix?: string; tone: Tone; note: string }[] = [
      {
        label: 'Média da turma',
        value: formatarNota(classAverageGrade),
        suffix: '/ 10',
        tone: gradeTone,
        note: belowCutoffCount > 0 ? `${belowCutoffCount} médias abaixo de 6,0` : 'Nenhuma média abaixo de 6,0',
      },
      {
        label: 'Frequência média',
        value: `${averageFrequencyPercent.toFixed(1).replace('.', ',')}%`,
        tone: frequencyTone,
        note: !hasAttendanceData
          ? 'Sem chamadas lançadas'
          : studentsAtLdbRiskCount > 0
            ? `${studentsAtLdbRiskCount} abaixo de 75% (LDB)`
            : studentsNearLdbLimitCount > 0
              ? `${studentsNearLdbLimitCount} perto do limite`
              : 'Todos acima de 75%',
      },
      {
        label: 'Engajamento',
        value: `${averageEngagementPct}%`,
        tone: engagementTone,
        note: engagementTone === 'good' ? 'Turma participando' : 'Participação abaixo do esperado',
      },
      {
        label: 'Tópicos críticos',
        value: String(criticalTopicsCount),
        tone: criticalTopicsCount > 0 ? 'bad' : 'good',
        note: criticalTopicsCount > 0 ? topDifficultyTopic?.topic ?? 'Ver tópicos' : 'Nenhum tópico crítico',
      },
    ];

    const surfaceClass = 'bg-surface border-transparent';
    const innerCardClass = 'bg-surface-2 border-transparent hover:border-line';

    const showStudentsSection = teacherTab === 'visao_geral' || teacherTab === 'alunos';
    const showTopicsSection = teacherTab === 'visao_geral' || teacherTab === 'topicos';
    const showTracksSection = teacherTab === 'visao_geral' || teacherTab === 'trilhas';

    return (
      <div className="space-y-8">
        {/* Turma e abas */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <label className="flex flex-col gap-1.5 text-sm text-muted w-full sm:w-80">
            Turma / disciplina
            <span className="relative">
              <select
                value={teacherSubjectFilter}
                onChange={(e) => setTeacherSubjectFilter(e.target.value)}
                className="w-full appearance-none bg-surface border border-line rounded-lg min-h-11 pl-3 pr-10 text-[15px] text-fg focus:outline-none focus:border-accent cursor-pointer"
              >
                <option value="all">Todas as minhas disciplinas ({subjects.length})</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.code} · {sub.name}
                  </option>
                ))}
              </select>
              <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
            </span>
          </label>

          <div role="tablist" aria-label="Seções dos insights" className="inline-flex flex-wrap gap-1 p-1 rounded-lg bg-surface self-start lg:self-auto">
            {([
              { id: 'visao_geral', label: 'Visão geral' },
              { id: 'alunos', label: 'Alunos e faltas' },
              { id: 'topicos', label: 'Tópicos' },
              { id: 'trilhas', label: 'Trilhas de ensino' },
            ] as const).map((tab) => {
              const active = teacherTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTeacherTab(tab.id)}
                  className={`min-h-9 px-3.5 rounded-md text-sm transition-colors ${
                    active ? 'bg-surface-3 text-fg font-semibold' : 'text-muted hover:text-fg'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Resumo em uma frase + situação da turma */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <section className="lg:col-span-3 flex flex-col justify-center gap-4 py-1">
            <span
              className={`inline-flex self-start items-center gap-1.5 text-[13px] font-semibold px-2.5 py-1 rounded-full ${
                classStatus.tone === 'bad'
                  ? 'bg-bad-soft text-bad'
                  : classStatus.tone === 'warn'
                    ? 'bg-warn-soft text-warn'
                    : 'bg-good-soft text-good'
              }`}
            >
              {classStatus.tone === 'good' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
              {classStatus.label}
            </span>
            <p className="font-display font-bold text-3xl md:text-4xl leading-tight tracking-tight">
              {studentsNeedingAttentionCount > 0 ? (
                <>
                  <span className="relative inline-block whitespace-nowrap">
                    {studentsNeedingAttentionCount} {studentsNeedingAttentionCount === 1 ? 'aluno' : 'alunos'}
                    <svg
                      viewBox="0 0 200 14"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                      className="absolute -left-[2%] -bottom-2 w-[104%] h-3 overflow-visible"
                    >
                      <path
                        d="M3 9 C 40 3, 92 12, 140 6 S 192 8, 197 4"
                        fill="none"
                        stroke="var(--c-accent)"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    </svg>
                  </span>{' '}
                  {topDifficultyTopic
                    ? `${studentsNeedingAttentionCount === 1 ? 'precisa' : 'precisam'} de reforço em ${topDifficultyTopic.topic}.`
                    : `${studentsNeedingAttentionCount === 1 ? 'precisa' : 'precisam'} de atenção.`}
                </>
              ) : (
                'A turma está em dia.'
              )}
            </p>
            <p className="text-[17px] text-fg-2 max-w-xl">{summarySubline}</p>
            <div className="flex flex-wrap items-center gap-2.5">
              {primaryTrack && (
                <button
                  type="button"
                  onClick={() => handleTrackAction(primaryTrack)}
                  className="min-h-11 px-4 rounded-md bg-accent text-accent-fg font-semibold hover:bg-accent-hover transition-colors"
                >
                  {primaryTrack.actionKind === 'open_diario'
                    ? 'Abrir diário de classe'
                    : primaryTrack.actionKind === 'open_rooms'
                      ? 'Abrir salas'
                      : 'Criar atividade de reforço'}
                </button>
              )}
              {studentsNeedingAttentionCount > 0 && (
                <button
                  type="button"
                  onClick={() => setTeacherTab('alunos')}
                  className="min-h-11 px-2 font-semibold underline underline-offset-4 decoration-line hover:decoration-fg"
                >
                  Ver os alunos
                </button>
              )}
            </div>
          </section>

          <section className="lg:col-span-2 bg-surface rounded-xl p-6 flex flex-col gap-4">
            <h2 className="text-base font-bold">Situação da turma</h2>
            <div
              className="flex h-3.5 rounded-full overflow-hidden gap-0.5 bg-surface-3"
              role="img"
              aria-label={classDistribution.map((d) => `${d.count} ${d.label.toLowerCase()}`).join(', ')}
            >
              {classDistribution
                .filter((d) => d.count > 0)
                .map((d) => (
                  <span key={d.label} className={d.bar} style={{ flex: d.count }} />
                ))}
            </div>
            <ul className="flex flex-col gap-2">
              {classDistribution.map((d) => (
                <li key={d.label} className="flex items-center gap-2.5 text-[15px]">
                  <span className={`w-2.5 h-2.5 rounded-sm shrink-0 ${d.bar}`} />
                  <span className="flex-1 text-fg-2">{d.label}</span>
                  <span className="font-semibold">
                    {d.count} {d.count === 1 ? 'aluno' : 'alunos'}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Números principais, com cor de status */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {teacherKpis.map((k) => (
            <div key={k.label} className="bg-surface rounded-xl p-5 flex flex-col gap-1">
              <span className="text-sm text-muted">{k.label}</span>
              <span className="text-3xl font-semibold leading-tight">
                {k.value}
                {k.suffix && <span className="text-base font-medium text-muted ml-1">{k.suffix}</span>}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 text-[13px] font-semibold ${
                  k.tone === 'good' ? 'text-good' : k.tone === 'warn' ? 'text-warn' : k.tone === 'bad' ? 'text-bad' : 'text-muted'
                }`}
              >
                {k.tone === 'good' ? <CheckCircle2 size={14} /> : k.tone === 'muted' ? <Clock size={14} /> : <AlertCircle size={14} />}
                {k.note}
              </span>
            </div>
          ))}
        </div>

        {/* Bloco 1: Alunos com Mais Dificuldades & Alunos com Mais Faltas */}
        {showStudentsSection && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Alunos com Mais Dificuldades */}
            <div className={`border rounded-2xl p-6 md:p-8 space-y-5 ${surfaceClass}`}>
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--border)]">
                <div>
                  <h3 className="text-lg font-bold font-display text-[var(--text-main)] flex items-center gap-2">
                    <AlertCircle size={19} className="text-red-500" />
                    Alunos com Mais Dificuldades
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    Ordenados por menor média, lacunas em tópicos e pendências. Clique para abrir o perfil.
                  </p>
                </div>
                <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-red-500/10 text-red-500 border border-red-500/20 shrink-0">
                  {studentsWithDifficulty.length} aluno(s)
                </span>
              </div>

              {studentsWithDifficulty.length === 0 ? (
                <div
                  className={`p-8 border border-dashed rounded-2xl text-center space-y-2 ${
                    isDarkMode ? 'border-white/10 bg-white/[0.02]' : 'border-zinc-200 bg-slate-50'
                  }`}
                >
                  <CheckCircle2 size={24} className="mx-auto text-emerald-500" />
                  <p className="text-xs font-bold text-[var(--text-main)]">
                    Nenhum aluno com dificuldade crítica neste filtro
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {studentsWithDifficulty.map((student, idx) => {
                    const riskBadge =
                      student.riskLevel === 'Crítico'
                        ? 'bg-red-500/15 text-red-500 border-red-500/30'
                        : student.riskLevel === 'Alto'
                          ? 'bg-orange-500/15 text-orange-500 border-orange-500/30'
                          : 'bg-amber-500/15 text-amber-500 border-amber-500/30';

                    return (
                      <button
                        key={student.id}
                        type="button"
                        onClick={() => setSelectedStudentForProfile(student.member)}
                        className={`w-full text-left border rounded-2xl p-4 transition-all cursor-pointer group space-y-2.5 ${innerCardClass}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-red-500/15 text-red-500 flex items-center justify-center font-extrabold text-xs shrink-0">
                              #{idx + 1} {student.avatarInitials}
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="text-sm font-bold text-[var(--text-main)] group-hover:text-orange-500 transition-colors truncate">
                                  {student.name}
                                </h4>
                                <span
                                  className={`text-xs font-extrabold px-2 py-0.5 rounded-full border ${riskBadge}`}
                                >
                                  {student.riskLevel}
                                </span>
                              </div>
                              <p className="text-xs font-semibold text-[var(--text-muted)] truncate">
                                {student.subjectName} • {student.situacaoLabel}
                              </p>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <p className="text-base font-extrabold font-display text-[var(--text-main)]">
                              {formatarNota(student.averageGrade)}
                              <span className="text-xs font-semibold text-[var(--text-muted)] ml-0.5">
                                /10
                              </span>
                            </p>
                            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-orange-500">
                              <Eye size={11} /> Perfil
                            </span>
                          </div>
                        </div>

                        <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                          {student.primaryReason}
                        </p>

                        {(student.criticalTopics.length > 0 ||
                          student.pendingActivities > 0 ||
                          student.activeCallsCount > 0) && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            {student.criticalTopics.map((topic) => (
                              <span
                                key={topic}
                                className={`text-xs font-bold px-2 py-0.5 rounded-lg border ${
                                  isDarkMode
                                    ? 'bg-red-500/10 border-red-500/20 text-red-300'
                                    : 'bg-red-50 border-red-200 text-red-700'
                                }`}
                              >
                                {topic}
                              </span>
                            ))}
                            {student.pendingActivities > 0 && (
                              <span className="text-xs font-bold px-2 py-0.5 rounded-lg bg-amber-500/10 text-amber-500 border border-amber-500/20">
                                {student.pendingActivities} pendência(s)
                              </span>
                            )}
                            {student.activeCallsCount > 0 && (
                              <span className="text-xs font-bold px-2 py-0.5 rounded-lg bg-orange-500/10 text-orange-500 border border-orange-500/20">
                                {student.activeCallsCount} chamado(s)
                              </span>
                            )}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Alunos com Mais Faltas */}
            <div className={`border rounded-2xl p-6 md:p-8 space-y-5 ${surfaceClass}`}>
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--border)]">
                <div>
                  <h3 className="text-lg font-bold font-display text-[var(--text-main)] flex items-center gap-2">
                    <UserX size={19} className="text-orange-500" />
                    Alunos com Mais Faltas
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    Frequência apurada no Diário de Classe conforme mínimo legal de 75% (LDB).
                  </p>
                </div>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('diario')}
                    className="text-xs font-bold text-orange-500 hover:text-orange-400 inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <span>Abrir Diário</span>
                    <ArrowUpRight size={14} />
                  </button>
                )}
              </div>

              {studentsWithAbsences.length === 0 ? (
                <div
                  className={`p-8 border border-dashed rounded-2xl text-center space-y-2.5 ${
                    isDarkMode ? 'border-white/10 bg-white/[0.02]' : 'border-zinc-200 bg-slate-50'
                  }`}
                >
                  <CheckCircle size={24} className="mx-auto text-emerald-500" />
                  <p className="text-xs font-bold text-[var(--text-main)]">
                    Nenhuma falta registrada até o momento
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Registre chamadas no Diário de Classe para acompanhar alertas de frequência LDB.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {studentsWithAbsences.map((student) => {
                    const isLdbRisk = student.ldbStatus === 'RISCO_LDB';
                    const isNear = student.ldbStatus === 'PROXIMO_LIMITE';
                    const statusBadgeClass = isLdbRisk
                      ? 'bg-red-500/15 text-red-500 border-red-500/30'
                      : isNear
                        ? 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                        : 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30';
                    const barColor = isLdbRisk
                      ? 'bg-red-500'
                      : isNear
                        ? 'bg-amber-500'
                        : 'bg-emerald-500';
                    const statusLabel = isLdbRisk
                      ? 'Risco LDB (< 75%)'
                      : isNear
                        ? 'Atenção (< 80%)'
                        : 'Regular';

                    return (
                      <div
                        key={student.id}
                        onClick={() =>
                          student.member && setSelectedStudentForProfile(student.member)
                        }
                        className={`border rounded-2xl p-4 transition-all space-y-3 ${
                          student.member ? 'cursor-pointer' : ''
                        } ${innerCardClass}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-xs shrink-0 ${
                                isLdbRisk
                                  ? 'bg-red-500/15 text-red-500'
                                  : 'bg-orange-500/15 text-orange-500'
                              }`}
                            >
                              {student.avatarInitials}
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="text-sm font-bold text-[var(--text-main)] truncate">
                                  {student.name}
                                </h4>
                                <span
                                  className={`text-xs font-extrabold px-2 py-0.5 rounded-full border ${statusBadgeClass}`}
                                >
                                  {statusLabel}
                                </span>
                              </div>
                              <p className="text-xs font-semibold text-[var(--text-muted)] truncate">
                                {student.subjectName}
                                {student.matricula ? ` • Mat. ${student.matricula}` : ''}
                              </p>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-sm font-extrabold text-red-500">
                              {student.totalFaltas} falta(s)
                            </span>
                            {student.totalFaltasJustificadas > 0 && (
                              <p className="text-xs font-bold text-[var(--text-muted)]">
                                +{student.totalFaltasJustificadas} FJ abonada(s)
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="h-1.5 w-full rounded-full bg-zinc-500/20 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${barColor}`}
                              style={{
                                width: `${Math.min(100, Math.max(0, student.percentualFrequencia))}%`,
                              }}
                            />
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[var(--text-muted)]">
                            <span>
                              Frequência:{' '}
                              <strong className="text-[var(--text-main)]">
                                {student.percentualFrequencia.toFixed(1).replace('.', ',')}%
                              </strong>
                            </span>
                            <span>
                              Presenças:{' '}
                              <strong className="text-[var(--text-main)]">
                                {student.totalPresencas}/{student.totalAulasLancadas}
                              </strong>
                            </span>
                            {student.averageGrade !== null && (
                              <span>
                                Média:{' '}
                                <strong className="text-[var(--text-main)]">
                                  {formatarNota(student.averageGrade)}
                                </strong>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Bloco 2: Tópicos com Maior Dificuldade & Maior Engajamento */}
        {showTopicsSection && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Tópicos de Maior Dificuldade */}
            <div className={`border rounded-2xl p-6 md:p-8 space-y-5 ${surfaceClass}`}>
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--border)]">
                <div>
                  <h4 className="text-lg font-bold font-display text-[var(--text-main)] flex items-center gap-2">
                    <ThumbsDown size={18} className="text-red-500" />
                    Tópicos com Maior Dificuldade
                  </h4>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    Conteúdos com maior concentração de erros e necessidade de reforço.
                  </p>
                </div>
              </div>

              {difficultyTopics.length === 0 ? (
                <div
                  className={`p-8 border border-dashed rounded-2xl text-center text-xs text-[var(--text-muted)] ${
                    isDarkMode ? 'border-white/10 bg-white/[0.02]' : 'border-zinc-200 bg-slate-50'
                  }`}
                >
                  Sem tópicos avaliados nesta seleção ainda.
                </div>
              ) : (
                <div className="space-y-3">
                  {difficultyTopics.map((topicItem) => (
                    <div
                      key={topicItem.id}
                      className={`border rounded-2xl p-4 space-y-2.5 transition-all ${innerCardClass}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h5 className="text-sm font-bold text-[var(--text-main)]">
                              {topicItem.topic}
                            </h5>
                            {topicItem.source === 'ia' && (
                              <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-orange-500/15 text-orange-500 border border-orange-500/25">
                                Gemini AI
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-semibold text-[var(--text-muted)]">
                            {topicItem.subjectName}
                          </p>
                        </div>

                        <span className="text-xs font-extrabold text-red-500 bg-red-500/10 border border-red-500/20 px-2.5 py-1 rounded-full shrink-0">
                          Média {formatarNota(topicItem.averageScoreOn10)} / 10
                        </span>
                      </div>

                      <div className="h-1.5 w-full rounded-full bg-zinc-500/20 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-red-500 transition-all"
                          style={{
                            width: `${Math.min(100, Math.max(8, topicItem.difficultyPct))}%`,
                          }}
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)] font-medium">
                        <span>{topicItem.observation}</span>
                        <span className="font-extrabold text-red-500 shrink-0">
                          {topicItem.difficultyPct}% dificuldade
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Tópicos de Maior Engajamento */}
            <div className={`border rounded-2xl p-6 md:p-8 space-y-5 ${surfaceClass}`}>
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--border)]">
                <div>
                  <h4 className="text-lg font-bold font-display text-[var(--text-main)] flex items-center gap-2">
                    <ThumbsUp size={18} className="text-emerald-500" />
                    Tópicos com Maior Engajamento
                  </h4>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    Assuntos com maior taxa de conclusão, participação e domínio pela turma.
                  </p>
                </div>
              </div>

              {engagementTopics.length === 0 ? (
                <div
                  className={`p-8 border border-dashed rounded-2xl text-center text-xs text-[var(--text-muted)] ${
                    isDarkMode ? 'border-white/10 bg-white/[0.02]' : 'border-zinc-200 bg-slate-50'
                  }`}
                >
                  Sem métricas de engajamento por tópico nesta seleção ainda.
                </div>
              ) : (
                <div className="space-y-3">
                  {engagementTopics.map((topicItem) => (
                    <div
                      key={topicItem.id}
                      className={`border rounded-2xl p-4 space-y-2.5 transition-all ${innerCardClass}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h5 className="text-sm font-bold text-[var(--text-main)]">
                              {topicItem.topic}
                            </h5>
                            {topicItem.source === 'ia' && (
                              <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-orange-500/15 text-orange-500 border border-orange-500/25">
                                Gemini AI
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-semibold text-[var(--text-muted)]">
                            {topicItem.subjectName}
                          </p>
                        </div>

                        <span className="text-xs font-extrabold text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full shrink-0">
                          {topicItem.engagementPct}% Engajamento
                        </span>
                      </div>

                      <div className="h-1.5 w-full rounded-full bg-zinc-500/20 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all"
                          style={{
                            width: `${Math.min(100, Math.max(8, topicItem.engagementPct))}%`,
                          }}
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)] font-medium">
                        <span>{topicItem.observation}</span>
                        <span className="font-extrabold text-emerald-500 shrink-0">
                          Média {formatarNota(topicItem.averageScoreOn10)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Bloco 3: Recomendações com Trilhas de Ensino */}
        {showTracksSection && (
          <div
            className={`border rounded-2xl p-6 md:p-8 relative overflow-hidden space-y-6 ${
              isDarkMode
                ? 'glass border-orange-500/20 bg-orange-600/[0.06]'
                : 'bg-white border-orange-500/20 shadow-xl'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border)]">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-orange-500/15 text-orange-500 rounded-2xl shrink-0">
                  <Compass size={22} />
                </div>
                <div>
                  <h3 className="text-xl font-bold font-display text-[var(--text-main)]">
                    Recomendações com Trilhas de Ensino
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    {aiClassInsight
                      ? 'Trilhas acionáveis combinando métricas da turma e análise via Gemini AI.'
                      : 'Planos de ação sequenciais baseados em dificuldades, frequência LDB e engajamento.'}
                  </p>
                </div>
              </div>

              <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-orange-500/10 text-orange-500 border border-orange-500/20 self-start sm:self-auto">
                {teachingTracks.length} trilha(s) sugerida(s)
              </span>
            </div>

            {teachingTracks.length === 0 ? (
              <div
                className={`p-8 border border-dashed rounded-2xl text-center text-xs text-[var(--text-muted)] ${
                  isDarkMode ? 'border-white/10 bg-white/[0.02]' : 'border-zinc-200 bg-slate-50'
                }`}
              >
                Adicione disciplinas, atividades ou chamadas para gerar trilhas de ensino personalizadas.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {teachingTracks.map((track) => {
                  const priorityBadge =
                    track.priority === 'Alta'
                      ? 'bg-red-500/15 text-red-500 border-red-500/30'
                      : track.priority === 'Média'
                        ? 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                        : 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30';

                  return (
                    <div
                      key={track.id}
                      className={`border rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all ${innerCardClass}`}
                    >
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-orange-500/15 text-orange-500 border border-orange-500/25 inline-flex items-center gap-1">
                              <Lightbulb size={11} />
                              {track.category}
                            </span>
                            <span
                              className={`text-xs font-extrabold px-2 py-0.5 rounded-full border ${priorityBadge}`}
                            >
                              Prioridade {track.priority}
                            </span>
                          </div>

                          <span className="text-xs font-semibold text-[var(--text-muted)] inline-flex items-center gap-1">
                            <Clock size={12} className="text-orange-500" />
                            {track.estimatedDuration}
                          </span>
                        </div>

                        <div>
                          <h4 className="text-base font-bold text-[var(--text-main)]">
                            {track.title}
                          </h4>
                          <p className="text-xs font-bold text-orange-500 mt-0.5">
                            {track.subjectName} • Público: {track.targetAudience}
                          </p>
                          <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
                            {track.summary}
                          </p>
                        </div>

                        {track.topics.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {track.topics.map((t) => (
                              <span
                                key={t}
                                className={`text-xs font-bold px-2.5 py-0.5 rounded-lg border ${
                                  isDarkMode
                                    ? 'bg-white/5 border-white/10 text-zinc-200'
                                    : 'bg-white border-zinc-200 text-zinc-700'
                                }`}
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Etapas numeradas da trilha */}
                        <div className="space-y-2.5 pt-1">
                          {track.steps.map((step) => (
                            <div
                              key={step.stepNumber}
                              className={`flex items-start gap-3 p-2.5 rounded-xl border ${
                                isDarkMode
                                  ? 'bg-black/20 border-white/5'
                                  : 'bg-white border-zinc-200/80'
                              }`}
                            >
                              <div className="w-6 h-6 rounded-lg bg-orange-500 text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                                {step.stepNumber}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-[var(--text-main)]">
                                  {step.label}
                                </p>
                                <p className="text-xs text-[var(--text-muted)] leading-snug">
                                  {step.detail}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[var(--border)]">
                        <p className="text-xs font-semibold text-[var(--text-muted)]">
                          <strong className="text-[var(--text-main)]">Meta:</strong>{' '}
                          {track.expectedOutcome}
                        </p>

                        <button
                          type="button"
                          onClick={() => handleTrackAction(track)}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-extrabold transition-all cursor-pointer shrink-0 shadow-sm"
                        >
                          {track.actionKind === 'open_diario' ? (
                            <>
                              <ClipboardList size={13} />
                              <span>Abrir Diário</span>
                            </>
                          ) : (
                            <>
                              <PlusCircle size={13} />
                              <span>Gerar Atividade da Trilha</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  // ==========================================
  // VIEW: STUDENT
  // ==========================================
  const renderStudentInsights = () => {
    // Calculando estatísticas do próprio aluno
    const doneActivities = activities.filter(a => a.status === 'Concluída');
    const avgScore = doneActivities.length > 0
      ? (doneActivities.reduce((acc, a) => acc + a.totalPoints, 0) / doneActivities.reduce((acc, a) => acc + a.totalPoints, 0)) * 10
      : 8.5;

    return (
      <div className="space-y-8">
        {/* Cards Informativos Aluno */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass border border-[var(--border)] rounded-3xl p-6 flex items-center gap-6">
            <div className="p-4 rounded-2xl bg-orange-500/10 text-orange-500">
              <Award size={24} />
            </div>
            <div>
              <p className="text-xs font-extrabold text-[var(--text-muted)]">Seu Desempenho Médio</p>
              <h4 className="text-2xl font-black text-[var(--text-main)] mt-1">{avgScore.toFixed(1)} / 10</h4>
              <p className="text-xs text-emerald-500 font-bold mt-0.5">Consistente com a meta</p>
            </div>
          </div>

          <div className="glass border border-[var(--border)] rounded-3xl p-6 flex items-center gap-6">
            <div className="p-4 rounded-2xl bg-emerald-500/10 text-emerald-500">
              <CheckCircle size={24} />
            </div>
            <div>
              <p className="text-xs font-extrabold text-[var(--text-muted)]">Atividades Concluídas</p>
              <h4 className="text-2xl font-black text-[var(--text-main)] mt-1">{doneActivities.length}</h4>
              <p className="text-xs text-[var(--text-muted)] font-bold mt-0.5">De um total de {activities.length}</p>
            </div>
          </div>

          <div className="glass border border-[var(--border)] rounded-3xl p-6 flex items-center gap-6">
            <div className="p-4 rounded-2xl bg-blue-500/10 text-blue-500">
              <TrendingUp size={24} />
            </div>
            <div>
              <p className="text-xs font-extrabold text-[var(--text-muted)]">Foco Sugerido</p>
              <h4 className="text-2xl font-black text-[var(--text-main)] mt-1">18 horas</h4>
              <p className="text-xs text-emerald-500 font-bold mt-0.5">
                {aiStudentInsight?.estimatedStudyFocus || 'Foco principal: front-end'}
              </p>
            </div>
          </div>
        </div>

        {/* Forças e Pontos a Melhorar */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="glass border border-[var(--border)] rounded-2xl p-8 space-y-6">
            <h3 className="text-lg font-bold font-display text-emerald-500 flex items-center gap-2">
              <ThumbsUp size={20} />
              Pontos Fortes
            </h3>
            {aiStudentInsight?.strengths?.length ? (
              <ul className="space-y-3">
                {aiStudentInsight.strengths.map((item, idx) => (
                  <li key={idx} className="text-xs text-[var(--text-muted)] leading-relaxed">
                    <strong className="text-[var(--text-main)]">{item.topic}:</strong> {item.description}{' '}
                    <span className="italic opacity-80">({item.evidence})</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                Você tem demonstrado excelente raciocínio em tarefas de <strong>lógica de programação</strong> e <strong>layout responsivo</strong>. Suas entregas nessas matérias mantêm médias superiores a 9.2.
              </p>
            )}
          </div>

          <div className="glass border border-[var(--border)] rounded-2xl p-8 space-y-6">
            <h3 className="text-lg font-bold font-display text-orange-500 flex items-center gap-2">
              <AlertCircle size={20} />
              Pontos de Foco
            </h3>
            {aiStudentInsight?.focusAreas?.length ? (
              <ul className="space-y-3">
                {aiStudentInsight.focusAreas.map((item, idx) => (
                  <li key={idx} className="text-xs text-[var(--text-muted)] leading-relaxed">
                    <strong className="text-[var(--text-main)]">{item.topic}:</strong> {item.description}{' '}
                    <span className="text-orange-500 font-semibold">Ação: {item.recommendedAction}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                Você teve maior tempo de resposta e menor pontuação média em conceitos de <strong>banco de dados relacional</strong>. Recomendamos rever as videoaulas de chaves primárias e relacionamentos.
              </p>
            )}
          </div>
        </div>

        {aiStudentInsight && (
          <div className="glass border border-orange-500/15 rounded-2xl p-8 space-y-4">
            <div className="flex items-center gap-2 text-xs font-extrabold text-orange-500">
              <Sparkles size={16} />
              Plano Personalizado de Estudos (Gemini AI)
            </div>
            <p className="text-sm text-[var(--text-main)] leading-relaxed">
              {aiStudentInsight.overallSummary}
            </p>
            <ul className="list-disc list-inside text-xs text-[var(--text-muted)] space-y-1.5">
              {aiStudentInsight.studyRecommendations.map((rec, i) => (
                <li key={i}>{rec}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  };

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-8 pb-12"
    >
      {/* Header */}
      <Header 
        title="Insights"
        userRole={userRole}
        subtitle={userRole === 'student' ? 'Seu desempenho e onde focar agora.' : 'Como a turma está indo e onde agir primeiro.'}
        userName={userName}
        onProfileClick={onProfileClick}
        notifications={notifications}
        onRemoveNotification={onRemoveNotification}
        onMarkAsRead={onMarkAsRead}
      />

      {/* Análise com IA */}
      <div className="flex flex-wrap items-center justify-end gap-2 -mt-4">
        <button
          type="button"
          onClick={() => handleGenerateInsights(false)}
          disabled={aiLoading}
          className="min-h-11 px-4 rounded-md bg-surface text-fg font-semibold hover:bg-surface-2 inline-flex items-center gap-2 transition-colors disabled:opacity-50"
        >
          {aiLoading ? <Loader2 size={16} className="animate-spin text-accent" /> : <Sparkles size={16} className="text-accent" />}
          {aiLoading ? 'Analisando…' : 'Gerar análise com IA'}
        </button>
        {(aiStudentInsight || aiClassInsight) && (
          <button
            type="button"
            onClick={() => handleGenerateInsights(true)}
            disabled={aiLoading}
            title="Gerar de novo, sem usar o cache"
            aria-label="Gerar análise de novo"
            className="w-11 h-11 rounded-md bg-surface text-muted hover:text-fg inline-flex items-center justify-center transition-colors disabled:opacity-50"
          >
            <RefreshCw size={16} className={aiLoading ? 'animate-spin' : ''} />
          </button>
        )}
      </div>

      {aiError && (
        <div className="p-4 rounded-lg bg-warn-soft text-warn text-sm font-semibold flex items-center gap-2">
          <AlertCircle size={16} className="shrink-0" />
          <span>{aiError}. Mostrando os dados já registrados.</span>
        </div>
      )}

      {/* Conteúdo Dinâmico por Role */}
      <motion.div variants={itemVariants}>
        {isAdminRole && renderAdminInsights()}
        {userRole === 'teacher' && renderTeacherInsights()}
        {userRole === 'student' && renderStudentInsights()}
      </motion.div>

      {/* Modal de Perfil do Aluno (carregado sob demanda somente quando aberto) */}
      <StudentProfileModal
        student={selectedStudentForProfile}
        isOpen={Boolean(selectedStudentForProfile)}
        onClose={() => setSelectedStudentForProfile(null)}
        subjects={subjects}
        classes={classes}
        activities={activities}
        isDarkMode={isDarkMode}
      />
    </motion.div>
  );
}
