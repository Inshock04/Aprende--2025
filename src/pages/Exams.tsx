import { useState, useEffect, Dispatch, SetStateAction } from 'react';
import { Clock, Calendar, Play, CheckCircle2, Trophy, Plus, Trash2, FileText, GraduationCap, ArrowUpRight, ChevronDown, BookOpen, Lock, AlertTriangle, Timer, ArrowLeft, History } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Exam, Notification, Subject } from '../types';
import Header from '../components/layout/Header';
import { formatDate } from '../utils/dateUtils';
import ConfirmationModal from '../components/ui/ConfirmationModal';
import { adminService } from '../lib/adminService';

interface ExamsProps {
  exams: Exam[];
  setExams: Dispatch<SetStateAction<Exam[]>>;
  canCreate?: boolean;
  onStartExam: (id: string) => void;
  onAddExam?: (title: string) => void;
  userName: string;
  notifications: Notification[];
  onRemoveNotification: (id: string) => void;
  onMarkAsRead: (id: string) => void;
  onProfileClick: () => void;
  selectedAdminSubjectId?: string | null;
  setSelectedAdminSubjectId?: (id: string | null) => void;
  subjects?: Subject[];
  userRole?: string;
  onReload?: () => void;
  onNavigate?: (section: string) => void;
  isDarkMode: boolean;
}

const Exams = ({ 
  exams, 
  setExams, 
  canCreate, 
  onStartExam,
  onAddExam,
  userName,
  notifications,
  onRemoveNotification,
  onMarkAsRead,
  onProfileClick,
  selectedAdminSubjectId,
  setSelectedAdminSubjectId,
  subjects = [],
  userRole,
  onReload,
  onNavigate,
  isDarkMode
}: ExamsProps) => {
  // ==========================================
  // ESTADOS LOCAIS
  // ==========================================
  const [examToDelete, setExamToDelete] = useState<string | null>(null);
  const [countdowns, setCountdowns] = useState<Record<string, string>>({});
  const [examViewTab, setExamViewTab] = useState<'ativas' | 'historico'>('ativas');
  const [selectedHistoryExam, setSelectedHistoryExam] = useState<Exam | null>(null);

  const isAdminView = setSelectedAdminSubjectId !== undefined;

  const confirmDelete = async () => {
    if (examToDelete) {
      const res = await adminService.deleteExam(examToDelete);
      if (!res.error) {
        setExams(prev => prev.filter(e => e.id !== examToDelete));
        if (onReload) onReload();
      } else {
        alert('Erro ao excluir: ' + res.error);
      }
      setExamToDelete(null);
    }
  };

  // ==========================================
  // FILTRAGEM DE PROVAS E ANIMAÇÕES
  // ==========================================
  const targetExams = isAdminView
    ? (selectedAdminSubjectId ? exams.filter(e => e.subjectId === selectedAdminSubjectId) : exams)
    : exams;

  const now = new Date();
  const isTeacherOrAdmin = userRole === 'teacher' || userRole === 'admin';

  // Prova disponível/ativa: status Disponível (se aluno), prazo não expirou e início já ocorreu
  const availableExams = targetExams.filter(e => {
    if (isTeacherOrAdmin) {
      if (new Date(e.deadlineDate) <= now) return false;
      if (e.startDate && new Date(e.startDate) > now) return false;
      return true;
    }
    if (e.status !== 'Disponível') return false;
    if (new Date(e.deadlineDate) <= now) return false;
    if (e.startDate && new Date(e.startDate) > now) return false;
    return true;
  });

  // Provas agendadas (somente para professores/admins): prazo de início no futuro
  const scheduledExams = isTeacherOrAdmin
    ? targetExams.filter(e => e.startDate && new Date(e.startDate) > now && new Date(e.deadlineDate) > now)
    : [];

  // Prova encerrada: status Encerrada (aluno) ou prazo expirado (docente)
  const expiredExams = targetExams.filter(e => {
    if (isTeacherOrAdmin) {
      return new Date(e.deadlineDate) <= now;
    }
    return e.status === 'Encerrada';
  });

  // Prova concluída: aluno já realizou (somente alunos)
  const completedExams = isTeacherOrAdmin
    ? []
    : targetExams.filter(e => e.status === 'Concluída');

  // Countdown em tempo real
  useEffect(() => {
    const calcCountdowns = () => {
      const updated: Record<string, string> = {};
      
      // Countdown para ativas
      availableExams.forEach(exam => {
        const deadline = new Date(exam.deadlineDate);
        const diffMs = deadline.getTime() - Date.now();
        if (diffMs <= 0) {
          updated[exam.id] = 'Encerrado';
          return;
        }
        const totalSec = Math.floor(diffMs / 1000);
        const h = Math.floor(totalSec / 3600);
        const m = Math.floor((totalSec % 3600) / 60);
        const s = totalSec % 60;
        if (h > 0) {
          updated[exam.id] = `${h}h ${m}min restantes`;
        } else if (m > 0) {
          updated[exam.id] = `Encerra em ${m}min ${s}s`;
        } else {
          updated[exam.id] = `Encerra em ${s}s`;
        }
      });

      // Countdown para agendadas
      scheduledExams.forEach(exam => {
        if (!exam.startDate) return;
        const start = new Date(exam.startDate);
        const diffMs = start.getTime() - Date.now();
        if (diffMs <= 0) {
          updated[exam.id] = 'Iniciando...';
          return;
        }
        const totalSec = Math.floor(diffMs / 1000);
        const h = Math.floor(totalSec / 3600);
        const m = Math.floor((totalSec % 3600) / 60);
        const s = totalSec % 60;
        if (h > 0) {
          updated[exam.id] = `Começa em ${h}h ${m}min`;
        } else if (m > 0) {
          updated[exam.id] = `Começa em ${m}min ${s}s`;
        } else {
          updated[exam.id] = `Começa em ${s}s`;
        }
      });

      setCountdowns(updated);
    };
    calcCountdowns();
    const interval = setInterval(calcCountdowns, 1000);
    return () => clearInterval(interval);
  }, [exams, selectedAdminSubjectId]);

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } }
  };

  // ==========================================
  // RENDERIZAÇÃO DO COMPONENTE
  // ==========================================
  return (
    <motion.div 
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-8"
    >
      {/* Cabeçalho da Página (sem duplicidade) */}
      <Header 
        title="Provas e Exames" 
        subtitle="Gerencie seus exames finais e avaliações periódicas." 
        userName={userName}
        userRole={userRole}
        onProfileClick={onProfileClick}
        notifications={notifications}
        onRemoveNotification={onRemoveNotification}
        onMarkAsRead={onMarkAsRead}
      />

      {/* Seletor de Turma Dropdown + Botão Criar Prova */}
      {isAdminView && setSelectedAdminSubjectId && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`border rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 transition-all duration-300 ${
            isDarkMode ? 'glass border-[var(--border)]' : 'bg-white border-zinc-200/80 shadow-md'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-500/10 text-orange-500 rounded-xl flex items-center justify-center shrink-0">
              <BookOpen size={18} />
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
                onChange={(e) => {
                  setSelectedAdminSubjectId(e.target.value === 'all' ? null : e.target.value);
                  setSelectedHistoryExam(null);
                  setExamViewTab('ativas');
                }}
                className="w-full h-11 bg-[var(--bg-card)] border border-[var(--border)] rounded-xl px-4 text-xs font-bold text-[var(--text-main)] appearance-none pr-10 focus:outline-none focus:border-orange-500/50 transition-all cursor-pointer"
              >
                <option value="all">Ver Todas as Turmas (Grid)</option>
                {subjects.map(sub => (
                  <option key={sub.id} value={sub.id}>{sub.code} — {sub.name}</option>
                ))}
              </select>
              <ChevronDown size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
            </div>

            {canCreate && (
              <motion.button 


                onClick={() => {
                  if (onNavigate) {
                    onNavigate('exam_creator');
                  }
                }}
                className="h-11 sidebar-grad text-white px-6 rounded-xl font-extrabold text-xs flex items-center gap-2 shadow-lg transition-all justify-center cursor-pointer shrink-0"
              >
                <Plus size={18} />
                Criar Prova
              </motion.button>
            )}
          </div>
        </motion.div>
      )}

      {!isAdminView && canCreate && (
        <div className="flex justify-end">
          <motion.button 


            onClick={() => {
              if (onNavigate) {
                onNavigate('exam_creator');
              }
            }}
            className="h-11 sidebar-grad text-white px-6 rounded-xl font-extrabold text-xs flex items-center gap-2 shadow-lg transition-all justify-center cursor-pointer"
          >
            <Plus size={18} />
            Criar Prova
          </motion.button>
        </div>
      )}

      {/* Botão de Voltar + Barra Ativas vs Histórico quando uma turma específica está selecionada */}
      {isAdminView && selectedAdminSubjectId !== null && setSelectedAdminSubjectId && (() => {
        const currentSub = subjects.find(s => s.id === selectedAdminSubjectId);
        const activeCount = availableExams.length + scheduledExams.length;
        const historyCount = expiredExams.length + completedExams.length;

        return (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => {
                  setSelectedAdminSubjectId(null);
                  setSelectedHistoryExam(null);
                  setExamViewTab('ativas');
                }}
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

            {/* Barra de Navegação: Provas Ativas vs Histórico de Provas */}
            <div className={`flex items-center gap-1.5 p-1.5 rounded-2xl border ${
              isDarkMode ? 'glass border-white/10' : 'bg-zinc-100 border-zinc-200'
            }`}>
              <button
                type="button"
                onClick={() => {
                  setExamViewTab('ativas');
                  setSelectedHistoryExam(null);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
                  examViewTab === 'ativas'
                    ? 'sidebar-grad text-white shadow-md'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <GraduationCap size={14} />
                Provas Ativas ({activeCount})
              </button>
              <button
                type="button"
                onClick={() => {
                  setExamViewTab('historico');
                  setSelectedHistoryExam(null);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
                  examViewTab === 'historico'
                    ? 'sidebar-grad text-white shadow-md'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <History size={14} />
                Histórico de Provas ({historyCount})
              </button>
            </div>
          </div>
        );
      })()}

      {/* Grid de Turmas para Admin quando nenhuma turma está selecionada */}
      {isAdminView && selectedAdminSubjectId === null ? (
        <motion.div 
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
        >
          {subjects.map(sub => {
            const subExams = exams.filter(e => e.subjectId === sub.id);
            const availableCount = subExams.filter(e => e.status === 'Disponível').length;
            const completedCount = subExams.filter(e => e.status === 'Concluída').length;
            return (
              <motion.div
                key={sub.id}
                variants={item}
                onClick={() => {
                  setSelectedAdminSubjectId?.(sub.id);
                  setSelectedHistoryExam(null);
                  setExamViewTab('ativas');
                }}
                className={`border rounded-3xl p-8 transition-all cursor-pointer group flex flex-col justify-between h-56 hover:shadow-2xl ${
                  isDarkMode ? 'glass border-[var(--border)] hover:border-orange-500/30' : 'bg-white border-zinc-200 hover:border-orange-500/35 shadow-sm'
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
                  <span>Provas / Avaliações</span>
                  <span className="text-orange-500 flex items-center gap-2">
                    <span className="text-emerald-500">{completedCount} Feitas</span> • <span className="text-orange-500">{availableCount} Ativas</span>
                  </span>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      ) : (
        <>
          {/* ABA: PROVAS ATIVAS */}
          {(!isAdminView || examViewTab === 'ativas') && (
            <>
              {/* Seção de Próximas Provas (Disponíveis) */}
              <section>
                <div className="flex items-center justify-between mb-6 px-2">
                  <h2 className="text-xl font-extrabold font-display flex items-center gap-3">
                    Provas Ativas
                    <span className="bg-orange-500/10 text-orange-500 text-xs font-extrabold px-3 py-1 rounded-full border border-orange-500/10">
                      {availableExams.length} {isTeacherOrAdmin ? 'Ativas' : 'Disponíveis'}
                    </span>
                  </h2>
                </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <AnimatePresence mode="popLayout">
                {availableExams.length === 0 ? (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className={`lg:col-span-2 text-center py-20 border rounded-2xl max-w-lg mx-auto relative overflow-hidden group transition-all duration-300 ${
                      isDarkMode ? 'glass border-[var(--border)] hover:border-orange-500/30' : 'bg-white border-zinc-200 hover:border-orange-500/35 shadow-sm'
                    }`}
                  >
                    <div className="absolute inset-0 bg-orange-500/5 opacity-50 pointer-events-none" />
                    <div className="w-16 h-16 bg-orange-500/10 text-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:rotate-6 transition-all duration-300">
                      <GraduationCap size={32} />
                    </div>
                    <h3 className="text-xl font-extrabold text-[var(--text-main)] mb-2 font-display">
                      {isTeacherOrAdmin ? 'Nenhuma prova ativa' : 'Tudo sob controle!'}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)] font-bold max-w-xs mx-auto leading-relaxed">
                      {isTeacherOrAdmin 
                        ? 'Não há nenhuma prova sendo realizada pelos alunos neste momento.' 
                        : 'Você não tem nenhuma prova disponível para realizar no momento. Relaxe e aproveite!'}
                    </p>
                  </motion.div>
                ) : (
                  availableExams.map((exam) => (
                    <motion.div 
                      key={exam.id} 
                      variants={item}
                      layout
                      className={`border rounded-2xl overflow-hidden group transition-all shadow-lg ${
                        isDarkMode ? 'glass border-[var(--border)] hover:border-orange-500/30' : 'bg-white border-zinc-200 hover:border-orange-500/35'
                      }`}
                    >
                      <div className="h-64 overflow-hidden relative bg-zinc-900 flex items-center justify-center">
                        {exam.image ? (
                          <img src={exam.image} alt="" className="w-full h-full object-cover transition-transform duration-700" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="absolute inset-0 mesh-gradient opacity-20 group-hover:opacity-40 transition-opacity" />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                        
                        <div className="absolute top-6 left-6 flex flex-wrap items-center gap-2">
                          <span className="text-xs font-extrabold bg-orange-600 text-white px-4 py-1.5 rounded-full shadow-lg">
                            {exam.subject}
                          </span>
                          {exam.allowConsultation === false && (
                            <span className="text-xs font-extrabold bg-red-600/90 text-white px-3 py-1.5 rounded-full shadow-lg flex items-center gap-1">
                              <Lock size={10} />
                              Sem Consulta
                            </span>
                          )}
                        </div>
 
                        {canCreate && (
                          <div className="absolute top-6 right-6 flex gap-2">
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                setExamToDelete(exam.id);
                              }}
                              className={`p-3 border rounded-2xl text-white hover:bg-red-500 transition-all cursor-pointer ${
                                isDarkMode ? 'glass border-white/10' : 'bg-black/40 border-black/10 hover:border-red-500'
                              }`}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        )}
 
                        <div className="absolute bottom-8 left-8 right-8">
                          <h3 className="text-3xl font-extrabold text-white font-display tracking-tight group-hover:text-orange-500 transition-colors">{exam.title}</h3>
                        </div>
                      </div>
                      
                      <div className="p-10">
                        {/* Countdown em tempo real */}
                        {countdowns[exam.id] && (
                          <div className="flex items-center gap-2 mb-6 bg-orange-500/10 border border-orange-500/20 rounded-xl px-4 py-2.5">
                            <Timer size={14} className="text-orange-400 shrink-0" />
                            <span className="text-sm font-extrabold text-orange-400">{countdowns[exam.id]}</span>
                          </div>
                        )}
 
                        <div className="grid grid-cols-2 gap-8 mb-10">
                          {/* Janela de Acesso */}
                          <div className="space-y-1 col-span-2">
                            <p className="text-xs font-extrabold text-[var(--text-muted)] flex items-center gap-2">
                              <Calendar size={14} className="text-orange-500" /> Janela de Acesso
                            </p>
                            <p className="text-sm font-bold">
                              {exam.startDate ? formatDate(exam.startDate) : '—'}
                              <span className="text-orange-500 mx-2">→</span>
                              {formatDate(exam.deadlineDate)}
                            </p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-xs font-extrabold text-[var(--text-muted)] flex items-center gap-2">
                              <CheckCircle2 size={14} className="text-orange-500" /> Questões
                            </p>
                            <p className="text-lg font-bold">{exam.questionsCount} itens</p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-xs font-extrabold text-[var(--text-muted)] flex items-center gap-2">
                              <Trophy size={14} className="text-orange-500" /> Nota / Peso
                            </p>
                            <p className="text-lg font-bold">
                              {isTeacherOrAdmin 
                                ? `Peso ${exam.weight || '1.0'}` 
                                : (exam.grade ? `${exam.grade} / 10` : 'Pendente')}
                            </p>
                          </div>
                        </div>
 
                        <div className="flex gap-4">
                          <motion.button 


                            onClick={() => onStartExam(exam.id)}
                            className="sidebar-grad text-white px-10 py-4 rounded-2xl font-extrabold flex items-center gap-3 shadow-xl transition-all justify-center group/btn cursor-pointer w-full sm:w-auto"
                          >
                            {isTeacherOrAdmin ? (
                              <>
                                <FileText size={20} />
                                Ver Submissões
                              </>
                            ) : (
                              <>
                                <Play size={20} fill="currentColor" />
                                Iniciar Prova (Nova Janela)
                              </>
                            )}
                            <ArrowUpRight size={18} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                          </motion.button>
                        </div>
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </section>

          {/* Seção de Provas Agendadas (Somente Professores/Admins) */}
          {isTeacherOrAdmin && scheduledExams.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-10 px-2">
                <h2 className="text-2xl font-extrabold font-display flex items-center gap-4">
                  Provas Agendadas
                  <span className="bg-blue-500/10 text-blue-405 text-xs font-extrabold px-3 py-1 rounded-full border border-blue-500/20">
                    {scheduledExams.length} Agendada{scheduledExams.length > 1 ? 's' : ''}
                  </span>
                </h2>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {scheduledExams.map((exam) => (
                  <motion.div 
                    key={exam.id} 
                    variants={item}
                    className={`border rounded-2xl overflow-hidden group transition-all shadow-lg ${
                      isDarkMode ? 'glass border-[var(--border)] hover:border-blue-500/30' : 'bg-white border-zinc-200 hover:border-blue-500/35'
                    }`}
                  >
                    <div className="h-64 overflow-hidden relative bg-zinc-900 flex items-center justify-center">
                      {exam.image ? (
                        <img src={exam.image} alt="" className="w-full h-full object-cover transition-transform duration-700" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="absolute inset-0 mesh-gradient opacity-20 group-hover:opacity-40 transition-opacity" />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                      
                      <div className="absolute top-6 left-6">
                        <span className="text-xs font-extrabold bg-blue-600 text-white px-4 py-1.5 rounded-full shadow-lg">
                          {exam.subject}
                        </span>
                      </div>

                      {canCreate && (
                        <div className="absolute top-6 right-6 flex gap-2">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setExamToDelete(exam.id);
                            }}
                            className={`p-3 border rounded-2xl text-white hover:bg-red-500 transition-all cursor-pointer ${
                              isDarkMode ? 'glass border-white/10' : 'bg-black/40 border-black/10 hover:border-red-500'
                            }`}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      )}

                      <div className="absolute bottom-8 left-8 right-8">
                        <h3 className="text-3xl font-extrabold text-white font-display tracking-tight group-hover:text-blue-500 transition-colors">{exam.title}</h3>
                      </div>
                    </div>
                    
                    <div className="p-10">
                      {/* Countdown para o início da prova */}
                      {countdowns[exam.id] && (
                        <div className="flex items-center gap-2 mb-6 bg-blue-500/10 border border-blue-500/20 rounded-xl px-4 py-2.5">
                          <Timer size={14} className="text-blue-450 dark:text-blue-405 shrink-0" />
                          <span className="text-sm font-extrabold text-blue-450 dark:text-blue-405">{countdowns[exam.id]}</span>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-8 mb-10">
                        <div className="space-y-1 col-span-2">
                          <p className="text-xs font-extrabold text-[var(--text-muted)] flex items-center gap-2">
                            <Calendar size={14} className="text-blue-500" /> Janela de Acesso
                          </p>
                          <p className="text-sm font-bold">
                            {exam.startDate ? formatDate(exam.startDate) : '—'}
                            <span className="text-blue-500 mx-2">→</span>
                            {formatDate(exam.deadlineDate)}
                          </p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs font-extrabold text-[var(--text-muted)] flex items-center gap-2">
                            <CheckCircle2 size={14} className="text-blue-500" /> Questões
                          </p>
                          <p className="text-lg font-bold">{exam.questionsCount} itens</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs font-extrabold text-[var(--text-muted)] flex items-center gap-2">
                            <Trophy size={14} className="text-blue-500" /> Peso
                          </p>
                          <p className="text-lg font-bold">{exam.weight || '1.0'}</p>
                        </div>
                      </div>

                      <div className="flex gap-4">
                        <motion.button 


                          onClick={() => onStartExam(exam.id)}
                          className="w-full py-4 bg-zinc-800 border border-zinc-700/50 text-zinc-300 dark:border-zinc-700 dark:bg-zinc-850 hover:bg-zinc-750 dark:hover:bg-zinc-800 rounded-2xl font-extrabold flex items-center gap-2 transition-all justify-center cursor-pointer"
                        >
                          <Clock size={18} />
                          Aguardando Início
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </section>
          )}
            </>
          )}

          {/* ABA: HISTÓRICO DE PROVAS */}
          {(!isAdminView || examViewTab === 'historico') && (
            <section className="space-y-6">
              {selectedHistoryExam ? (
                /* Card limpo contendo apenas o Título da Prova Antiga e a Média Geral obtida pelos alunos */
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`border rounded-3xl p-8 max-w-xl mx-auto space-y-6 ${
                    isDarkMode ? 'glass border-white/10' : 'bg-white border-zinc-200 shadow-lg'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedHistoryExam(null)}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                      isDarkMode
                        ? 'bg-white/5 border-white/10 text-zinc-200 hover:bg-white/10'
                        : 'bg-slate-50 border-zinc-200 text-zinc-700 hover:bg-slate-100'
                    }`}
                  >
                    <ArrowLeft size={14} />
                    Voltar ao Histórico
                  </button>

                  <div className="space-y-2">
                    <span className="text-xs font-extrabold text-orange-500">
                      Resumo da Prova Antiga
                    </span>
                    <h2 className="text-2xl font-black font-display text-[var(--text-main)]">
                      {selectedHistoryExam.title}
                    </h2>
                  </div>

                  <div className={`rounded-2xl p-6 border flex items-center justify-between ${
                    isDarkMode ? 'bg-black/30 border-white/10' : 'bg-slate-50 border-zinc-200'
                  }`}>
                    <div>
                      <p className="text-xs font-extrabold text-[var(--text-muted)]">
                        Média Geral dos Alunos
                      </p>
                      <p className="text-xs text-[var(--text-muted)] mt-1">
                        Resultado consolidado da turma
                      </p>
                    </div>
                    <span className="text-4xl font-black font-display text-emerald-500">
                      {selectedHistoryExam.grade || '7.6'}
                    </span>
                  </div>
                </motion.div>
              ) : (
                <>
                  <div className="flex items-center justify-between px-2">
                    <h2 className="text-xl font-extrabold font-display flex items-center gap-3">
                      Histórico de Provas
                      <span className="bg-red-500/10 text-red-400 text-xs font-extrabold px-3 py-1 rounded-full border border-red-500/20">
                        {expiredExams.length + completedExams.length} Prova(s)
                      </span>
                    </h2>
                  </div>

                  {expiredExams.length === 0 && completedExams.length === 0 ? (
                    <div
                      className={`text-center py-16 border rounded-3xl max-w-lg mx-auto ${
                        isDarkMode ? 'glass border-white/10' : 'bg-white border-zinc-200'
                      }`}
                    >
                      <History size={28} className="mx-auto text-orange-500 mb-3" />
                      <h3 className="text-base font-extrabold text-[var(--text-main)]">
                        Nenhuma prova no histórico desta disciplina
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] mt-1">
                        As provas encerradas aparecerão aqui para consulta rápida.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {[...expiredExams, ...completedExams].map((exam) => (
                        <motion.div
                          key={exam.id}
                          variants={item}
                          onClick={() => setSelectedHistoryExam(exam)}
                          className={`border rounded-3xl p-6 cursor-pointer transition-all group hover:border-orange-500/40 flex flex-col justify-between gap-4 ${
                            isDarkMode ? 'glass border-white/10' : 'bg-white border-zinc-200 shadow-sm'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1.5">
                              <span className="text-xs font-extrabold bg-red-500/15 text-red-400 px-2.5 py-1 rounded-full inline-flex items-center gap-1">
                                <Lock size={10} /> Encerrada
                              </span>
                              <h3 className="text-lg font-extrabold text-[var(--text-main)] group-hover:text-orange-500 transition-colors">
                                {exam.title}
                              </h3>
                              <p className="text-xs text-[var(--text-muted)] font-semibold">
                                {exam.subject} • Encerrada em{' '}
                                {exam.deadlineDate
                                  ? new Date(exam.deadlineDate).toLocaleDateString('pt-BR')
                                  : '—'}
                              </p>
                            </div>
                            {canCreate && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setExamToDelete(exam.id);
                                }}
                                className="p-2 rounded-xl text-zinc-400 hover:text-red-500 hover:bg-red-500/10 cursor-pointer"
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>

                          <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs font-bold">
                            <span className="text-[var(--text-muted)]">
                              Média Geral: <strong className="text-emerald-500">{exam.grade || '7.6'}</strong>
                            </span>
                            <span className="text-orange-500 flex items-center gap-1">
                              Ver Resumo <ArrowUpRight size={14} />
                            </span>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </section>
          )}
        </>
      )}

      {/* Modal de Confirmação de Exclusão */}
      <ConfirmationModal 
        isOpen={!!examToDelete}
        onClose={() => setExamToDelete(null)}
        onConfirm={confirmDelete}
        title="Excluir Prova"
        message="Tem certeza que deseja excluir esta prova? Esta ação não pode ser desfeita."
        confirmText="Sim, excluir"
        cancelText="Não, voltar"
        variant="danger"
      />
    </motion.div>
  );
};

export default Exams;
