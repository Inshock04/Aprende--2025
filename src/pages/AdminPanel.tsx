import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  GraduationCap, 
  BookOpen, 
  Plus, 
  Trash2, 
  Search, 
  Mail, 
  X,
  Layers,
  ChevronDown,
  ChevronRight,
  Phone,
  Hash,
  ShieldAlert,
  ClipboardList,
  Sparkles,
  School,
  Eye,
  Info
} from 'lucide-react';
import Header from '../components/layout/Header';
import ConfirmationModal from '../components/ui/ConfirmationModal';
import StudentProfileModal from '../components/modals/StudentProfileModal';
import {
  Activity,
  AuthUser,
  Notification,
  SchoolClass,
  SchoolMember,
  Subject,
} from '../types';
import { supabase } from '../lib/supabase';
import { adminService } from '../lib/adminService';
import {
  enrichSchoolMembers,
  saveMemberMetadata,
} from '../lib/academicDataStore';

interface AdminPanelProps {
  currentUser: AuthUser | null;
  classes: SchoolClass[];
  schoolMembers: SchoolMember[];
  setSchoolMembers: React.Dispatch<React.SetStateAction<SchoolMember[]>>;
  subjects: Subject[];
  setSubjects: React.Dispatch<React.SetStateAction<Subject[]>>;
  activities?: Activity[];
  userRole: string;
  userName: string;
  notifications: Notification[];
  onRemoveNotification: (id: string) => void;
  onMarkAsRead: (id: string) => void;
  onProfileClick: () => void;
  isDarkMode: boolean;
}

type TabType = 'teachers' | 'students' | 'subjects';
type InsightFilterMode = 'all' | 'negative_points' | 'active_calls' | 'academic_risk';

export default function AdminPanel({
  currentUser,
  classes,
  schoolMembers,
  setSchoolMembers,
  subjects,
  setSubjects,
  activities = [],
  userRole,
  userName,
  notifications,
  onRemoveNotification,
  onMarkAsRead,
  onProfileClick,
  isDarkMode
}: AdminPanelProps) {
  const isTeacher = userRole === 'teacher';
  const [activeTab, setActiveTab] = useState<TabType>(isTeacher ? 'students' : 'teachers');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Filtros Avançados
  const [filterClassId, setFilterClassId] = useState<string>('all');
  const [filterSubjectId, setFilterSubjectId] = useState<string>('all');
  const [filterInsightMode, setFilterInsightMode] = useState<InsightFilterMode>('all');

  // Modais de Criação e Perfil
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [selectedTeacherForProfile, setSelectedTeacherForProfile] = useState<SchoolMember | null>(null);
  const [selectedStudentForProfile, setSelectedStudentForProfile] = useState<SchoolMember | null>(null);

  // Estados de formulário de membros
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberPhone, setMemberPhone] = useState('');
  const [memberRa, setMemberRa] = useState('');
  const [memberGuardianName, setMemberGuardianName] = useState('');
  const [memberGuardianPhone, setMemberGuardianPhone] = useState('');
  const [memberRole, setMemberRole] = useState<'teacher' | 'student'>('teacher');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [memberPassword] = useState('Mudar@1234');
  
  // Loading and Feedback
  const [isLoading, setIsLoading] = useState(false);
  const [modalFeedback, setModalFeedback] = useState<{ type: 'success' | 'error', msg: string, data?: string } | null>(null);

  // Delete Confirmation
  const [memberToDelete, setMemberToDelete] = useState<SchoolMember | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const myStudentIds = isTeacher
    ? subjects.filter(s => s.teacherId === currentUser?.id).flatMap(s => s.studentIds)
    : [];

  // Filtra dados com base na aba ativa e na busca
  const teachers = isTeacher ? [] : schoolMembers.filter(m => m.role === 'teacher');
  const students = isTeacher 
    ? schoolMembers.filter(m => m.role === 'student' && myStudentIds.includes(m.id))
    : schoolMembers.filter(m => m.role === 'student');

  const availableSubjects = isTeacher
    ? subjects.filter(s => s.teacherId === currentUser?.id)
    : subjects;

  const filteredTeachers = teachers.filter(t => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      t.name.toLowerCase().includes(q) ||
      t.email.toLowerCase().includes(q) ||
      (t.phone || '').toLowerCase().includes(q);
    const matchesSubject =
      filterSubjectId === 'all' ||
      subjects.some(s => s.id === filterSubjectId && s.teacherId === t.id);
    return matchesSearch && matchesSubject;
  });

  const filteredStudents = students
    .filter(s => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.ra || '').toLowerCase().includes(q) ||
        (s.guardianPhone || '').toLowerCase().includes(q);
      const matchesClass = filterClassId === 'all' || s.classId === filterClassId;
      const matchesSubject =
        filterSubjectId === 'all' ||
        subjects.find(sub => sub.id === filterSubjectId)?.studentIds.includes(s.id);

      const negPoints = s.negativePoints ?? 0;
      const activeCalls = s.activeCallsCount ?? (s.calls?.filter(c => c.status === 'ativo').length || 0);
      const hasDifficulty = s.difficultSubjects?.some(d => d.level !== 'Adequado');

      const matchesInsight =
        filterInsightMode === 'all'
          ? true
          : filterInsightMode === 'negative_points'
            ? negPoints > 0
            : filterInsightMode === 'active_calls'
              ? activeCalls > 0
              : Boolean(hasDifficulty || negPoints > 0 || activeCalls > 0);

      return matchesSearch && matchesClass && matchesSubject && matchesInsight;
    })
    .sort((a, b) => {
      if (filterInsightMode === 'negative_points') {
        return (b.negativePoints ?? 0) - (a.negativePoints ?? 0);
      }
      if (filterInsightMode === 'active_calls') {
        const callsB = b.activeCallsCount ?? (b.calls?.filter(c => c.status === 'ativo').length || 0);
        const callsA = a.activeCallsCount ?? (a.calls?.filter(c => c.status === 'ativo').length || 0);
        return callsB - callsA;
      }
      if (filterInsightMode === 'academic_risk') {
        const riskB = (b.negativePoints ?? 0) + (b.activeCallsCount ?? 0) * 3;
        const riskA = (a.negativePoints ?? 0) + (a.activeCallsCount ?? 0) * 3;
        return riskB - riskA;
      }
      return 0;
    });

  const filteredSubjects = subjects.filter(s => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.code.toLowerCase().includes(q) ||
      s.teacherName.toLowerCase().includes(q);
    const matchesClass = filterClassId === 'all' || s.classId === filterClassId;
    return matchesSearch && matchesClass;
  });

  // Helper para turmas em que o professor leciona
  const getTeacherClassesAndSubjects = (teacherId: string) => {
    const teacherSubjects = subjects.filter(s => s.teacherId === teacherId);
    const grouped = new Map<string, { schoolClass: SchoolClass | null; subjects: Subject[] }>();

    teacherSubjects.forEach(sub => {
      const key = sub.classId || 'unassigned';
      const cls = sub.classId ? classes.find(c => c.id === sub.classId) || null : null;
      if (!grouped.has(key)) {
        grouped.set(key, { schoolClass: cls, subjects: [] });
      }
      grouped.get(key)!.subjects.push(sub);
    });

    return {
      teacherSubjects,
      classGroups: Array.from(grouped.values()),
    };
  };

  // ==========================================
  // FUNÇÕES DE CRUD
  // ==========================================
  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName || !memberEmail || !currentUser) return;
    setIsLoading(true);
    setModalFeedback(null);

    const instId = currentUser.institutionId;

    // Suporte ao Modo Demo (sem institutionId)
    if (!instId) {
      const newId = `${memberRole}-${Date.now()}`;
      if (memberRole === 'teacher') {
        saveMemberMetadata(newId, { phone: memberPhone.trim() || undefined });
      } else {
        saveMemberMetadata(newId, {
          ra: memberRa.trim() || undefined,
          guardianName: memberGuardianName.trim() || undefined,
          guardianPhone: memberGuardianPhone.trim() || undefined,
        });
      }

      const rawMember: SchoolMember = {
        id: newId,
        name: memberName,
        email: memberEmail,
        role: memberRole,
        status: 'ativo',
        joinedAt: new Date().toISOString(),
        phone: memberRole === 'teacher' ? memberPhone.trim() || undefined : undefined,
        ra: memberRole === 'student' ? memberRa.trim() || undefined : undefined,
        guardianName: memberRole === 'student' ? memberGuardianName.trim() || undefined : undefined,
        guardianPhone: memberRole === 'student' ? memberGuardianPhone.trim() || undefined : undefined,
        classId: memberRole === 'student' ? selectedClassId : undefined,
        subjectIds:
          memberRole === 'student' && selectedClassId
            ? subjects.filter(s => s.classId === selectedClassId).map(s => s.id)
            : [],
      };

      const [enriched] = enrichSchoolMembers([rawMember], subjects);
      setSchoolMembers(prev => [enriched, ...prev]);
      setModalFeedback({ type: 'success', msg: `Cadastrado! Senha:`, data: memberPassword });
      setIsLoading(false);
      setIsMemberModalOpen(false);
      setMemberName('');
      setMemberEmail('');
      setMemberPhone('');
      setMemberRa('');
      setMemberGuardianName('');
      setMemberGuardianPhone('');
      return;
    }

    const { user, error, tempPassword } = await adminService.createUser({
      institutionId: instId,
      name: memberName,
      email: memberEmail,
      role: memberRole,
      password: memberPassword,
      classId: memberRole === 'student' ? selectedClassId : undefined
    });

    if (error || !user) {
      setModalFeedback({ type: 'error', msg: error || 'Erro desconhecido.' });
      setIsLoading(false);
      return;
    }

    if (memberRole === 'teacher') {
      saveMemberMetadata(user.id, { phone: memberPhone.trim() || undefined }, instId);
    } else {
      saveMemberMetadata(
        user.id,
        {
          ra: memberRa.trim() || undefined,
          guardianName: memberGuardianName.trim() || undefined,
          guardianPhone: memberGuardianPhone.trim() || undefined,
        },
        instId,
      );
    }

    if (memberRole === 'student' && selectedClassId) {
      const classSubjects = subjects.filter(s => s.classId === selectedClassId);
      
      if (classSubjects.length > 0) {
        const enrollmentsToInsert = classSubjects.map(sub => ({
          student_id: user.id,
          subject_id: sub.id,
          class_id: selectedClassId
        }));
        
        const { error: enrollError } = await supabase
          .from('subject_enrollments')
          .insert(enrollmentsToInsert);
          
        if (!enrollError) {
          setSubjects(prev => prev.map(sub => 
            classSubjects.some(cs => cs.id === sub.id)
              ? { ...sub, studentIds: [...sub.studentIds, user.id] } 
              : sub
          ));
        }
      }
    }

    const rawMember: SchoolMember = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: memberRole,
      status: 'ativo',
      joinedAt: new Date().toISOString(),
      phone: memberRole === 'teacher' ? memberPhone.trim() || undefined : undefined,
      ra: memberRole === 'student' ? memberRa.trim() || undefined : undefined,
      guardianName: memberRole === 'student' ? memberGuardianName.trim() || undefined : undefined,
      guardianPhone: memberRole === 'student' ? memberGuardianPhone.trim() || undefined : undefined,
      classId: memberRole === 'student' ? selectedClassId : undefined,
      subjectIds:
        memberRole === 'student' && selectedClassId
          ? subjects.filter(s => s.classId === selectedClassId).map(s => s.id)
          : []
    };

    const [enriched] = enrichSchoolMembers([rawMember], subjects, instId);
    setSchoolMembers(prev => [enriched, ...prev]);
    setModalFeedback({ type: 'success', msg: `Cadastrado! Senha:`, data: tempPassword || memberPassword });
    setIsLoading(false);
    setIsMemberModalOpen(false);
    setMemberName('');
    setMemberEmail('');
    setMemberPhone('');
    setMemberRa('');
    setMemberGuardianName('');
    setMemberGuardianPhone('');
  };

  const executeDeleteMember = async () => {
    if (!memberToDelete) return;
    setIsDeleting(true);

    if (currentUser?.institutionId) {
      const { error } = await adminService.deleteUser(memberToDelete.id);
      if (error) {
        console.error('Erro ao excluir membro:', error);
        setIsDeleting(false);
        return;
      }
    }

    setSchoolMembers(prev => prev.filter(m => m.id !== memberToDelete.id));
    setSubjects(prev => prev.map(sub => ({
      ...sub,
      studentIds: sub.studentIds.filter(sId => sId !== memberToDelete.id),
      teacherId: sub.teacherId === memberToDelete.id ? '' : sub.teacherId,
      teacherName: sub.teacherId === memberToDelete.id ? 'Sem Professor' : sub.teacherName
    })));

    setIsDeleting(false);
    setMemberToDelete(null);
  };

  const handleDeleteSubject = async (id: string) => {
    if (currentUser?.institutionId) {
      const { error } = await supabase
        .from('subjects')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Erro ao deletar disciplina:', error);
        alert('Erro ao excluir disciplina no Supabase: ' + error.message);
        return;
      }
    }

    setSubjects(prev => prev.filter(s => s.id !== id));
  };

  const selectedTeacherData = selectedTeacherForProfile
    ? getTeacherClassesAndSubjects(selectedTeacherForProfile.id)
    : null;

  return (
    <div className="space-y-10 pb-12">
      {/* Header */}
      <Header 
        title="Controle Administrativo" 
        subtitle="Gerencie professores, alunos, responsáveis, ocorrências e disciplinas." 
        userName={userName}
        userRole={userRole}
        onProfileClick={onProfileClick}
        notifications={notifications}
        onRemoveNotification={onRemoveNotification}
        onMarkAsRead={onMarkAsRead}
      />

      {/* Título e Ação Principal */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div />

        {!isTeacher && activeTab !== 'subjects' && (
          <div className="flex flex-wrap gap-4 w-full lg:w-auto">
            <motion.button


              onClick={() => {
                setMemberRole(activeTab === 'teachers' ? 'teacher' : 'student');
                setIsMemberModalOpen(true);
              }}
              className="sidebar-grad text-white px-8 py-3.5 rounded-2xl font-extrabold flex items-center gap-2 shadow-xl transition-all w-full lg:w-auto justify-center cursor-pointer"
            >
              <Plus size={18} />
              Adicionar {activeTab === 'teachers' ? 'Professor' : 'Aluno'}
            </motion.button>
          </div>
        )}
      </div>

      {/* Mensagem de Feedback de Criação de Senha */}
      <AnimatePresence>
        {modalFeedback && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`p-5 rounded-2xl border flex items-center justify-between shadow-xl ${
              modalFeedback.type === 'success' 
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' 
                : 'bg-red-500/10 border-red-500/20 text-red-500'
            }`}
          >
            <div>
              <p className="font-bold text-sm">{modalFeedback.msg}</p>
              {modalFeedback.data && (
                <p className="font-extrabold text-2xl mt-1">{modalFeedback.data}</p>
              )}
            </div>
            <button onClick={() => setModalFeedback(null)} className="p-3 hover:bg-black/20 rounded-xl transition-all cursor-pointer">
              <X size={20} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Navegação de Abas + Barra de Busca e Filtros (separadas em linhas próprias para nunca cortar a navegação) */}
      <div className="space-y-4">
        {/* Linha 1: Navegação por Abas protegida contra corte/esmagamento */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            className={`inline-flex max-w-full gap-2 p-1.5 border rounded-2xl overflow-x-auto custom-scrollbar shrink-0 transition-all duration-300 ${
              isDarkMode ? 'glass border-[var(--border)]' : 'bg-zinc-100 border-zinc-200 shadow-inner'
            }`}
          >
            {[
              { id: 'teachers', label: 'Professores', count: teachers.length },
              { id: 'students', label: 'Alunos', count: students.length },
              { id: 'subjects', label: 'Disciplinas', count: subjects.length }
            ]
              .filter(tab => (isTeacher ? tab.id === 'students' : true))
              .map(tab => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id as TabType);
                    setSearchQuery('');
                    setFilterClassId('all');
                    setFilterSubjectId('all');
                    setFilterInsightMode('all');
                  }}
                  className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all relative shrink-0 cursor-pointer ${
                    activeTab === tab.id 
                      ? 'text-fg' 
                      : (isDarkMode ? 'text-[var(--text-muted)] hover:text-white' : 'text-zinc-550 hover:text-zinc-900')
                  }`}
                >
                  {activeTab === tab.id && (
                    <motion.div 
                      layoutId="admin-active-tab"
                      className="absolute inset-0 bg-surface-3 rounded-xl"
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2 whitespace-nowrap">
                    {tab.label}
                    <span className={`px-2 py-0.5 rounded-full text-xs ${
                      activeTab === tab.id 
                        ? 'bg-white/20' 
                        : (isDarkMode ? 'bg-white/5 text-zinc-400' : 'bg-orange-500/10 text-orange-650 font-bold')
                    }`}>
                      {tab.count}
                    </span>
                  </span>
                </button>
              ))}
          </div>

          {activeTab === 'subjects' && !isTeacher && (
            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border ${
              isDarkMode
                ? 'bg-white/5 border-white/10 text-zinc-300'
                : 'bg-slate-50 border-zinc-200 text-zinc-600'
            }`}>
              <Info size={14} className="text-orange-500 shrink-0" />
              <span>Disciplinas criadas pelos professores (somente visualização)</span>
            </div>
          )}
        </div>

        {/* Linha 2: Barra de Pesquisa e Filtros com wrap automático */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Barra de Pesquisa */}
          <div className="relative flex-1 min-w-[230px]">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" size={18} />
            <input 
              type="text" 
              placeholder={
                activeTab === 'students'
                  ? 'Pesquisar por nome, e-mail, RA ou telefone...'
                  : activeTab === 'teachers'
                    ? 'Pesquisar por nome, e-mail ou telefone...'
                    : 'Pesquisar por disciplina, código ou professor...'
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`border rounded-2xl py-3 pl-11 pr-5 w-full focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500/50 transition-all text-sm font-medium h-12 ${
                isDarkMode ? 'glass border-[var(--border)] text-white' : 'bg-white border-zinc-200 text-zinc-900 shadow-sm'
              }`}
            />
          </div>

          {/* Filtro de Turma (Visível em Alunos e Disciplinas) */}
          {(activeTab === 'students' || activeTab === 'subjects') && (
            <div className="relative min-w-[200px] flex-1 sm:flex-none">
              <Layers className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" size={16} />
              <select 
                value={filterClassId} 
                onChange={(e) => setFilterClassId(e.target.value)}
                className={`border rounded-2xl py-3 pl-11 pr-10 appearance-none focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500/50 transition-all text-sm font-medium w-full h-12 cursor-pointer ${
                  isDarkMode ? 'glass border-[var(--border)] text-white' : 'bg-white border-zinc-200 text-zinc-900 shadow-sm'
                }`}
              >
                <option value="all" className="bg-[var(--bg-card)] text-[var(--text-main)]">Todas as Turmas</option>
                {classes.map(c => (
                  <option key={c.id} value={c.id} className="bg-[var(--bg-card)] text-[var(--text-main)]">
                    {c.name} ({c.shift})
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" size={16} />
            </div>
          )}

          {/* Filtro de Disciplina (Visível em Alunos e Professores) */}
          {(activeTab === 'students' || activeTab === 'teachers') && (
            <div className="relative min-w-[200px] flex-1 sm:flex-none">
              <BookOpen className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" size={16} />
              <select 
                value={filterSubjectId} 
                onChange={(e) => setFilterSubjectId(e.target.value)}
                className={`border rounded-2xl py-3 pl-11 pr-10 appearance-none focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500/50 transition-all text-sm font-medium w-full h-12 cursor-pointer ${
                  isDarkMode ? 'glass border-[var(--border)] text-white' : 'bg-white border-zinc-200 text-zinc-900 shadow-sm'
                }`}
              >
                <option value="all" className="bg-[var(--bg-card)] text-[var(--text-main)]">Todas as Disciplinas</option>
                {availableSubjects.map(s => (
                  <option key={s.id} value={s.id} className="bg-[var(--bg-card)] text-[var(--text-main)]">
                    {s.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" size={16} />
            </div>
          )}

          {/* Filtro de Insights (Pontos Negativos & Chamados Ativos - Visível em Alunos) */}
          {activeTab === 'students' && (
            <div className="relative min-w-[230px] flex-1 sm:flex-none">
              <Sparkles className="absolute left-4 top-1/2 -translate-y-1/2 text-orange-500 pointer-events-none" size={16} />
              <select
                value={filterInsightMode}
                onChange={(e) => setFilterInsightMode(e.target.value as InsightFilterMode)}
                className={`border rounded-2xl py-3 pl-11 pr-10 appearance-none focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500/50 transition-all text-sm font-medium w-full h-12 cursor-pointer ${
                  filterInsightMode !== 'all'
                    ? 'border-orange-500/50 bg-orange-500/10 text-orange-500 font-bold'
                    : isDarkMode
                      ? 'glass border-[var(--border)] text-white'
                      : 'bg-white border-zinc-200 text-zinc-900 shadow-sm'
                }`}
              >
                <option value="all" className="bg-[var(--bg-card)] text-[var(--text-main)]">
                  Insights: Todos os Alunos
                </option>
                <option value="negative_points" className="bg-[var(--bg-card)] text-[var(--text-main)]">
                  Mais Pontos Negativos
                </option>
                <option value="active_calls" className="bg-[var(--bg-card)] text-[var(--text-main)]">
                  Com Chamados Ativos
                </option>
                <option value="academic_risk" className="bg-[var(--bg-card)] text-[var(--text-main)]">
                  Em Atenção Acadêmica
                </option>
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" size={16} />
            </div>
          )}
        </div>
      </div>

      {/* Conteúdo por Aba */}
      {activeTab === 'teachers' && (
        <div>
          {filteredTeachers.length === 0 ? (
            <div className={`border rounded-2xl p-16 text-center text-[var(--text-muted)] font-medium ${
              isDarkMode ? 'glass border-[var(--border)]' : 'bg-white border-zinc-200 shadow-sm'
            }`}>
              Nenhum professor encontrado.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredTeachers.map(teacher => {
                const { teacherSubjects, classGroups } = getTeacherClassesAndSubjects(teacher.id);
                return (
                  <div
                    key={teacher.id}
                    onClick={() => setSelectedTeacherForProfile(teacher)}
                    className={`border rounded-3xl p-6 transition-all cursor-pointer group relative flex flex-col justify-between gap-5 ${
                      isDarkMode
                        ? 'glass border-[var(--border)] hover:border-orange-500/40'
                        : 'bg-white border-zinc-200 hover:border-orange-500/40 shadow-md'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="h-12 w-12 rounded-2xl bg-orange-500/10 text-orange-500 flex items-center justify-center font-bold shrink-0">
                          <GraduationCap size={22} />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-extrabold text-base text-[var(--text-main)] group-hover:text-orange-500 transition-colors truncate">
                            {teacher.name}
                          </h3>
                          <p className="text-xs text-[var(--text-muted)] font-medium flex items-center gap-1.5 mt-0.5 truncate">
                            <Mail size={12} className="shrink-0" />
                            <span className="truncate">{teacher.email}</span>
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMemberToDelete(teacher);
                        }}
                        title="Remover professor"
                        className="p-2 text-zinc-500 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all cursor-pointer shrink-0"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="flex items-center gap-2 text-[var(--text-muted)] font-semibold">
                        <Phone size={13} className="text-orange-500 shrink-0" />
                        <span>{teacher.phone || 'Telefone não informado'}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[var(--text-muted)] font-semibold">
                        <School size={13} className="text-orange-500 shrink-0" />
                        <span>
                          {classGroups.length} {classGroups.length === 1 ? 'turma' : 'turmas'} • {teacherSubjects.length}{' '}
                          {teacherSubjects.length === 1 ? 'disciplina' : 'disciplinas'}
                        </span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs font-extrabold text-orange-500">
                      <span>Ver turmas e contato</span>
                      <ChevronRight size={15} className="group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'students' && (
        <div className={`border rounded-2xl overflow-hidden shadow-2xl transition-all duration-300 ${
          isDarkMode ? 'glass border-[var(--border)]' : 'bg-white border-zinc-200/80 shadow-md'
        }`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={`border-b transition-all duration-300 ${
                  isDarkMode ? 'border-[var(--border)] bg-white/5' : 'border-zinc-200 bg-slate-50'
                }`}>
                  <th className="px-6 py-5 text-xs font-extrabold text-[var(--text-muted)]">Aluno & RA</th>
                  <th className="px-6 py-5 text-xs font-extrabold text-[var(--text-muted)]">Turma</th>
                  <th className="px-6 py-5 text-xs font-extrabold text-[var(--text-muted)]">Responsável</th>
                  <th className="px-6 py-5 text-xs font-extrabold text-[var(--text-muted)]">Insights / Chamados</th>
                  <th className="px-6 py-5 text-xs font-extrabold text-[var(--text-muted)] text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-16 text-[var(--text-muted)] font-medium">
                      Nenhum aluno encontrado para os filtros aplicados.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map(student => {
                    const studentClass = classes.find(c => c.id === student.classId);
                    const negPoints = student.negativePoints ?? 0;
                    const activeCalls =
                      student.activeCallsCount ??
                      (student.calls?.filter(c => c.status === 'ativo').length || 0);
                    return (
                      <tr
                        key={student.id}
                        onClick={() => setSelectedStudentForProfile(student)}
                        className={`transition-colors group cursor-pointer ${
                          isDarkMode ? 'hover:bg-white/5' : 'hover:bg-zinc-50'
                        }`}
                      >
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-4">
                            <div className="h-11 w-11 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center font-bold shrink-0">
                              <Users size={20} />
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-bold text-[var(--text-main)] group-hover:text-orange-500 transition-colors">
                                  {student.name}
                                </p>
                                <span className="text-xs font-extrabold px-2 py-0.5 rounded bg-orange-500/10 text-orange-500 border border-orange-500/15">
                                  {student.ra || 'RA-N/D'}
                                </span>
                              </div>
                              <p className="text-xs text-[var(--text-muted)] font-medium flex items-center gap-1.5 mt-0.5">
                                <Mail size={12} />
                                {student.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-5 text-xs font-bold text-[var(--text-main)]">
                          {studentClass ? (
                            <div>
                              <p>{studentClass.name}</p>
                              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                                Turno {studentClass.shift}
                              </p>
                            </div>
                          ) : (
                            <span className="text-[var(--text-muted)]">Sem turma</span>
                          )}
                        </td>

                        <td className="px-6 py-5 text-xs">
                          <p className="font-bold text-[var(--text-main)]">
                            {student.guardianName || 'Responsável não informado'}
                          </p>
                          <p className="text-xs text-orange-500 font-bold flex items-center gap-1 mt-0.5">
                            <Phone size={11} />
                            {student.guardianPhone || 'Sem telefone'}
                          </p>
                        </td>

                        <td className="px-6 py-5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-1 rounded-full border ${
                                negPoints > 0
                                  ? 'bg-red-500/10 text-red-500 border-red-500/20'
                                  : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                              }`}
                            >
                              <ShieldAlert size={11} />
                              {negPoints > 0 ? `-${negPoints} pts` : '0 pts neg.'}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-1 rounded-full border ${
                                activeCalls > 0
                                  ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                                  : isDarkMode
                                    ? 'bg-white/5 text-zinc-400 border-white/10'
                                    : 'bg-slate-100 text-zinc-600 border-zinc-200'
                              }`}
                            >
                              <ClipboardList size={11} />
                              {activeCalls} chamado(s)
                            </span>
                          </div>
                        </td>

                        <td className="px-6 py-5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedStudentForProfile(student);
                              }}
                              className="px-3 py-1.5 rounded-xl bg-orange-500/10 hover:bg-orange-500/20 text-orange-500 text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Eye size={14} />
                              Perfil
                            </button>
                            {!isTeacher && (
                              <button 
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setMemberToDelete(student);
                                }}
                                title="Remover aluno"
                                className="p-2 text-zinc-500 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all cursor-pointer"
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'subjects' && (
        <div className={`border rounded-2xl overflow-hidden shadow-2xl transition-all duration-300 ${
          isDarkMode ? 'glass border-[var(--border)]' : 'bg-white border-zinc-200/80 shadow-md'
        }`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={`border-b transition-all duration-300 ${
                  isDarkMode ? 'border-[var(--border)] bg-white/5' : 'border-zinc-200 bg-slate-50'
                }`}>
                  <th className="px-8 py-6 text-xs font-extrabold text-[var(--text-muted)]">Código / Nome</th>
                  <th className="px-8 py-6 text-xs font-extrabold text-[var(--text-muted)]">Turma</th>
                  <th className="px-8 py-6 text-xs font-extrabold text-[var(--text-muted)]">Professor</th>
                  <th className="px-8 py-6 text-xs font-extrabold text-[var(--text-muted)] text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredSubjects.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-16 text-[var(--text-muted)] font-medium">Nenhuma disciplina cadastrada.</td>
                  </tr>
                ) : (
                  filteredSubjects.map(subject => {
                    const cls = classes.find(c => c.id === subject.classId);
                    return (
                      <tr key={subject.id} className={`transition-colors group ${
                        isDarkMode ? 'hover:bg-white/5' : 'hover:bg-zinc-50'
                      }`}>
                        <td className="px-8 py-6">
                          <div className="flex items-center gap-4">
                            <div className="h-11 w-11 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center font-bold">
                              <BookOpen size={20} />
                            </div>
                            <div>
                              <span className="text-xs font-extrabold text-orange-500 bg-orange-500/10 px-2 py-0.5 rounded">
                                {subject.code}
                              </span>
                              <p className="font-bold text-[var(--text-main)] group-hover:text-orange-500 transition-colors mt-1.5">{subject.name}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-8 py-6 text-xs text-[var(--text-muted)] font-bold">
                          {cls ? `${cls.name} (${cls.shift})` : '—'}
                        </td>
                        <td className="px-8 py-6 text-sm text-[var(--text-muted)] font-bold">{subject.teacherName}</td>
                        <td className="px-8 py-6 text-right">
                          <button 
                            onClick={() => handleDeleteSubject(subject.id)}
                            className="p-2.5 text-zinc-500 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all cursor-pointer"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Perfil do Professor (Turmas que leciona, Nome Completo, E-mail, Telefone) */}
      <AnimatePresence>
        {selectedTeacherForProfile && selectedTeacherData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedTeacherForProfile(null)}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />

            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className={`border w-full max-w-2xl max-h-[88vh] overflow-y-auto custom-scrollbar rounded-2xl p-7 md:p-8 relative z-10 shadow-2xl space-y-6 ${
                isDarkMode ? 'bg-zinc-900/95 border-white/10 text-white' : 'bg-white border-zinc-200 text-zinc-900'
              }`}
            >
              <button
                type="button"
                onClick={() => setSelectedTeacherForProfile(null)}
                className={`absolute top-6 right-6 p-2 rounded-xl transition-colors cursor-pointer ${
                  isDarkMode ? 'text-zinc-400 hover:text-white hover:bg-white/5' : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100'
                }`}
              >
                <X size={20} />
              </button>

              <div className="flex items-center gap-4 pb-5 border-b border-[var(--border)] pr-10">
                <div className="w-16 h-16 rounded-2xl bg-orange-500/15 text-orange-500 flex items-center justify-center shrink-0">
                  <GraduationCap size={30} />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-extrabold text-orange-500 bg-orange-500/10 px-2.5 py-0.5 rounded-full">
                    Perfil do Professor
                  </span>
                  <h2 className="text-2xl font-extrabold font-display mt-1.5 truncate">
                    {selectedTeacherForProfile.name}
                  </h2>
                </div>
              </div>

              {/* Informações Pessoais e Contato */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className={`p-4 rounded-2xl border space-y-1 ${
                  isDarkMode ? 'bg-white/[0.03] border-white/10' : 'bg-slate-50 border-zinc-200'
                }`}>
                  <span className="text-xs font-extrabold text-[var(--text-muted)] flex items-center gap-1.5">
                    <Mail size={12} className="text-orange-500" /> E-mail Institucional
                  </span>
                  <p className="text-sm font-bold break-all">{selectedTeacherForProfile.email}</p>
                </div>

                <div className={`p-4 rounded-2xl border space-y-1 ${
                  isDarkMode ? 'bg-white/[0.03] border-white/10' : 'bg-slate-50 border-zinc-200'
                }`}>
                  <span className="text-xs font-extrabold text-[var(--text-muted)] flex items-center gap-1.5">
                    <Phone size={12} className="text-orange-500" /> Número de Telefone
                  </span>
                  <p className="text-sm font-bold text-orange-500">
                    {selectedTeacherForProfile.phone || 'Não informado'}
                  </p>
                </div>
              </div>

              {/* Turmas em que o professor exerce aula */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold flex items-center gap-2">
                    <School size={16} className="text-orange-500" />
                    Turmas em que Exerce Aula
                  </h3>
                  <span className="text-xs font-bold text-[var(--text-muted)]">
                    {selectedTeacherData.classGroups.length} turma(s) • {selectedTeacherData.teacherSubjects.length} disciplina(s)
                  </span>
                </div>

                {selectedTeacherData.classGroups.length === 0 ? (
                  <div className={`p-6 rounded-2xl border border-dashed text-center text-xs font-medium text-[var(--text-muted)] ${
                    isDarkMode ? 'border-white/10 bg-white/[0.02]' : 'border-zinc-200 bg-slate-50'
                  }`}>
                    Este professor ainda não possui turmas ou disciplinas vinculadas.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedTeacherData.classGroups.map((group, idx) => (
                      <div
                        key={group.schoolClass?.id || idx}
                        className={`p-4 rounded-2xl border space-y-3 ${
                          isDarkMode ? 'bg-white/[0.04] border-white/10' : 'bg-slate-50 border-zinc-200'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <School size={16} className="text-orange-500 shrink-0" />
                            <h4 className="font-extrabold text-sm">
                              {group.schoolClass ? group.schoolClass.name : 'Disciplinas sem turma definida'}
                            </h4>
                          </div>
                          {group.schoolClass && (
                            <div className="flex items-center gap-2">
                              {group.schoolClass.code && (
                                <span className="text-xs font-extrabold px-2 py-0.5 rounded bg-orange-500/10 text-orange-500 border border-orange-500/20">
                                  {group.schoolClass.code}
                                </span>
                              )}
                              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white/10 text-[var(--text-muted)]">
                                Turno {group.schoolClass.shift}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {group.subjects.map(sub => (
                            <div
                              key={sub.id}
                              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                                isDarkMode ? 'bg-black/25 border-white/10' : 'bg-white border-zinc-200'
                              }`}
                            >
                              <span className="text-xs font-extrabold text-orange-500">{sub.code}</span>
                              <span>{sub.name}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal: Perfil do Aluno (carregado sob demanda) */}
      <StudentProfileModal
        student={selectedStudentForProfile}
        isOpen={Boolean(selectedStudentForProfile)}
        onClose={() => setSelectedStudentForProfile(null)}
        subjects={subjects}
        classes={classes}
        activities={activities}
        isDarkMode={isDarkMode}
      />

      {/* Modal: Adicionar Membro */}
      <AnimatePresence>
        {isMemberModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMemberModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className={`border w-full max-w-lg max-h-[90vh] overflow-y-auto custom-scrollbar rounded-3xl p-8 relative z-10 shadow-2xl flex flex-col gap-6 transition-all duration-300 ${
                isDarkMode ? 'bg-[var(--bg-card)] border-[var(--border)]' : 'bg-white border-zinc-200 shadow-xl'
              }`}
            >
              <div className="flex justify-between items-center">
                <h3 className={`text-2xl font-bold font-display ${isDarkMode ? 'text-white' : 'text-zinc-900'}`}>Adicionar Novo Membro</h3>
                <button 
                  onClick={() => setIsMemberModalOpen(false)}
                  className={`p-2 rounded-lg transition-all cursor-pointer ${
                    isDarkMode ? 'text-[var(--text-muted)] hover:text-white hover:bg-white/5' : 'text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100'
                  }`}
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleAddMember} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-extrabold text-[var(--text-muted)]">Cargo / Função</label>
                  <div className={`flex gap-2 p-1 border rounded-xl transition-all duration-300 ${
                    isDarkMode ? 'bg-zinc-800/80 border-white/5' : 'bg-slate-100 border-zinc-200'
                  }`}>
                    <button 
                      type="button" 
                      onClick={() => setMemberRole('teacher')}
                      className={`flex-1 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        memberRole === 'teacher' ? 'bg-orange-600 text-white shadow-lg' : (isDarkMode ? 'text-[var(--text-muted)] hover:text-white' : 'text-zinc-500 hover:text-zinc-900')
                      }`}
                    >
                      Professor
                    </button>
                    <button 
                      type="button" 
                      onClick={() => setMemberRole('student')}
                      className={`flex-1 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        memberRole === 'student' ? 'bg-orange-600 text-white shadow-lg' : (isDarkMode ? 'text-[var(--text-muted)] hover:text-white' : 'text-zinc-500 hover:text-zinc-900')
                      }`}
                    >
                      Aluno
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-extrabold text-[var(--text-muted)]">Nome Completo</label>
                  <input 
                    type="text" 
                    required
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    placeholder="Ex: Ana Clara Lima"
                    className={`w-full border rounded-xl py-3 px-4 text-sm font-medium focus:outline-none focus:border-orange-500/50 transition-all ${
                      isDarkMode ? 'bg-zinc-900 border-[var(--border)] text-white placeholder:text-zinc-600' : 'bg-slate-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400'
                    }`}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-extrabold text-[var(--text-muted)]">E-mail Acadêmico</label>
                  <input 
                    type="email" 
                    required
                    value={memberEmail}
                    onChange={(e) => setMemberEmail(e.target.value)}
                    placeholder="Ex: ana.clara@escola.com"
                    className={`w-full border rounded-xl py-3 px-4 text-sm font-medium focus:outline-none focus:border-orange-500/50 transition-all ${
                      isDarkMode ? 'bg-zinc-900 border-[var(--border)] text-white placeholder:text-zinc-600' : 'bg-slate-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400'
                    }`}
                  />
                </div>

                {memberRole === 'teacher' ? (
                  <div className="space-y-2">
                    <label className="text-xs font-extrabold text-[var(--text-muted)]">Número de Telefone</label>
                    <input 
                      type="tel"
                      value={memberPhone}
                      onChange={(e) => setMemberPhone(e.target.value)}
                      placeholder="Ex: (11) 99999-0000"
                      className={`w-full border rounded-xl py-3 px-4 text-sm font-medium focus:outline-none focus:border-orange-500/50 transition-all ${
                        isDarkMode ? 'bg-zinc-900 border-[var(--border)] text-white placeholder:text-zinc-600' : 'bg-slate-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400'
                      }`}
                    />
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <label className="text-xs font-extrabold text-[var(--text-muted)]">RA do Aluno</label>
                        <div className="relative">
                          <Hash className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={14} />
                          <input 
                            type="text"
                            value={memberRa}
                            onChange={(e) => setMemberRa(e.target.value)}
                            placeholder="Ex: RA-20260099"
                            className={`w-full border rounded-xl py-3 pl-9 pr-3 text-sm font-medium focus:outline-none focus:border-orange-500/50 transition-all ${
                              isDarkMode ? 'bg-zinc-900 border-[var(--border)] text-white placeholder:text-zinc-600' : 'bg-slate-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400'
                            }`}
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-extrabold text-[var(--text-muted)]">Telefone do Responsável</label>
                        <input 
                          type="tel"
                          value={memberGuardianPhone}
                          onChange={(e) => setMemberGuardianPhone(e.target.value)}
                          placeholder="Ex: (11) 98888-1234"
                          className={`w-full border rounded-xl py-3 px-4 text-sm font-medium focus:outline-none focus:border-orange-500/50 transition-all ${
                            isDarkMode ? 'bg-zinc-900 border-[var(--border)] text-white placeholder:text-zinc-600' : 'bg-slate-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400'
                          }`}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-extrabold text-[var(--text-muted)]">Nome do Responsável</label>
                      <input 
                        type="text"
                        value={memberGuardianName}
                        onChange={(e) => setMemberGuardianName(e.target.value)}
                        placeholder="Ex: Maria Clara Lima"
                        className={`w-full border rounded-xl py-3 px-4 text-sm font-medium focus:outline-none focus:border-orange-500/50 transition-all ${
                          isDarkMode ? 'bg-zinc-900 border-[var(--border)] text-white placeholder:text-zinc-600' : 'bg-slate-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400'
                        }`}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-extrabold text-[var(--text-muted)]">Vincular à Turma</label>
                      <div className="relative">
                        <Layers className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={18} />
                        <select
                          value={selectedClassId}
                          onChange={(e) => setSelectedClassId(e.target.value)}
                          className={`w-full border rounded-2xl py-3.5 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500/50 appearance-none font-medium transition-all ${
                            isDarkMode ? 'bg-black/20 border-[var(--border)] text-white' : 'bg-slate-50 border-zinc-200 text-zinc-900'
                          }`}
                          required
                        >
                          <option value="" className="bg-[var(--bg-card)] text-[var(--text-main)]">Selecione uma turma</option>
                          {classes.map(c => (
                            <option key={c.id} value={c.id} className="bg-[var(--bg-card)] text-[var(--text-main)]">
                              {c.name} ({c.shift})
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" size={18} />
                      </div>
                    </div>
                  </>
                )}

                <div className="flex gap-4 pt-4">
                  <button 
                    type="button" 
                    onClick={() => setIsMemberModalOpen(false)}
                    className={`flex-1 py-3.5 border rounded-xl text-xs font-bold transition-all text-center cursor-pointer ${
                      isDarkMode ? 'border-[var(--border)] text-[var(--text-muted)] hover:bg-white/5' : 'border-zinc-200 text-zinc-500 hover:bg-zinc-50'
                    }`}
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit" 
                    disabled={isLoading || isDeleting}
                    className="flex-1 py-3.5 sidebar-grad text-white rounded-xl text-xs font-extrabold shadow-lg transition-all text-center disabled:opacity-50 cursor-pointer"
                  >
                    {isLoading ? 'Cadastrando...' : 'Confirmar Cadastro'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmationModal
        isOpen={!!memberToDelete}
        title="Remover Membro"
        message={`Tem certeza que deseja remover permanentemente o membro "${memberToDelete?.name}"? Esta ação não poderá ser desfeita e todas as atividades ou matrículas associadas serão perdidas.`}
        confirmText="Sim, remover membro"
        cancelText="Cancelar"
        variant="danger"
        onConfirm={executeDeleteMember}
        onClose={() => setMemberToDelete(null)}
      />
    </div>
  );
}
