import { useState, useEffect, Dispatch, SetStateAction } from 'react';
import {
  Clock,
  Plus,
  Trash2,
  ChevronRight,
  FileText,
  ChevronDown,
  BookOpen,
  ArrowLeft,
  Users,
  User,
  School,
  GraduationCap,
  Lock,
  Timer,
  Play,
  History,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Activity, AuthUser, Exam, Notification, PendingActivityCreation, SchoolMember, Subject } from '../types';
import Header from '../components/layout/Header';
import { getTimeRemaining, formatDate } from '../utils/dateUtils';
import ConfirmationModal from '../components/ui/ConfirmationModal';
import ActivityCreationModal from '../components/modals/ActivityCreationModal';
import { adminService } from '../lib/adminService';

interface ActivitiesProps {
  activities: Activity[];
  setActivities: Dispatch<SetStateAction<Activity[]>>;
  exams?: Exam[];
  setExams?: Dispatch<SetStateAction<Exam[]>>;
  onStartActivity: (id: string) => void;
  onStartExam?: (id: string) => void;
  canCreate?: boolean;
  onAddActivity?: (title: string) => void;
  userName: string;
  notifications: Notification[];
  onRemoveNotification: (id: string) => void;
  onMarkAsRead: (id: string) => void;
  onProfileClick: () => void;
  selectedAdminSubjectId?: string | null;
  setSelectedAdminSubjectId?: (id: string | null) => void;
  subjects?: Subject[];
  schoolMembers?: SchoolMember[];
  currentUser?: AuthUser | null;
  pendingActivityCreation?: PendingActivityCreation | null;
  onClearPendingActivityCreation?: () => void;
  onNavigate?: (section: string) => void;
  userRole?: string;
  onReload?: () => void;
  isDarkMode: boolean;
}

const Activities = ({
  activities,
  setActivities,
  exams = [],
  setExams,
  onStartActivity,
  onStartExam,
  canCreate,
  userName,
  notifications,
  onRemoveNotification,
  onMarkAsRead,
  onProfileClick,
  selectedAdminSubjectId,
  setSelectedAdminSubjectId,
  subjects = [],
  schoolMembers = [],
  currentUser,
  pendingActivityCreation,
  onClearPendingActivityCreation,
  userRole,
  onReload,
  isDarkMode,
}: ActivitiesProps) => {
  // ==========================================
  // ESTADOS LOCAIS
  // ==========================================
  const [activeTab, setActiveTab] = useState<'pendentes' | 'concluidas'>('pendentes');
  const [typeFilter, setTypeFilter] = useState<'todas' | 'atividades' | 'provas'>('todas');
  const [itemToDelete, setItemToDelete] = useState<{ id: string; kind: 'activity' | 'exam' } | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createModalMode, setCreateModalMode] = useState<'activity' | 'exam'>('activity');
  const [modalInitialData, setModalInitialData] = useState<PendingActivityCreation | null>(null);
  const [countdowns, setCountdowns] = useState<Record<string, string>>({});
  const [selectedHistoryExam, setSelectedHistoryExam] = useState<Exam | null>(null);

  const isAdminView = setSelectedAdminSubjectId !== undefined;
  const isTeacherOrAdmin = userRole === 'teacher' || userRole === 'admin' || userRole === 'super_admin';

  useEffect(() => {
    if (pendingActivityCreation?.openModal) {
      if (pendingActivityCreation.subjectId && setSelectedAdminSubjectId) {
        setSelectedAdminSubjectId(pendingActivityCreation.subjectId);
      }
      setCreateModalMode(pendingActivityCreation.mode || 'activity');
      setModalInitialData(pendingActivityCreation);
      setIsCreateModalOpen(true);
      onClearPendingActivityCreation?.();
    }
  }, [pendingActivityCreation]);

  const handleOpenActivityCreator = () => {
    setCreateModalMode('activity');
    setModalInitialData(
      selectedAdminSubjectId
        ? { openModal: true, mode: 'activity', triggeredByAI: false, subjectId: selectedAdminSubjectId }
        : { openModal: true, mode: 'activity', triggeredByAI: false },
    );
    setIsCreateModalOpen(true);
  };

  const handleOpenExamCreator = () => {
    setCreateModalMode('exam');
    setModalInitialData(
      selectedAdminSubjectId
        ? { openModal: true, mode: 'exam', triggeredByAI: false, subjectId: selectedAdminSubjectId }
        : { openModal: true, mode: 'exam', triggeredByAI: false },
    );
    setIsCreateModalOpen(true);
  };

  const handleActivityCreated = (created: Activity) => {
    setActivities((prev) => [created, ...prev]);
    if (created.subjectId && setSelectedAdminSubjectId) {
      setSelectedAdminSubjectId(created.subjectId);
    }
  };

  const handleExamCreated = (created: Exam) => {
    setExams?.((prev) => [created, ...prev]);
    if (created.subjectId && setSelectedAdminSubjectId) {
      setSelectedAdminSubjectId(created.subjectId);
    }
    if (currentUser?.institutionId) {
      onReload?.();
    }
  };

  // ==========================================
  // MANIPULAÇÃO DE DADOS (EXCLUIR)
  // ==========================================
  const confirmDelete = async () => {
    if (!itemToDelete) return;
    // Modo demo (sem instituição): os itens são de exemplo, então só some da tela.
    if (!currentUser?.institutionId) {
      if (itemToDelete.kind === 'activity') {
        setActivities((prev) => prev.filter((a) => a.id !== itemToDelete.id));
      } else {
        setExams?.((prev) => prev.filter((e) => e.id !== itemToDelete.id));
      }
      setItemToDelete(null);
      return;
    }
    if (itemToDelete.kind === 'activity') {
      const res = await adminService.deleteActivity(itemToDelete.id);
      if (!res.error) {
        setActivities((prev) => prev.filter((a) => a.id !== itemToDelete.id));
        onReload?.();
      } else {
        alert('Erro ao excluir: ' + res.error);
      }
    } else {
      const res = await adminService.deleteExam(itemToDelete.id);
      if (!res.error) {
        setExams?.((prev) => prev.filter((e) => e.id !== itemToDelete.id));
        onReload?.();
      } else {
        alert('Erro ao excluir: ' + res.error);
      }
    }
    setItemToDelete(null);
  };

  // ==========================================
  // FILTRAGEM DE ATIVIDADES, PROVAS E COUNTDOWN
  // ==========================================
  const rawFilteredActivities = isAdminView
    ? (selectedAdminSubjectId ? activities.filter((a) => a.subjectId === selectedAdminSubjectId) : activities)
    : activities;

  const rawFilteredExams = isAdminView
    ? (selectedAdminSubjectId ? exams.filter((e) => e.subjectId === selectedAdminSubjectId) : exams)
    : exams;

  const getExamLifecycle = (exam: Exam, refNow: Date) => {
    const deadline = new Date(exam.deadlineDate);
    const start = exam.startDate ? new Date(exam.startDate) : null;
    const isScheduled = isTeacherOrAdmin && Boolean(start && start > refNow && deadline > refNow);
    const isExpired = isTeacherOrAdmin
      ? deadline <= refNow
      : exam.status === 'Encerrada' || (exam.status === 'Disponível' && deadline <= refNow);
    const isCompleted = !isTeacherOrAdmin && exam.status === 'Concluída';
    const isActive = !isScheduled && !isExpired && !isCompleted && (isTeacherOrAdmin || exam.status === 'Disponível');
    return { isScheduled, isExpired, isCompleted, isActive };
  };

  useEffect(() => {
    const calcCountdowns = () => {
      const refNow = new Date();
      const updated: Record<string, string> = {};

      rawFilteredExams.forEach((exam) => {
        const { isScheduled, isActive } = getExamLifecycle(exam, refNow);
        if (isActive) {
          const diffMs = new Date(exam.deadlineDate).getTime() - Date.now();
          if (diffMs <= 0) {
            updated[exam.id] = 'Encerrado';
            return;
          }
          const totalSec = Math.floor(diffMs / 1000);
          const h = Math.floor(totalSec / 3600);
          const m = Math.floor((totalSec % 3600) / 60);
          const s = totalSec % 60;
          if (h > 0) updated[exam.id] = `${h}h ${m}min restantes`;
          else if (m > 0) updated[exam.id] = `Encerra em ${m}min ${s}s`;
          else updated[exam.id] = `Encerra em ${s}s`;
        } else if (isScheduled && exam.startDate) {
          const diffMs = new Date(exam.startDate).getTime() - Date.now();
          if (diffMs <= 0) {
            updated[exam.id] = 'Iniciando...';
            return;
          }
          const totalSec = Math.floor(diffMs / 1000);
          const h = Math.floor(totalSec / 3600);
          const m = Math.floor((totalSec % 3600) / 60);
          const s = totalSec % 60;
          if (h > 0) updated[exam.id] = `Começa em ${h}h ${m}min`;
          else if (m > 0) updated[exam.id] = `Começa em ${m}min ${s}s`;
          else updated[exam.id] = `Começa em ${s}s`;
        }
      });

      setCountdowns(updated);
    };

    calcCountdowns();
    const interval = setInterval(calcCountdowns, 1000);
    return () => clearInterval(interval);
  }, [exams, selectedAdminSubjectId, userRole]);

  const now = new Date();

  const tabFilteredActivities = rawFilteredActivities.filter((a) =>
    isTeacherOrAdmin ? true : activeTab === 'pendentes' ? a.status !== 'Concluída' : a.status === 'Concluída',
  );

  const tabFilteredExams = rawFilteredExams.filter((e) => {
    if (isTeacherOrAdmin) return true;
    const { isCompleted, isExpired } = getExamLifecycle(e, now);
    return activeTab === 'pendentes' ? !isCompleted && !isExpired : isCompleted || isExpired;
  });

  const pendingTotalCount =
    rawFilteredActivities.filter((a) => a.status !== 'Concluída').length +
    rawFilteredExams.filter((e) => {
      const { isCompleted, isExpired } = getExamLifecycle(e, now);
      return !isCompleted && !isExpired;
    }).length;

  const completedTotalCount =
    rawFilteredActivities.filter((a) => a.status === 'Concluída').length +
    rawFilteredExams.filter((e) => {
      const { isCompleted, isExpired } = getExamLifecycle(e, now);
      return isCompleted || isExpired;
    }).length;

  const visibleActivities = typeFilter === 'provas' ? [] : tabFilteredActivities;
  const visibleExams = typeFilter === 'atividades' ? [] : tabFilteredExams;

  const unifiedItems = [
    ...visibleActivities.map((act) => ({
      kind: 'activity' as const,
      id: `act-${act.id}`,
      sortTime: new Date(act.createdAt || act.startDate || act.deadlineDate).getTime() || 0,
      activity: act,
    })),
    ...visibleExams.map((exam) => ({
      kind: 'exam' as const,
      id: `exam-${exam.id}`,
      sortTime: new Date(exam.startDate || exam.deadlineDate).getTime() || 0,
      exam,
    })),
  ].sort((a, b) => b.sortTime - a.sortTime);

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.08 },
    },
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 300, damping: 24 } },
  };

  const renderCreationButtons = () => {
    if (!canCreate) return null;
    return (
      <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
        <motion.button


          onClick={handleOpenActivityCreator}
          className="sidebar-grad text-white px-5 py-3 rounded-2xl font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-xl transition-all flex-1 md:flex-none justify-center cursor-pointer"
        >
          <Plus size={17} />
          Criar Atividade
        </motion.button>
        <motion.button


          onClick={handleOpenExamCreator}
          className={`px-5 py-3 rounded-2xl font-extrabold text-xs sm:text-sm flex items-center gap-2 border transition-all flex-1 md:flex-none justify-center cursor-pointer ${
            isDarkMode
              ? 'bg-orange-500/15 border-orange-500/40 text-orange-400 hover:bg-orange-500/25'
              : 'bg-orange-50 border-orange-500/40 text-orange-600 hover:bg-orange-100'
          }`}
        >
          <GraduationCap size={17} />
          Criar Prova
        </motion.button>
      </div>
    );
  };

  // ==========================================
  // RENDERIZAÇÃO DO COMPONENTE
  // ==========================================
  return (
    <div className="space-y-8">
      {/* Cabeçalho da Página */}
      <Header
        title="Atividades"
        subtitle="Gerencie suas atividades, provas e prazos acadêmicos."
        userName={userName}
        userRole={userRole}
        onProfileClick={onProfileClick}
        notifications={notifications}
        onRemoveNotification={onRemoveNotification}
        onMarkAsRead={onMarkAsRead}
      />

      {/* Seletor de Turma Dropdown + Botões de Criação para Administrador / Professor */}
      {isAdminView && setSelectedAdminSubjectId && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`border rounded-2xl p-5 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 transition-all duration-300 ${
            isDarkMode ? 'glass border-[var(--border)]' : 'bg-white border-zinc-200/80 shadow-md'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-orange-500/10 text-orange-500 rounded-xl flex items-center justify-center shrink-0">
              <BookOpen size={20} />
            </div>
            <div>
              <p className="text-xs font-extrabold text-[var(--text-muted)]">Filtro de Gestão</p>
              <h4 className="text-sm font-bold text-[var(--text-main)]">Selecione uma Disciplina / Turma</h4>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative w-full sm:w-72">
              <select
                value={selectedAdminSubjectId || 'all'}
                onChange={(e) => setSelectedAdminSubjectId(e.target.value === 'all' ? null : e.target.value)}
                className="w-full h-11 bg-[var(--bg-card)] border border-[var(--border)] rounded-xl py-2.5 px-4 text-xs font-bold text-[var(--text-main)] appearance-none pr-10 focus:outline-none focus:border-orange-500/50 transition-all cursor-pointer"
              >
                <option value="all">Ver Todas as Turmas (Grid)</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.code} — {sub.name}
                  </option>
                ))}
              </select>
              <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
            </div>
            {renderCreationButtons()}
          </div>
        </motion.div>
      )}

      {/* Botão de Voltar quando uma turma específica está selecionada */}
      {isAdminView && selectedAdminSubjectId !== null && setSelectedAdminSubjectId && (() => {
        const currentSub = subjects.find((s) => s.id === selectedAdminSubjectId);
        return (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => setSelectedAdminSubjectId(null)}
                className={`px-4 py-2.5 rounded-xl border font-bold text-xs flex items-center gap-2 transition-all cursor-pointer ${
                  isDarkMode
                    ? 'bg-white/5 border-white/10 text-zinc-200 hover:bg-white/10 hover:text-white'
                    : 'bg-white border-zinc-200 text-zinc-700 hover:bg-slate-50 hover:text-zinc-900 shadow-sm'
                }`}
              >
                <ArrowLeft size={16} />
                Voltar para Turmas
              </button>
              {currentSub && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold text-orange-500 bg-orange-500/10 px-2.5 py-1 rounded border border-orange-500/10">
                    {currentSub.code}
                  </span>
                  <span className="text-sm font-bold text-[var(--text-main)]">{currentSub.name}</span>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Controles: Abas (Pendentes/Concluídas + Filtro Todos/Atividades/Provas) e Botões de Criar */}
      {(!isAdminView || selectedAdminSubjectId !== null) && (
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            {!isTeacherOrAdmin && (
              <div
                className={`flex gap-2 p-1.5 border rounded-2xl w-full sm:w-auto transition-all duration-300 ${
                  isDarkMode ? 'glass border-[var(--border)]' : 'bg-zinc-100 border-zinc-200 shadow-inner'
                }`}
              >
                <button
                  onClick={() => setActiveTab('pendentes')}
                  className={`flex-1 sm:flex-none px-5 py-2.5 rounded-xl font-bold text-sm transition-all relative cursor-pointer ${
                    activeTab === 'pendentes'
                      ? 'text-fg'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  {activeTab === 'pendentes' && (
                    <motion.div
                      layoutId="active-tab-bg"
                      className="absolute inset-0 bg-surface-3 rounded-xl"
                      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    Pendentes
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs ${
                        activeTab === 'pendentes' ? 'bg-fg/10' : 'bg-warn-soft text-warn'
                      }`}
                    >
                      {pendingTotalCount}
                    </span>
                  </span>
                </button>
                <button
                  onClick={() => setActiveTab('concluidas')}
                  className={`flex-1 sm:flex-none px-5 py-2.5 rounded-xl font-bold text-sm transition-all relative cursor-pointer ${
                    activeTab === 'concluidas'
                      ? 'text-fg'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  {activeTab === 'concluidas' && (
                    <motion.div
                      layoutId="active-tab-bg"
                      className="absolute inset-0 bg-surface-3 rounded-xl"
                      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    Concluídas
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs ${
                        activeTab === 'concluidas' ? 'bg-white/20' : 'bg-emerald-500/10 text-emerald-500'
                      }`}
                    >
                      {completedTotalCount}
                    </span>
                  </span>
                </button>
              </div>
            )}

            {/* Filtro de Tipo: Todos | Atividades | Provas */}
            <div
              className={`flex items-center gap-1 p-1.5 border rounded-[18px] ${
                isDarkMode ? 'glass border-[var(--border)]' : 'bg-zinc-100 border-zinc-200'
              }`}
            >
              {[
                { id: 'todas' as const, label: 'Todos', count: tabFilteredActivities.length + tabFilteredExams.length },
                { id: 'atividades' as const, label: 'Atividades', count: tabFilteredActivities.length },
                { id: 'provas' as const, label: 'Provas', count: tabFilteredExams.length },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTypeFilter(opt.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 cursor-pointer ${
                    typeFilter === opt.id
                      ? 'bg-surface-3 text-fg'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  {opt.label}
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-xs ${
                      typeFilter === opt.id ? 'bg-fg/10 text-fg' : 'bg-fg/5 text-muted'
                    }`}
                  >
                    {opt.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {!isAdminView && renderCreationButtons()}
        </div>
      )}

      {/* Grid de Turmas para Admin/Professor quando nenhuma turma está selecionada */}
      {isAdminView && selectedAdminSubjectId === null ? (
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
        >
          {subjects.map((sub) => {
            const subActivities = activities.filter((a) => a.subjectId === sub.id);
            const subExams = exams.filter((e) => e.subjectId === sub.id);
            return (
              <motion.div
                key={sub.id}
                variants={item}
                onClick={() => setSelectedAdminSubjectId?.(sub.id)}
                className={`border rounded-3xl p-8 transition-all cursor-pointer group flex flex-col justify-between h-56 hover:shadow-2xl ${
                  isDarkMode
                    ? 'glass border-[var(--border)] hover:border-orange-500/30'
                    : 'bg-white border-zinc-200 hover:border-orange-500/35 shadow-sm'
                }`}
              >
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-xs font-extrabold text-orange-500 bg-orange-500/10 px-3 py-1 rounded border border-orange-500/10">
                      {sub.code}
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
                  <span>Atividades & Provas</span>
                  <span className="text-orange-500 flex items-center gap-2">
                    <span className="text-orange-500">{subActivities.length} Atividade(s)</span> •{' '}
                    <span className="text-blue-400">{subExams.length} Prova(s)</span>
                  </span>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      ) : (
        /* Lista Unificada de Atividades e Provas */
        <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
          <AnimatePresence mode="popLayout">
            {unifiedItems.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`text-center py-20 border rounded-2xl max-w-lg mx-auto relative overflow-hidden group transition-all duration-300 ${
                  isDarkMode
                    ? 'glass border-[var(--border)] hover:border-orange-500/30'
                    : 'bg-white border-zinc-200 hover:border-orange-500/35 shadow-sm'
                }`}
              >
                <div className="absolute inset-0 bg-orange-500/5 opacity-50 pointer-events-none" />
                <div className="w-16 h-16 bg-orange-500/10 text-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:rotate-6 transition-all duration-300">
                  {typeFilter === 'provas' ? <GraduationCap size={32} /> : <FileText size={32} />}
                </div>
                <h3 className="text-xl font-extrabold text-[var(--text-main)] mb-2 font-display">
                  {isTeacherOrAdmin
                    ? 'Nenhum item aqui'
                    : activeTab === 'pendentes'
                      ? 'Tudo em ordem!'
                      : 'Nenhuma concluída'}
                </h3>
                <p className="text-xs text-[var(--text-muted)] font-bold max-w-xs mx-auto leading-relaxed">
                  {isTeacherOrAdmin
                    ? 'Você ainda não publicou nenhuma atividade ou prova para esta seleção.'
                    : activeTab === 'pendentes'
                      ? 'Você não tem nenhuma atividade ou prova pendente no momento. Bom trabalho!'
                      : 'Suas atividades e provas concluídas aparecerão listadas aqui para consulta.'}
                </p>
              </motion.div>
            ) : (
              unifiedItems.map((entry) => {
                if (entry.kind === 'activity') {
                  const activity = entry.activity;
                  return (
                    <motion.div
                      key={entry.id}
                      variants={item}
                      layout
                      className={`border rounded-2xl p-6 flex flex-col md:flex-row gap-6 group transition-all shadow-lg ${
                        isDarkMode
                          ? 'glass border-[var(--border)] hover:border-orange-500/30'
                          : 'bg-white border-zinc-200 hover:border-orange-500/35'
                      }`}
                    >
                      <div
                        className={`w-16 h-16 rounded-2xl overflow-hidden shrink-0 border relative flex items-center justify-center transition-colors duration-300 ${
                          isDarkMode ? 'bg-white/5 border-[var(--border)]' : 'bg-slate-100 border-zinc-200'
                        }`}
                      >
                        {activity.image ? (
                          <img
                            src={activity.image}
                            alt=""
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <BookOpen size={24} className="text-orange-500/50" />
                        )}
                      </div>

                      <div className="flex-1 flex flex-col justify-center">
                        <div className="flex justify-between items-start mb-2 gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-extrabold bg-surface-3 text-fg-2 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                              <FileText size={10} />
                              Atividade
                            </span>
                            <span className="text-xs font-extrabold text-fg-2 px-2.5 py-0.5 rounded-full border border-line">
                              {activity.subject}
                            </span>
                            {activity.targetName && (
                              <span className="text-xs font-extrabold text-muted px-2.5 py-0.5 rounded-full border border-line inline-flex items-center gap-1">
                                {activity.targetType === 'room' ? (
                                  <School size={10} />
                                ) : activity.targetType === 'student' ? (
                                  <User size={10} />
                                ) : (
                                  <Users size={10} />
                                )}
                                {activity.targetType === 'room'
                                  ? activity.targetName
                                  : activity.targetType === 'student'
                                    ? `Aluno: ${activity.targetName}`
                                    : `Subturma: ${activity.targetName}`}
                              </span>
                            )}
                            {activity.difficulty && (
                              <span className="text-xs font-bold bg-blue-500/10 text-blue-400 px-2.5 py-0.5 rounded-full border border-blue-500/20">
                                {activity.difficulty}
                              </span>
                            )}
                            <span className="text-xs font-bold bg-emerald-500/10 text-emerald-500 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                              {activity.totalPoints} pt(s)
                            </span>
                          </div>
                          {canCreate && (
                            <div className="flex gap-1">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setItemToDelete({ id: activity.id, kind: 'activity' });
                                }}
                                className="p-1.5 text-[var(--text-muted)] hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all cursor-pointer"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          )}
                        </div>

                        <h3 className="text-xl font-extrabold mb-4 font-display group-hover:text-orange-500 transition-colors line-clamp-1">
                          {activity.title}
                        </h3>

                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <div className="flex flex-wrap items-center gap-6">
                            <div>
                              <p className="text-xs font-extrabold text-[var(--text-muted)] mb-1">
                                Prazo
                              </p>
                              <p className="text-xs font-bold">{formatDate(activity.deadlineDate)}</p>
                            </div>
                            <div>
                              <p className="text-xs font-extrabold text-[var(--text-muted)] mb-1">
                                Restante
                              </p>
                              <p className="text-xs font-extrabold text-fg-2 flex items-center gap-1.5">
                                <Clock size={14} />
                                {getTimeRemaining(activity.deadlineDate)}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs font-extrabold text-[var(--text-muted)] mb-1">
                                Status
                              </p>
                              <div className="flex items-center gap-2">
                                <span
                                  className={`h-2 w-2 rounded-full shadow-sm ${
                                    activity.status === 'Concluída'
                                      ? 'bg-emerald-500'
                                      : 'bg-amber-500'
                                  }`}
                                />
                                <p className="text-xs font-bold">{activity.status}</p>
                              </div>
                            </div>
                          </div>

                          <div className="shrink-0">
                            {activity.status !== 'Concluída' ? (
                              <motion.button


                                onClick={() => onStartActivity(activity.id)}
                                className="w-10 h-10 bg-surface-3 text-fg hover:bg-accent hover:text-accent-fg rounded-xl flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <ChevronRight size={20} />
                              </motion.button>
                            ) : (
                              <button
                                onClick={() => onStartActivity(activity.id)}
                                className={`px-4 py-2 rounded-xl text-xs font-extrabold hover:opacity-90 transition-all border cursor-pointer ${
                                  isDarkMode
                                    ? 'bg-[var(--border)] text-[var(--text-main)] border-[var(--border)]'
                                    : 'bg-zinc-150 border-zinc-300 text-zinc-800'
                                }`}
                              >
                                Revisão
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                }

                // Card de Prova
                const exam = entry.exam;
                const { isScheduled, isExpired, isCompleted, isActive } = getExamLifecycle(exam, now);
                const statusLabel = isScheduled
                  ? 'Agendada'
                  : isCompleted
                    ? 'Concluída'
                    : isExpired
                      ? 'Encerrada'
                      : 'Ativa';

                return (
                  <motion.div
                    key={entry.id}
                    variants={item}
                    layout
                    className={`border rounded-2xl p-6 flex flex-col md:flex-row gap-6 group transition-all shadow-lg ${
                      isDarkMode
                        ? 'glass border-[var(--border)] hover:border-orange-500/30'
                        : 'bg-white border-zinc-200 hover:border-orange-500/35'
                    }`}
                  >
                    <div
                      className={`w-16 h-16 rounded-2xl overflow-hidden shrink-0 border relative flex items-center justify-center transition-colors duration-300 ${
                        isDarkMode ? 'bg-white/5 border-[var(--border)]' : 'bg-slate-100 border-zinc-200'
                      }`}
                    >
                      {exam.image ? (
                        <img
                          src={exam.image}
                          alt=""
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <GraduationCap size={24} className="text-orange-500/60" />
                      )}
                    </div>

                    <div className="flex-1 flex flex-col justify-center">
                      <div className="flex justify-between items-start mb-2 gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-extrabold bg-accent-soft text-accent-text px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                            <GraduationCap size={10} />
                            Prova
                          </span>
                          <span className="text-xs font-extrabold text-fg-2 px-2.5 py-0.5 rounded-full border border-line">
                            {exam.subject}
                          </span>
                          {exam.allowConsultation === false && (
                            <span className="text-xs font-extrabold bg-red-600/90 text-white px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                              <Lock size={10} />
                              Sem Consulta
                            </span>
                          )}
                          <span
                            className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${
                              isActive
                                ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                                : isScheduled
                                  ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                                  : isCompleted
                                    ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                                    : 'bg-red-500/10 text-red-400 border-red-500/20'
                            }`}
                          >
                            {statusLabel}
                          </span>
                          <span className="text-xs font-bold bg-blue-500/10 text-blue-400 px-2.5 py-0.5 rounded-full border border-blue-500/20">
                            Peso {exam.weight || '1.0'}
                          </span>
                          <span className="text-xs font-bold bg-emerald-500/10 text-emerald-500 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                            {exam.questions?.length || exam.questionsCount} {(exam.questions?.length || exam.questionsCount) === 1 ? 'questão' : 'questões'}
                          </span>
                        </div>
                        {canCreate && (
                          <div className="flex gap-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setItemToDelete({ id: exam.id, kind: 'exam' });
                              }}
                              className="p-1.5 text-[var(--text-muted)] hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all cursor-pointer"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <h3 className="text-xl font-extrabold font-display group-hover:text-orange-500 transition-colors line-clamp-1">
                          {exam.title}
                        </h3>
                        {countdowns[exam.id] && (
                          <span className="inline-flex items-center gap-1.5 border border-line text-fg-2 text-xs font-extrabold px-3 py-1 rounded-xl">
                            <Timer size={12} className="shrink-0" />
                            {countdowns[exam.id]}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-6">
                          <div>
                            <p className="text-xs font-extrabold text-[var(--text-muted)] mb-1">
                              Prazo
                            </p>
                            <p className="text-xs font-bold">{formatDate(exam.deadlineDate)}</p>
                          </div>
                          <div>
                            <p className="text-xs font-extrabold text-[var(--text-muted)] mb-1">
                              Duração
                            </p>
                            <p className="text-xs font-extrabold text-fg-2 flex items-center gap-1.5">
                              <Clock size={14} />
                              {exam.duration} min
                            </p>
                          </div>
                          <div>
                            <p className="text-xs font-extrabold text-[var(--text-muted)] mb-1">
                              {isTeacherOrAdmin ? 'Status' : 'Nota / Status'}
                            </p>
                            <div className="flex items-center gap-2">
                              <span
                                className={`h-2 w-2 rounded-full shadow-sm ${
                                  isCompleted || isActive
                                    ? 'bg-emerald-500'
                                    : isScheduled
                                      ? 'bg-blue-500'
                                      : 'bg-red-500'
                                }`}
                              />
                              <p className="text-xs font-bold">
                                {!isTeacherOrAdmin && exam.grade ? `${exam.grade} / 10` : statusLabel}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 flex flex-wrap items-center gap-2">
                          {isTeacherOrAdmin ? (
                            <>
                              {isExpired && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedHistoryExam(exam)}
                                  className={`px-4 py-2.5 rounded-xl text-xs font-extrabold border flex items-center gap-1.5 cursor-pointer transition-all ${
                                    isDarkMode
                                      ? 'bg-white/5 border-white/10 text-zinc-200 hover:bg-white/10'
                                      : 'bg-slate-50 border-zinc-200 text-zinc-700 hover:bg-slate-100'
                                  }`}
                                >
                                  <History size={14} />
                                  Ver Resumo
                                </button>
                              )}
                              <motion.button


                                onClick={() => onStartExam?.(exam.id)}
                                className="px-4 py-2.5 sidebar-grad text-white rounded-xl font-extrabold text-xs flex items-center gap-2 shadow-lg cursor-pointer"
                              >
                                <FileText size={14} />
                                Ver Submissões
                              </motion.button>
                            </>
                          ) : isActive ? (
                            <motion.button


                              onClick={() => onStartExam?.(exam.id)}
                              className="px-5 py-2.5 sidebar-grad text-white rounded-xl font-extrabold text-xs flex items-center gap-2 shadow-lg cursor-pointer"
                            >
                              <Play size={14} fill="currentColor" />
                              Iniciar Prova
                            </motion.button>
                          ) : isCompleted ? (
                            <button
                              onClick={() => onStartExam?.(exam.id)}
                              className={`px-4 py-2 rounded-xl text-xs font-extrabold hover:opacity-90 transition-all border cursor-pointer ${
                                isDarkMode
                                  ? 'bg-[var(--border)] text-[var(--text-main)] border-[var(--border)]'
                                  : 'bg-zinc-150 border-zinc-300 text-zinc-800'
                              }`}
                            >
                              Revisão
                            </button>
                          ) : (
                            <span className="px-3.5 py-2 rounded-xl text-xs font-extrabold text-red-400 bg-red-500/10 border border-red-500/20">
                              Encerrada
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Modal de Resumo da Prova Encerrada */}
      <AnimatePresence>
        {selectedHistoryExam && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedHistoryExam(null)}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className={`border rounded-3xl p-8 w-full max-w-lg relative z-10 shadow-2xl space-y-6 ${
                isDarkMode ? 'bg-[var(--c-surface)] border-white/10 text-white' : 'bg-white border-zinc-200 text-zinc-900'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-xs font-extrabold text-orange-500">
                    Resumo da Prova Antiga
                  </span>
                  <h2 className="text-2xl font-black font-display">{selectedHistoryExam.title}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedHistoryExam(null)}
                  className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div
                className={`rounded-2xl p-6 border flex items-center justify-between ${
                  isDarkMode ? 'bg-black/30 border-white/10' : 'bg-slate-50 border-zinc-200'
                }`}
              >
                <div>
                  <p className="text-xs font-extrabold text-[var(--text-muted)]">
                    Média Geral dos Alunos
                  </p>
                  <p className="text-xs text-[var(--text-muted)] mt-1">Resultado consolidado da turma</p>
                </div>
                <span className="text-4xl font-black font-display text-emerald-500">
                  {selectedHistoryExam.grade || '7.6'}
                </span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal Compacto Unificado de Criação de Atividade & Prova */}
      {currentUser && (
        <ActivityCreationModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          currentUser={currentUser}
          subjects={subjects}
          schoolMembers={schoolMembers}
          initialCreation={modalInitialData}
          mode={createModalMode}
          onCreated={handleActivityCreated}
          onCreatedExam={handleExamCreated}
          isDarkMode={isDarkMode}
        />
      )}

      {/* Modal de Confirmação de Exclusão */}
      <ConfirmationModal
        isOpen={!!itemToDelete}
        onClose={() => setItemToDelete(null)}
        onConfirm={confirmDelete}
        title={itemToDelete?.kind === 'exam' ? 'Excluir Prova' : 'Excluir Atividade'}
        message={
          itemToDelete?.kind === 'exam'
            ? 'Tem certeza que deseja excluir esta prova? Esta ação não pode ser desfeita.'
            : 'Tem certeza que deseja excluir esta atividade? Esta ação não pode ser desfeita.'
        }
        confirmText="Sim, excluir"
        cancelText="Não, voltar"
        variant="danger"
      />
    </div>
  );
};

export default Activities;
