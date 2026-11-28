import { motion } from 'motion/react';
import { 
  BookOpen, 
  FileText, 
  ArrowUpRight, 
  Layers,
  Clock,
  ClipboardCheck
} from 'lucide-react';
import Header from '../components/layout/Header';
import { Subject, Activity, Exam, SchoolMember, Notification } from '../types';
import { formatDate, getTimeRemaining } from '../utils/dateUtils';

interface TeacherDashboardProps {
  subjects: Subject[];
  activities: Activity[];
  exams: Exam[];
  schoolMembers: SchoolMember[];
  userName: string;
  userRole?: string;
  notifications: Notification[];
  onRemoveNotification: (id: string) => void;
  onMarkAsRead: (id: string) => void;
  onProfileClick: () => void;
  onNavigate: (section: string) => void;
  onOpenRoom?: (subjectId: string | null) => void;
  onOpenActivity?: (activityId: string) => void;
  onCreateActivity?: () => void;
  onCreateExam?: () => void;
  isDarkMode: boolean;
}

const getTimestamp = (dateValue?: string) => {
  if (!dateValue) return 0;
  const ms = new Date(dateValue).getTime();
  return Number.isNaN(ms) ? 0 : ms;
};

const isValidDate = (dateValue?: string) => {
  if (!dateValue) return false;
  return !Number.isNaN(new Date(dateValue).getTime());
};

export default function TeacherDashboard({
  subjects,
  activities,
  userName,
  userRole,
  notifications,
  onRemoveNotification,
  onMarkAsRead,
  onProfileClick,
  onNavigate,
  onOpenRoom,
  onOpenActivity,
  isDarkMode
}: TeacherDashboardProps) {
  const recentActivities = [...activities]
    .sort((a, b) => {
      const timeA = getTimestamp(a.createdAt || a.deadlineDate);
      const timeB = getTimestamp(b.createdAt || b.deadlineDate);
      return timeB - timeA;
    })
    .slice(0, 5);

  // Framer Motion Animations
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.05 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 260, damping: 20 } }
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
        title="Central do Professor" 
        subtitle="Acompanhe suas disciplinas e últimas atividades." 
        userName={userName}
        userRole={userRole}
        onProfileClick={onProfileClick}
        notifications={notifications}
        onRemoveNotification={onRemoveNotification}
        onMarkAsRead={onMarkAsRead}
      />

      {/* Acesso Rápido ao Diário de Classe Digital */}
      <motion.div
        variants={itemVariants}
        className={`border rounded-2xl p-5 md:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all duration-300 ${
          isDarkMode
            ? 'bg-[var(--c-surface)] border-[var(--c-line)] hover:border-[var(--c-accent)]/40'
            : 'bg-white border-zinc-200 shadow-lg'
        }`}
      >
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[var(--c-accent)]/15 text-[var(--c-accent)] flex items-center justify-center shrink-0">
            <ClipboardCheck size={24} />
          </div>
          <div>
            <h3 className="text-base md:text-lg font-bold font-display">
              Diário de Classe Digital — Chamada e Notas
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Registre frequência aula a aula (LDB 75%), conteúdos ministrados e avaliações do boletim.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('diario')}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-extrabold bg-[var(--c-accent)] hover:bg-[var(--c-accent-hover)] text-white shadow-lg transition-all cursor-pointer shrink-0"
        >
          <span>Abrir Diário de Classe</span>
          <ArrowUpRight size={15} />
        </button>
      </motion.div>

      {/* Grid Principal: Suas Disciplinas & Últimas Atividades */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Disciplinas Lecionadas */}
        <motion.div 
          variants={itemVariants}
          className={`lg:col-span-2 border rounded-2xl p-8 space-y-6 transition-all duration-300 ${
            isDarkMode ? 'glass border-white/10' : 'bg-white border-zinc-200 shadow-xl'
          }`}
        >
          <div className="flex justify-between items-center pb-4 border-b border-[var(--border)]">
            <div>
              <h3 className="text-xl font-bold font-display">Suas Disciplinas</h3>
              <p className="text-xs text-[var(--text-muted)] mt-1">Visão geral das salas e turmas que você leciona.</p>
            </div>
            <button 
              onClick={() => (onOpenRoom ? onOpenRoom(null) : onNavigate('lessons'))}
              className="text-xs font-bold text-orange-500 hover:text-orange-400 transition-colors flex items-center gap-1 cursor-pointer"
            >
              Acessar Salas
              <ArrowUpRight size={14} />
            </button>
          </div>

          {subjects.length === 0 ? (
            <div className={`p-10 border border-dashed rounded-2xl text-center space-y-3 ${
              isDarkMode ? 'border-white/10 bg-white/[0.02]' : 'border-zinc-200 bg-slate-50/70'
            }`}>
              <div className="w-12 h-12 rounded-2xl bg-orange-500/10 text-orange-500 flex items-center justify-center mx-auto">
                <BookOpen size={22} />
              </div>
              <p className="text-sm font-bold text-[var(--text-main)]">Nenhuma disciplina atribuída no momento.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {subjects.map((sub) => (
                <div 
                  key={sub.id} 
                  onClick={() => (onOpenRoom ? onOpenRoom(sub.id) : onNavigate('lessons'))}
                  className={`p-6 border rounded-2xl transition-all group flex flex-col justify-between cursor-pointer ${
                    isDarkMode 
                      ? 'bg-white/5 border-white/5 hover:border-orange-500/20' 
                      : 'bg-slate-50 border-zinc-200 hover:border-orange-500/25 shadow-sm'
                  }`}
                >
                  <div>
                    <div className="flex justify-between items-start mb-4">
                      <span className="text-xs font-bold text-fg-2 bg-surface-3 px-2.5 py-1 rounded">
                        {sub.code}
                      </span>
                    </div>
                    <h4 className="text-lg font-bold text-[var(--text-main)] group-hover:text-orange-500 transition-colors mb-2 line-clamp-1">
                      {sub.name}
                    </h4>
                    <p className="text-xs text-[var(--text-muted)] font-medium mb-6">
                      Sala com {sub.studentIds?.length || 0} alunos matriculados.
                    </p>
                  </div>

                  <div className={`flex justify-between items-center pt-4 border-t text-xs font-extrabold text-[var(--text-muted)] transition-colors duration-300 ${
                    isDarkMode ? 'border-white/5' : 'border-zinc-150'
                  }`}>
                    <span>Equipes & Materiais</span>
                    <span className="text-[var(--text-main)] group-hover:text-orange-500 transition-colors flex items-center gap-1">
                      <Layers size={14} className="text-orange-500" />
                      Abrir Sala
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Últimas Atividades */}
        <motion.div 
          variants={itemVariants}
          className={`border rounded-2xl p-8 space-y-6 flex flex-col justify-between transition-all duration-300 ${
            isDarkMode ? 'glass border-white/10' : 'bg-white border-zinc-200 shadow-xl'
          }`}
        >
          <div className="space-y-6">
            <div className="pb-4 border-b border-[var(--border)]">
              <h3 className="text-xl font-bold font-display">Últimas Atividades</h3>
              <p className="text-xs text-[var(--text-muted)] mt-1">Atividades recentes criadas nas suas disciplinas.</p>
            </div>

            {recentActivities.length === 0 ? (
              <div className={`p-8 border border-dashed rounded-2xl text-center space-y-3 ${
                isDarkMode ? 'border-white/10 bg-white/[0.02]' : 'border-zinc-200 bg-slate-50/70'
              }`}>
                <div className="w-11 h-11 rounded-2xl bg-orange-500/10 text-orange-500 flex items-center justify-center mx-auto">
                  <FileText size={20} />
                </div>
                <p className="text-xs font-bold text-[var(--text-main)]">Nenhuma atividade criada ainda.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {recentActivities.map((act) => {
                  const hasValidDeadline = isValidDate(act.deadlineDate);
                  const openActivity = () => (onOpenActivity ? onOpenActivity(act.id) : onNavigate('activities'));

                  return (
                    <div 
                      key={act.id} 
                      onClick={openActivity}
                      className={`p-4 border rounded-2xl flex flex-col gap-3 group transition-all cursor-pointer ${
                        isDarkMode 
                          ? 'bg-white/5 border-white/5 hover:border-orange-500/20' 
                          : 'bg-slate-50 border-zinc-200 hover:border-orange-500/25 shadow-sm'
                      }`}
                    >
                      <div className="flex justify-between items-center gap-2">
                        <span className="text-xs font-bold text-fg-2 bg-surface-3 px-2 py-0.5 rounded truncate">
                          {act.subject}
                        </span>
                        <span className="text-xs font-bold text-muted px-1 py-0.5 rounded flex items-center gap-1 shrink-0">
                          <Clock size={10} />
                          {hasValidDeadline ? getTimeRemaining(act.deadlineDate) : act.status}
                        </span>
                      </div>
                      
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-[var(--text-main)] group-hover:text-orange-500 transition-colors line-clamp-2">
                          {act.title}
                        </p>
                        {hasValidDeadline && (
                          <p className="text-xs font-semibold text-[var(--text-muted)]">
                            Prazo: {formatDate(act.deadlineDate)}
                          </p>
                        )}
                        <p className="text-xs font-bold text-[var(--text-muted)]">
                          {act.questions?.length || 0} questões • {act.totalPoints} pts
                        </p>
                      </div>

                      <button 
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openActivity();
                        }}
                        className="w-full mt-1.5 py-2.5 text-center text-xs font-extrabold bg-surface-3 text-fg hover:bg-line rounded-xl transition-all cursor-pointer"
                      >
                        Ver Entregas
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <button 
            onClick={() => onNavigate('activities')}
            className={`w-full py-4 text-center text-xs font-extrabold text-[var(--text-muted)] rounded-2xl transition-all border border-dashed mt-4 cursor-pointer ${
              isDarkMode 
                ? 'hover:text-white hover:bg-white/5 border-white/10' 
                : 'hover:text-zinc-900 hover:bg-zinc-50 border-zinc-200'
            }`}
          >
            Ver Todas Atividades
          </button>
        </motion.div>
        
      </div>
    </motion.div>
  );
}
