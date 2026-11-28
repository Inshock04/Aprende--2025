import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, GraduationCap, BookOpen, TrendingUp, Plus, School, 
  ChevronRight, ChevronLeft, Building, UserPlus, X, Loader2,
  SlidersHorizontal, Search, Info, Hash,
  Library
} from 'lucide-react';
import Header from '../components/layout/Header';
import { Subject, SchoolMember, Activity, Notification, SchoolClass, AuthUser } from '../types';
import { supabase } from '../lib/supabase';
import { adminService } from '../lib/adminService';
import {
  enrichSchoolMembers,
  generateDeterministicClassCode,
  saveClassCode,
} from '../lib/academicDataStore';

interface AdminDashboardProps {
  currentUser: AuthUser | null;
  classes: SchoolClass[];
  setClasses: React.Dispatch<React.SetStateAction<SchoolClass[]>>;
  subjects: Subject[];
  setSubjects: React.Dispatch<React.SetStateAction<Subject[]>>;
  schoolMembers: SchoolMember[];
  setSchoolMembers: React.Dispatch<React.SetStateAction<SchoolMember[]>>;
  activities: Activity[];
  userName: string;
  notifications: Notification[];
  onRemoveNotification: (id: string) => void;
  onMarkAsRead: (id: string) => void;
  onProfileClick: () => void;
  onNavigate: (section: string) => void;
  isDarkMode: boolean;
}

export default function AdminDashboard({
  currentUser, classes, setClasses, subjects, setSubjects, schoolMembers, setSchoolMembers,
  activities, userName, notifications, onRemoveNotification, onMarkAsRead, onProfileClick, onNavigate,
  isDarkMode
}: AdminDashboardProps) {
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'subjects' | 'students'>('subjects');

  // Modals state
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [isFlexibleEnrollmentModalOpen, setIsFlexibleEnrollmentModalOpen] = useState(false);
  
  // Loading states
  const [isLoading, setIsLoading] = useState(false);
  const [isEnrolling, setIsEnrolling] = useState<string | null>(null);
  const [modalFeedback, setModalFeedback] = useState<{ type: 'success' | 'error', msg: string, data?: string } | null>(null);

  // Filter states (Nome da turma, Turno, Código)
  const [filterClassName, setFilterClassName] = useState('');
  const [filterClassShift, setFilterClassShift] = useState<'Todos' | 'Manhã' | 'Tarde' | 'Noite' | 'Integral'>('Todos');
  const [filterClassCode, setFilterClassCode] = useState('');
  const [draftClassName, setDraftClassName] = useState('');
  const [draftClassShift, setDraftClassShift] = useState<'Todos' | 'Manhã' | 'Tarde' | 'Noite' | 'Integral'>('Todos');
  const [draftClassCode, setDraftClassCode] = useState('');

  // Form states
  const [className, setClassName] = useState('');
  const [classCode, setClassCode] = useState('');
  const [classShift, setClassShift] = useState<'Manhã' | 'Tarde' | 'Noite' | 'Integral'>('Manhã');

  const [studentName, setStudentName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [studentPassword, setStudentPassword] = useState('Mudar@1234');

  const totalStudents = schoolMembers.filter(m => m.role === 'student').length;
  const totalTeachers = schoolMembers.filter(m => m.role === 'teacher').length;

  const activeFilterCount =
    (filterClassName.trim() ? 1 : 0) +
    (filterClassShift !== 'Todos' ? 1 : 0) +
    (filterClassCode.trim() ? 1 : 0);

  const filteredClasses = classes.filter(cls => {
    const normalizedName = filterClassName.trim().toLowerCase();
    const normalizedCode = filterClassCode.trim().toLowerCase();
    const matchesName = !normalizedName || cls.name.toLowerCase().includes(normalizedName);
    const matchesShift = filterClassShift === 'Todos' || cls.shift === filterClassShift;
    const classSubjects = subjects.filter(s => s.classId === cls.id);
    const matchesCode =
      !normalizedCode ||
      (cls.code || '').toLowerCase().includes(normalizedCode) ||
      classSubjects.some(s => s.code.toLowerCase().includes(normalizedCode));
    return matchesName && matchesShift && matchesCode;
  });

  const openFilterModal = () => {
    setDraftClassName(filterClassName);
    setDraftClassShift(filterClassShift);
    setDraftClassCode(filterClassCode);
    setIsFilterModalOpen(true);
  };

  const handleApplyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    setFilterClassName(draftClassName);
    setFilterClassShift(draftClassShift);
    setFilterClassCode(draftClassCode);
    setIsFilterModalOpen(false);
  };

  const handleClearFilters = () => {
    setFilterClassName('');
    setFilterClassShift('Todos');
    setFilterClassCode('');
    setDraftClassName('');
    setDraftClassShift('Todos');
    setDraftClassCode('');
    setIsFilterModalOpen(false);
  };
  
  // A busca global agora é feita inteiramente pelo App.tsx no loadInstitutionData.
  // Não precisamos mais do fetchAdminData local pois ele estava sobrescrevendo
  // os dados com informações globais não filtradas.

  // ==========================================
  // AÇÕES COM O BANCO DE DADOS (SUPABASE REAL)
  // ==========================================
  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setIsLoading(true);
    setModalFeedback(null);

    if (!currentUser.institutionId) {
      const newId = `class-${Date.now()}`;
      const finalCode = classCode.trim().toUpperCase() || generateDeterministicClassCode({ id: newId, name: className, shift: classShift }, classes.length);
      saveClassCode(newId, finalCode);
      setClasses(prev => [...prev, { id: newId, name: className, code: finalCode, shift: classShift }]);
      setIsLoading(false);
      setIsClassModalOpen(false);
      setClassName('');
      setClassCode('');
      return;
    }

    // 1. Tentar salvar no Supabase
    console.log('[CreateClass] institutionId =', currentUser.institutionId);
    const { data, error } = await supabase.from('classes').insert([{
      institution_id: currentUser.institutionId,
      name: className,
      shift: classShift,
      year: new Date().getFullYear().toString()
    }]).select().single();

    if (error) {
      console.error('[CreateClass] Supabase error:', error);
      setModalFeedback({ type: 'error', msg: `Erro ao salvar: ${error.message}` });
      setIsLoading(false);
      return;
    }

    const newId = data ? data.id : `class-${Date.now()}`;
    const finalCode = classCode.trim().toUpperCase() || generateDeterministicClassCode({ id: newId, name: className, shift: classShift }, classes.length);
    saveClassCode(newId, finalCode, currentUser.institutionId);
    
    setClasses(prev => [...prev, { id: newId, name: className, code: finalCode, shift: classShift }]);
    setIsLoading(false);
    setIsClassModalOpen(false);
    setClassName('');
    setClassCode('');
  };

  const handleEnrollStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId || !currentUser) return;
    setIsLoading(true);
    setModalFeedback(null);

    const instId = currentUser.institutionId; 
    if (!instId) {
      const classSubjects = subjects.filter(s => s.classId === selectedClassId).map(s => s.id);
      const newId = `student-${Date.now()}`;
      const [enrichedStudent] = enrichSchoolMembers([{
        id: newId, name: studentName, email: studentEmail, role: 'student',
        subjectIds: classSubjects, status: 'ativo', joinedAt: new Date().toISOString(),
        classId: selectedClassId
      }], subjects);
      setSchoolMembers(prev => [...prev, enrichedStudent]);
      setModalFeedback({ type: 'success', msg: `Aluno matriculado com a senha:`, data: studentPassword });
      setIsLoading(false);
      setStudentName(''); setStudentEmail(''); setStudentPassword('Mudar@1234');
      return;
    }

    const { user, error, tempPassword } = await adminService.createUser({
      name: studentName,
      email: studentEmail,
      role: 'student',
      institutionId: instId,
      password: studentPassword,
      classId: selectedClassId
    });

    if (error && !error.includes('auth')) {
      const classSubjects = subjects.filter(s => s.classId === selectedClassId).map(s => s.id);
      const newId = `student-${Date.now()}`;
      const [enrichedStudent] = enrichSchoolMembers([{
        id: newId, name: studentName, email: studentEmail, role: 'student',
        subjectIds: classSubjects, status: 'ativo', joinedAt: new Date().toISOString(),
        classId: selectedClassId
      }], subjects, instId);
      setSchoolMembers(prev => [...prev, enrichedStudent]);
      setModalFeedback({ type: 'success', msg: `Aluno matriculado com a senha:`, data: studentPassword });
      setIsLoading(false);
      setStudentName(''); setStudentEmail(''); setStudentPassword('Mudar@1234');
      return;
    }

    if (user) {
      const classSubjects = subjects.filter(s => s.classId === selectedClassId);
      
      if (classSubjects.length > 0) {
        const enrollmentsToInsert = classSubjects.map(sub => ({
          student_id: user.id,
          subject_id: sub.id,
          class_id: selectedClassId
        }));
        await supabase.from('subject_enrollments').insert(enrollmentsToInsert);
        
        setSubjects(prev => prev.map(sub => 
          classSubjects.some(cs => cs.id === sub.id)
            ? { ...sub, studentIds: [...sub.studentIds, user.id] } 
            : sub
        ));
      }

      const [enrichedStudent] = enrichSchoolMembers([{
        id: user.id, name: user.name, email: user.email, role: 'student',
        subjectIds: classSubjects.map(s => s.id), status: 'ativo', joinedAt: new Date().toISOString(),
        classId: selectedClassId
      }], subjects, instId);
      setSchoolMembers(prev => [...prev, enrichedStudent]);
      setModalFeedback({ type: 'success', msg: `Matriculado com sucesso! A senha provisória dele é:`, data: tempPassword || studentPassword });
    } else if (error) {
      setModalFeedback({ type: 'error', msg: error });
    }

    setIsLoading(false);
    setStudentName(''); setStudentEmail(''); setStudentPassword('Mudar@1234');
  };

  const handleChangeTeacher = async (subjectId: string, newTeacherId: string) => {
    if (!currentUser) return;
    const { error } = await supabase
      .from('subjects')
      .update({ teacher_id: newTeacherId || null })
      .eq('id', subjectId);
      
    if (!error) {
       setSubjects(prev => prev.map(s => s.id === subjectId ? { 
         ...s, 
         teacherId: newTeacherId, 
         teacherName: newTeacherId ? (schoolMembers.find(m => m.id === newTeacherId)?.name || 'Professor') : 'Sem Professor' 
       } : s));
    }
  };

  const handleToggleEnrollment = async (studentId: string, isEnrolled: boolean) => {
    if (!selectedSubjectId || !selectedClassId) return;
    setIsEnrolling(studentId);

    if (isEnrolled) {
      // Remove enrollment
      const { error } = await supabase
        .from('subject_enrollments')
        .delete()
        .eq('student_id', studentId)
        .eq('subject_id', selectedSubjectId);

      if (!error) {
        setSubjects(prev => prev.map(s => s.id === selectedSubjectId ? {
          ...s,
          studentIds: s.studentIds.filter(id => id !== studentId)
        } : s));
      } else {
        console.error('Erro ao desmatricular:', error);
      }
    } else {
      // Add enrollment
      const { error } = await supabase
        .from('subject_enrollments')
        .insert([{
          student_id: studentId,
          subject_id: selectedSubjectId,
          class_id: selectedClassId
        }]);

      if (!error) {
        setSubjects(prev => prev.map(s => s.id === selectedSubjectId ? {
          ...s,
          studentIds: [...s.studentIds, studentId]
        } : s));
      } else {
        console.error('Erro ao matricular:', error);
      }
    }
    setIsEnrolling(null);
  };

  const headerProps = { userName, userRole: 'admin', notifications, onRemoveNotification, onMarkAsRead, onProfileClick };

  // ==========================================
  // RENDERIZAÇÃO CONDICIONAL DA DISCIPLINA
  // ==========================================
  if (selectedSubjectId) {
    const currentSubject = subjects.find(s => s.id === selectedSubjectId);
    if (!currentSubject) return null;
    
    // Alunos matriculados nesta disciplina específica
    const subjectStudents = schoolMembers.filter(m => m.role === 'student' && currentSubject.studentIds.includes(m.id));

    return (
      <div className="flex-1 flex flex-col h-screen overflow-hidden bg-[var(--bg-body)] text-[var(--text-main)] relative">
        <Header title="Gestão de Disciplina" {...headerProps} />
        
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          <div className="max-w-7xl mx-auto space-y-8">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setSelectedSubjectId(null)} 
                className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-all ${
                  isDarkMode 
                    ? 'bg-white/5 border-white/10 text-zinc-400 hover:text-white' 
                    : 'bg-white border-zinc-200 text-zinc-550 hover:text-zinc-900 shadow-sm'
                }`}
              >
                <ChevronLeft size={20} />
              </button>
              <div className="flex-1">
                <h1 className="text-3xl font-display font-extrabold mb-2">{currentSubject.name}</h1>
                <div className="flex items-center gap-4 text-sm">
                  <span className={`font-medium px-3 py-1 rounded-lg ${
                    isDarkMode ? 'text-zinc-400 bg-white/5' : 'text-zinc-650 bg-slate-100'
                  }`}>
                    Cód: {currentSubject.code}
                  </span>
                  <div className={`flex items-center gap-2 px-3 py-1 rounded-lg border transition-all ${
                    isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-zinc-200'
                  }`}>
                    <span className={isDarkMode ? 'text-zinc-400' : 'text-zinc-500'}>Professor:</span>
                    <select 
                      value={currentSubject.teacherId || ''} 
                      onChange={(e) => handleChangeTeacher(currentSubject.id, e.target.value)}
                      className="bg-transparent text-[var(--text-main)] font-bold outline-none cursor-pointer"
                    >
                      <option value="" className="bg-[var(--bg-card)] text-[var(--text-main)]">Sem Professor</option>
                      {schoolMembers.filter(m => m.role === 'teacher').map(t => (
                        <option key={t.id} value={t.id} className="bg-[var(--bg-card)] text-[var(--text-main)]">{t.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold font-display flex items-center gap-2">
                  <Users size={20} className="text-orange-500" /> Alunos Matriculados na Disciplina
                </h2>
                <button 
                  onClick={() => setIsFlexibleEnrollmentModalOpen(true)}
                  className={`px-4 py-2 text-sm font-bold rounded-xl transition-all flex items-center gap-2 ${
                    isDarkMode 
                      ? 'bg-white/10 hover:bg-white/20 text-white' 
                      : 'bg-zinc-900 hover:bg-zinc-800 text-white'
                  }`}
                >
                  <UserPlus size={16} /> Adicionar/Remover Alunos
                </button>
              </div>

              {subjectStudents.length === 0 ? (
                <div className={`p-12 border border-dashed rounded-3xl text-center transition-all ${
                  isDarkMode ? 'border-white/10 glass' : 'border-zinc-200 bg-white shadow-sm'
                }`}>
                  <Users size={48} className="mx-auto text-zinc-600 mb-4" />
                  <p className="text-zinc-550 font-medium">Nenhum aluno matriculado nesta disciplina ainda.</p>
                </div>
              ) : (
                <div className={`border rounded-2xl overflow-hidden transition-all ${
                  isDarkMode ? 'glass border-white/10' : 'bg-white border-zinc-200 shadow-xl'
                }`}>
                  <table className="w-full text-left">
                    <thead className={`border-b ${
                      isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-zinc-200'
                    }`}>
                      <tr>
                        <th className="p-4 text-xs font-bold text-zinc-450">Nome</th>
                        <th className="p-4 text-xs font-bold text-zinc-450">E-mail</th>
                        <th className="p-4 text-xs font-bold text-zinc-450 text-right">Ação</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${isDarkMode ? 'divide-white/5' : 'divide-zinc-100'}`}>
                      {subjectStudents.map(student => (
                        <tr key={student.id} className="hover:bg-black/[0.02] dark:hover:bg-white/5 transition-colors">
                          <td className="p-4 font-bold">{student.name}</td>
                          <td className="p-4 text-zinc-500">{student.email}</td>
                          <td className="p-4 text-right">
                            <button
                              onClick={() => handleToggleEnrollment(student.id, true)}
                              disabled={isEnrolling === student.id}
                              className="text-sm font-bold text-red-500 hover:text-red-400 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              {isEnrolling === student.id ? 'Removendo...' : 'Remover'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* MODAL: MATRÍCULA FLEXÍVEL */}
        {isFlexibleEnrollmentModalOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              className={`w-full max-w-2xl max-h-[80vh] flex flex-col rounded-2xl p-8 relative border transition-all duration-300 ${
                isDarkMode 
                  ? 'glass border-white/10 bg-zinc-900/90 backdrop-blur-xl' 
                  : 'bg-white border-zinc-200 shadow-2xl'
              }`}
            >
              <button 
                onClick={() => setIsFlexibleEnrollmentModalOpen(false)} 
                className={`absolute top-6 right-6 transition-colors ${
                  isDarkMode ? 'text-zinc-450 hover:text-white' : 'text-zinc-550 hover:text-zinc-950'
                }`}
              >
                <X size={20} />
              </button>
              <h2 className="text-2xl font-bold font-display mb-2">Matrícula Flexível</h2>
              <p className="text-zinc-500 text-sm mb-6 font-medium">Adicione ou remova alunos desta disciplina. Alunos da mesma turma já são matriculados automaticamente.</p>
              
              <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-6">
                {classes.map(cls => {
                  const classStudents = schoolMembers.filter(m => m.classId === cls.id && m.role === 'student');
                  if (classStudents.length === 0) return null;
                  return (
                    <div key={cls.id} className={`p-4 rounded-2xl border transition-all ${
                      isDarkMode ? 'bg-black/20 border-white/5' : 'bg-slate-50 border-zinc-200'
                    }`}>
                      <h3 className="text-sm font-extrabold text-orange-500 mb-3 flex items-center gap-2">
                        <School size={16} /> {cls.name}
                      </h3>
                      <div className="space-y-2">
                        {classStudents.map(student => {
                          const isEnrolled = currentSubject.studentIds.includes(student.id);
                          return (
                            <div key={student.id} className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                              isDarkMode ? 'glass bg-zinc-900/10' : 'bg-white border-zinc-150 shadow-sm'
                            }`}>
                              <div>
                                <p className="font-bold text-sm">{student.name}</p>
                                <p className="text-xs text-zinc-500 font-medium">{student.email}</p>
                              </div>
                              <button 
                                onClick={() => handleToggleEnrollment(student.id, isEnrolled)}
                                disabled={isEnrolling === student.id}
                                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-2 ${
                                  isEnrolled ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20' : 'bg-green-500/10 text-green-500 hover:bg-green-500/20'
                                }`}
                              >
                                {isEnrolling === student.id ? <Loader2 size={14} className="animate-spin" /> : (isEnrolled ? 'Remover' : 'Adicionar')}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // RENDERIZAÇÃO CONDICIONAL DA TURMA
  // ==========================================
  if (selectedClassId) {
    const currentClass = classes.find(c => c.id === selectedClassId);
    if (!currentClass) return null;

    const classSubjects = subjects.filter(s => s.classId === selectedClassId);
    const classStudents = schoolMembers.filter(m => 
      m.role === 'student' && m.classId === selectedClassId
    );

    return (
      <div className="flex-1 flex flex-col h-screen overflow-hidden bg-[var(--bg-body)] text-[var(--text-main)] relative">
        <Header title="Gestão da Instituição" {...headerProps} />
        
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          <div className="max-w-7xl mx-auto space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => setSelectedClassId(null)} 
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-all ${
                    isDarkMode 
                      ? 'bg-white/5 border-white/10 text-zinc-400 hover:text-white' 
                      : 'bg-white border-zinc-200 text-zinc-550 hover:text-zinc-900 shadow-sm'
                  }`}
                >
                  <ChevronLeft size={20} />
                </button>
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-3xl font-display font-extrabold">{currentClass.name}</h1>
                    {currentClass.code && (
                      <span className="text-xs font-extrabold text-orange-500 bg-orange-500/10 border border-orange-500/20 px-2.5 py-1 rounded-lg">
                        {currentClass.code}
                      </span>
                    )}
                  </div>
                  <p className="text-zinc-500 font-medium">Turno: {currentClass.shift}</p>
                </div>
              </div>
              <div className={`flex gap-2 p-1 rounded-2xl border transition-all ${
                isDarkMode ? 'bg-white/5 border-white/10' : 'bg-zinc-100 border-zinc-200/80 shadow-inner'
              }`}>
                <button 
                  onClick={() => setActiveTab('subjects')} 
                  className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${
                    activeTab === 'subjects' 
                      ? 'bg-orange-500 text-white shadow-lg' 
                      : (isDarkMode ? 'text-zinc-400 hover:text-white' : 'text-zinc-650 hover:text-zinc-950')
                  }`}
                >
                  Disciplinas
                </button>
                <button 
                  onClick={() => setActiveTab('students')} 
                  className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${
                    activeTab === 'students' 
                      ? 'bg-orange-500 text-white shadow-lg' 
                      : (isDarkMode ? 'text-zinc-400 hover:text-white' : 'text-zinc-650 hover:text-zinc-950')
                  }`}
                >
                  Alunos Matriculados
                </button>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {activeTab === 'subjects' ? (
                <motion.div key="subjects" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h2 className="text-xl font-bold font-display flex items-center gap-2">
                      <BookOpen size={20} className="text-orange-500" /> Grade Curricular
                    </h2>
                    <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border ${
                      isDarkMode
                        ? 'bg-white/5 border-white/10 text-zinc-300'
                        : 'bg-slate-50 border-zinc-200 text-zinc-600'
                    }`}>
                      <Info size={14} className="text-orange-500 shrink-0" />
                      <span>Disciplinas criadas pelos professores vinculados à turma (somente visualização)</span>
                    </div>
                  </div>
                  
                  {classSubjects.length === 0 ? (
                    <div className={`p-12 border border-dashed rounded-3xl text-center transition-all ${
                      isDarkMode ? 'border-white/10 glass' : 'border-zinc-200 bg-white shadow-sm'
                    }`}>
                      <BookOpen size={48} className="mx-auto text-zinc-600 mb-4" />
                      <p className="text-zinc-500 font-medium">
                        Nenhuma disciplina cadastrada nesta turma. As disciplinas aparecerão aqui assim que forem criadas pelos professores.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {classSubjects.map(subject => (
                        <div 
                          key={subject.id} 
                          onClick={() => setSelectedSubjectId(subject.id)} 
                          className={`p-5 border rounded-2xl transition-all cursor-pointer group ${
                            isDarkMode 
                              ? 'glass border-white/10 hover:border-orange-500/30' 
                              : 'bg-white border-zinc-200 hover:border-orange-500/30 shadow-md'
                          }`}
                        >
                          <div className="flex justify-between items-start mb-4">
                            <div className="w-10 h-10 rounded-xl bg-orange-500/20 flex items-center justify-center">
                              <BookOpen size={18} className="text-orange-500" />
                            </div>
                            <span className={`text-xs font-extrabold px-2 py-1 rounded-lg transition-colors ${
                              isDarkMode ? 'bg-white/5 text-zinc-400' : 'bg-slate-100 text-zinc-550'
                            }`}>{subject.code}</span>
                          </div>
                          <h3 className={`font-extrabold text-lg mb-1 transition-colors duration-300 ${
                            isDarkMode ? 'text-white' : 'text-zinc-850'
                          }`}>{subject.name}</h3>
                          <p className={`text-sm transition-colors duration-300 ${
                            isDarkMode ? 'text-zinc-400' : 'text-zinc-550'
                          }`}>Prof. {subject.teacherName}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div key="students" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold font-display flex items-center gap-2">
                      <Users size={20} className="text-orange-500" /> Alunos da Turma
                    </h2>
                    <button onClick={() => setIsStudentModalOpen(true)} className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-xl text-sm font-bold transition-colors flex items-center gap-2 shadow-lg">
                      <UserPlus size={16} /> Matricular Aluno
                    </button>
                  </div>

                  {modalFeedback && activeTab === 'students' && (
                    <div className={`p-4 rounded-2xl border ${modalFeedback.type === 'success' ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
                      <p className="font-bold text-sm text-center">
                        {modalFeedback.msg} {modalFeedback.data && <span className="px-2 py-1 bg-black/30 rounded-md font-mono text-white ml-2 select-all">{modalFeedback.data}</span>}
                      </p>
                    </div>
                  )}

                  {classStudents.length === 0 ? (
                    <div className={`p-12 border border-dashed rounded-3xl text-center transition-all ${
                      isDarkMode ? 'border-white/10 glass' : 'border-zinc-200 bg-white shadow-sm'
                    }`}>
                      <Users size={48} className="mx-auto text-zinc-600 mb-4" />
                      <p className="text-zinc-500 font-medium">Nenhum aluno matriculado nesta turma ainda.</p>
                    </div>
                  ) : (
                    <div className={`border rounded-2xl overflow-hidden transition-all ${
                      isDarkMode ? 'glass border-white/10' : 'bg-white border-zinc-200 shadow-xl'
                    }`}>
                      <table className="w-full text-left">
                        <thead className={`border-b ${
                          isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-zinc-200'
                        }`}>
                          <tr>
                            <th className="p-4 text-xs font-bold text-zinc-450">Nome</th>
                            <th className="p-4 text-xs font-bold text-zinc-450">E-mail</th>
                          </tr>
                        </thead>
                        <tbody className={`divide-y ${isDarkMode ? 'divide-white/5' : 'divide-zinc-150'}`}>
                          {classStudents.map(student => (
                            <tr key={student.id} className="hover:bg-black/[0.02] dark:hover:bg-white/5 transition-colors">
                              <td className="p-4 font-bold">{student.name}</td>
                              <td className="p-4 text-zinc-500">{student.email}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* MODAL: MATRICULAR ALUNO */}
        {isStudentModalOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              className={`w-full max-w-md rounded-2xl p-8 relative border transition-all duration-300 ${
                isDarkMode 
                  ? 'glass border-white/10 bg-zinc-900/90 backdrop-blur-xl' 
                  : 'bg-white border-zinc-200 shadow-2xl'
              }`}
            >
              <button 
                onClick={() => setIsStudentModalOpen(false)} 
                className={`absolute top-6 right-6 transition-colors ${
                  isDarkMode ? 'text-zinc-400 hover:text-white' : 'text-zinc-550 hover:text-zinc-950'
                }`}
              >
                <X size={20} />
              </button>
              <h2 className="text-2xl font-bold font-display mb-6">Matricular Novo Aluno</h2>
              <form onSubmit={handleEnrollStudent} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-extrabold text-zinc-550">Nome do Aluno</label>
                  <input 
                    type="text" 
                    required 
                    value={studentName} 
                    onChange={e => setStudentName(e.target.value)} 
                    className={`w-full border rounded-2xl py-3 px-4 transition-all focus:outline-none focus:border-orange-500/50 ${
                      isDarkMode ? 'bg-black/40 border-white/5 text-white' : 'bg-slate-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400'
                    }`} 
                    placeholder="Ex: João da Silva" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-extrabold text-zinc-550">E-mail Institucional</label>
                  <input 
                    type="email" 
                    required 
                    value={studentEmail} 
                    onChange={e => setStudentEmail(e.target.value)} 
                    className={`w-full border rounded-2xl py-3 px-4 transition-all focus:outline-none focus:border-orange-500/50 ${
                      isDarkMode ? 'bg-black/40 border-white/5 text-white' : 'bg-slate-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400'
                    }`} 
                    placeholder="Ex: joao@instituicao.edu.br" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-extrabold text-zinc-550">Senha Provisória (O aluno terá que mudar no 1º acesso)</label>
                  <input 
                    type="text" 
                    required 
                    value={studentPassword} 
                    onChange={e => setStudentPassword(e.target.value)} 
                    className={`w-full border rounded-2xl py-3 px-4 transition-all focus:outline-none focus:border-orange-500/50 ${
                      isDarkMode ? 'bg-black/40 border-white/5 text-white' : 'bg-slate-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400'
                    }`} 
                    placeholder="Ex: Mudar@1234" 
                  />
                </div>
                <button type="submit" disabled={isLoading} className="w-full mt-6 bg-orange-600 hover:bg-orange-500 text-white font-extrabold py-4 rounded-2xl transition-all flex justify-center">
                  {isLoading ? <Loader2 className="animate-spin" size={20} /> : 'Matricular e Gerar Senha'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // VISÃO GERAL (LISTA DE TURMAS)
  // ==========================================
  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-[var(--bg-body)] text-[var(--text-main)] relative">
      <Header title="Painel da Instituição" {...headerProps} />

      <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
        <div className="max-w-7xl mx-auto space-y-12">
          
          <div>
            <h2 className="text-xl font-bold font-display mb-6 flex items-center gap-2">
              <TrendingUp size={24} className="text-orange-500" /> Visão Geral
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard icon={School} title="Turmas" value={classes.length} color="text-fg-2" bg="bg-surface-3" isDarkMode={isDarkMode} />
              <StatCard icon={Library} title="Disciplinas" value={subjects.length} color="text-fg-2" bg="bg-surface-3" isDarkMode={isDarkMode} />
              <StatCard icon={BookOpen} title="Professores" value={totalTeachers} color="text-role-teacher" bg="bg-role-teacher-soft" isDarkMode={isDarkMode} />
              <StatCard icon={GraduationCap} title="Alunos" value={totalStudents} color="text-role-student" bg="bg-role-student-soft" isDarkMode={isDarkMode} />
            </div>
          </div>

          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <h2 className="text-xl font-bold font-display flex items-center gap-2">
                <Building size={24} className="text-orange-500" /> Gestão de Turmas
              </h2>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={openFilterModal}
                  className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 border cursor-pointer ${
                    activeFilterCount > 0
                      ? 'bg-orange-500/15 border-orange-500/40 text-orange-500'
                      : isDarkMode
                        ? 'bg-white/5 border-white/10 text-zinc-200 hover:bg-white/10'
                        : 'bg-white border-zinc-200 text-zinc-700 hover:bg-slate-50 shadow-sm'
                  }`}
                >
                  <SlidersHorizontal size={16} />
                  <span>Filtros</span>
                  {activeFilterCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-extrabold bg-orange-500 text-white">
                      {activeFilterCount}
                    </span>
                  )}
                </button>
                <button onClick={() => setIsClassModalOpen(true)} className="px-5 py-2.5 bg-orange-600 hover:bg-orange-500 text-white rounded-xl text-sm font-extrabold transition-colors flex items-center gap-2 shadow-lg cursor-pointer">
                  <Plus size={18} /> Nova Turma
                </button>
              </div>
            </div>

            {activeFilterCount > 0 && (
              <div className="flex flex-wrap items-center gap-2 mb-6">
                <span className="text-xs font-bold text-[var(--text-muted)] mr-1">Filtros ativos:</span>
                {filterClassName.trim() && (
                  <button
                    onClick={() => setFilterClassName('')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                      isDarkMode ? 'bg-white/5 border-white/10 text-zinc-200 hover:border-orange-500/40' : 'bg-white border-zinc-200 text-zinc-700 hover:border-orange-500/40'
                    }`}
                  >
                    <span>Nome: {filterClassName}</span>
                    <X size={12} className="text-orange-500" />
                  </button>
                )}
                {filterClassShift !== 'Todos' && (
                  <button
                    onClick={() => setFilterClassShift('Todos')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                      isDarkMode ? 'bg-white/5 border-white/10 text-zinc-200 hover:border-orange-500/40' : 'bg-white border-zinc-200 text-zinc-700 hover:border-orange-500/40'
                    }`}
                  >
                    <span>Turno: {filterClassShift}</span>
                    <X size={12} className="text-orange-500" />
                  </button>
                )}
                {filterClassCode.trim() && (
                  <button
                    onClick={() => setFilterClassCode('')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                      isDarkMode ? 'bg-white/5 border-white/10 text-zinc-200 hover:border-orange-500/40' : 'bg-white border-zinc-200 text-zinc-700 hover:border-orange-500/40'
                    }`}
                  >
                    <span>Código: {filterClassCode}</span>
                    <X size={12} className="text-orange-500" />
                  </button>
                )}
                <button
                  onClick={handleClearFilters}
                  className="text-xs font-extrabold text-orange-500 hover:text-orange-400 px-2 py-1 cursor-pointer"
                >
                  Limpar tudo
                </button>
              </div>
            )}

            {classes.length === 0 ? (
              <div className={`p-16 border border-dashed rounded-2xl text-center transition-all ${
                isDarkMode ? 'border-white/10 glass' : 'border-zinc-200 bg-white shadow-xl'
              }`}>
                <School size={48} className="mx-auto text-zinc-650 mb-4" />
                <h3 className={`text-xl font-bold mb-2 transition-colors duration-300 ${
                  isDarkMode ? 'text-white' : 'text-zinc-800'
                }`}>Nenhuma turma cadastrada</h3>
                <p className="text-zinc-500 font-medium max-w-lg mx-auto">Sua instituição está vazia. Comece criando a primeira turma para adicionar disciplinas e matricular alunos.</p>
              </div>
            ) : filteredClasses.length === 0 ? (
              <div className={`p-14 border border-dashed rounded-2xl text-center transition-all ${
                isDarkMode ? 'border-white/10 glass' : 'border-zinc-200 bg-white shadow-xl'
              }`}>
                <Search size={44} className="mx-auto text-orange-500/70 mb-4" />
                <h3 className={`text-xl font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-zinc-800'}`}>
                  Nenhuma turma encontrada para os filtros aplicados
                </h3>
                <p className="text-zinc-500 font-medium max-w-md mx-auto mb-6">
                  Tente ajustar o nome, turno ou código pesquisado no modal de filtros.
                </p>
                <button
                  onClick={handleClearFilters}
                  className="px-5 py-2.5 bg-orange-600 hover:bg-orange-500 text-white rounded-xl text-sm font-extrabold transition-colors cursor-pointer"
                >
                  Limpar Filtros
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredClasses.map(cls => {
                  const classSubjectCount = subjects.filter(s => s.classId === cls.id).length;
                  const classStudentCount = schoolMembers.filter(m => m.role === 'student' && m.classId === cls.id).length;
                  return (
                    <motion.div 
                      key={cls.id} 
 
 
                      onClick={() => setSelectedClassId(cls.id)} 
                      className={`p-6 border rounded-3xl cursor-pointer transition-all group relative overflow-hidden ${
                        isDarkMode 
                          ? 'glass border-white/10 hover:border-orange-500/50' 
                          : 'bg-white border-zinc-200 hover:border-orange-500/40 shadow-md'
                      }`}
                    >
                      <div className={`absolute top-0 right-0 w-32 h-32 rounded-full blur-2xl transition-colors duration-300 ${
                        isDarkMode ? 'bg-orange-500/5 group-hover:bg-orange-500/10' : 'bg-orange-500/[0.02] group-hover:bg-orange-500/[0.04]'
                      }`} />
                      <div className="flex justify-between items-start mb-6 relative z-10">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors duration-200 ${
                          isDarkMode ? 'bg-white/5 text-zinc-400 group-hover:bg-orange-500/20' : 'bg-slate-100 text-zinc-500 group-hover:bg-orange-500/10'
                        }`}>
                          <School size={24} className="transition-colors group-hover:text-orange-500" />
                        </div>
                        <div className="flex items-center gap-2">
                          {cls.code && (
                            <span className={`text-xs font-extrabold px-2.5 py-1 rounded-lg border ${
                              isDarkMode
                                ? 'bg-white/5 border-white/10 text-orange-400'
                                : 'bg-orange-50 border-orange-200 text-orange-600'
                            }`}>
                              {cls.code}
                            </span>
                          )}
                          <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <ChevronRight size={16} className="text-orange-500" />
                          </div>
                        </div>
                      </div>
                      <div className="relative z-10">
                        <h3 className={`text-xl font-extrabold font-display mb-1 transition-colors duration-300 ${
                          isDarkMode ? 'text-white' : 'text-zinc-800'
                        }`}>{cls.name}</h3>
                        <p className={`text-sm font-medium mb-6 transition-colors duration-300 ${
                          isDarkMode ? 'text-zinc-400' : 'text-zinc-500'
                        }`}>Turno {cls.shift}</p>
                        <div className={`flex items-center justify-between gap-4 pt-4 border-t transition-colors duration-300 ${
                          isDarkMode ? 'border-white/5' : 'border-zinc-150'
                        }`}>
                          <div className={`flex items-center gap-1.5 transition-colors duration-300 ${
                            isDarkMode ? 'text-zinc-400' : 'text-zinc-500'
                          }`}>
                            <BookOpen size={14} />
                            <span className="text-xs font-bold">{classSubjectCount} disciplinas</span>
                          </div>
                          <div className={`flex items-center gap-1.5 transition-colors duration-300 ${
                            isDarkMode ? 'text-zinc-400' : 'text-zinc-500'
                          }`}>
                            <Users size={14} />
                            <span className="text-xs font-bold">{classStudentCount} alunos</span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL: FILTROS DE TURMAS */}
      <AnimatePresence>
        {isFilterModalOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`w-full max-w-md rounded-2xl p-8 relative border transition-all duration-300 ${
                isDarkMode
                  ? 'glass border-white/10 bg-zinc-900/95 backdrop-blur-xl'
                  : 'bg-white border-zinc-200 shadow-2xl'
              }`}
            >
              <button
                onClick={() => setIsFilterModalOpen(false)}
                className={`absolute top-6 right-6 transition-colors ${
                  isDarkMode ? 'text-zinc-400 hover:text-white' : 'text-zinc-550 hover:text-zinc-950'
                }`}
              >
                <X size={20} />
              </button>

              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-orange-500/15 text-orange-500 flex items-center justify-center">
                  <SlidersHorizontal size={20} />
                </div>
                <div>
                  <h2 className="text-2xl font-bold font-display">Filtrar Turmas</h2>
                  <p className="text-xs text-[var(--text-muted)] font-medium">Busque por nome da turma, turno ou código.</p>
                </div>
              </div>

              <form onSubmit={handleApplyFilters} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-extrabold text-zinc-500 flex items-center gap-1.5">
                    <School size={12} className="text-orange-500" /> Nome da Turma
                  </label>
                  <input
                    type="text"
                    value={draftClassName}
                    onChange={e => setDraftClassName(e.target.value)}
                    className={`w-full border rounded-2xl py-3 px-4 transition-all focus:outline-none focus:border-orange-500/50 ${
                      isDarkMode ? 'bg-black/40 border-white/5 text-white placeholder:text-zinc-600' : 'bg-slate-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400'
                    }`}
                    placeholder="Ex: Engenharia de Software, Turma A..."
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-extrabold text-zinc-500 flex items-center gap-1.5">
                    <Hash size={12} className="text-orange-500" /> Código da Turma ou Disciplina
                  </label>
                  <input
                    type="text"
                    value={draftClassCode}
                    onChange={e => setDraftClassCode(e.target.value)}
                    className={`w-full border rounded-2xl py-3 px-4 transition-all focus:outline-none focus:border-orange-500/50 ${
                      isDarkMode ? 'bg-black/40 border-white/5 text-white placeholder:text-zinc-600' : 'bg-slate-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400'
                    }`}
                    placeholder="Ex: ESW-A01 ou MAT-101"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-extrabold text-zinc-500">Turno</label>
                  <select
                    value={draftClassShift}
                    onChange={e => setDraftClassShift(e.target.value as any)}
                    className={`w-full border rounded-2xl py-3 px-4 transition-all focus:outline-none focus:border-orange-500/50 outline-none ${
                      isDarkMode ? 'bg-black/40 border-white/5 text-white' : 'bg-slate-50 border-zinc-200 text-zinc-900'
                    }`}
                  >
                    <option value="Todos" className="bg-[var(--bg-card)] text-[var(--text-main)]">Todos os Turnos</option>
                    <option value="Manhã" className="bg-[var(--bg-card)] text-[var(--text-main)]">Manhã</option>
                    <option value="Tarde" className="bg-[var(--bg-card)] text-[var(--text-main)]">Tarde</option>
                    <option value="Noite" className="bg-[var(--bg-card)] text-[var(--text-main)]">Noite</option>
                    <option value="Integral" className="bg-[var(--bg-card)] text-[var(--text-main)]">Integral</option>
                  </select>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className={`flex-1 py-3.5 border rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                      isDarkMode
                        ? 'border-white/10 text-zinc-300 hover:bg-white/5'
                        : 'border-zinc-200 text-zinc-600 hover:bg-slate-50'
                    }`}
                  >
                    Limpar Filtros
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3.5 bg-orange-600 hover:bg-orange-500 text-white font-extrabold rounded-2xl text-xs transition-all shadow-lg cursor-pointer"
                  >
                    Aplicar Filtros
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: NOVA TURMA */}
      {isClassModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }} 
            animate={{ scale: 1, opacity: 1 }} 
            className={`w-full max-w-md rounded-2xl p-8 relative border transition-all duration-300 ${
              isDarkMode 
                ? 'glass border-white/10 bg-zinc-900/90 backdrop-blur-xl' 
                : 'bg-white border-zinc-200 shadow-2xl'
            }`}
          >
            <button 
              onClick={() => setIsClassModalOpen(false)} 
              className={`absolute top-6 right-6 transition-colors ${
                isDarkMode ? 'text-zinc-400 hover:text-white' : 'text-zinc-550 hover:text-zinc-950'
              }`}
            >
              <X size={20} />
            </button>
            <h2 className="text-2xl font-bold font-display mb-6">Criar Nova Turma</h2>
            <form onSubmit={handleCreateClass} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-extrabold text-zinc-550">Nome da Turma</label>
                <input 
                  type="text" 
                  required 
                  value={className} 
                  onChange={e => setClassName(e.target.value)} 
                  className={`w-full border rounded-2xl py-3 px-4 transition-all focus:outline-none focus:border-orange-500/50 ${
                    isDarkMode ? 'bg-black/40 border-white/5 text-white' : 'bg-slate-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400'
                  }`} 
                  placeholder="Ex: Engenharia Turma C" 
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-extrabold text-zinc-550">Código da Turma (Opcional)</label>
                <input 
                  type="text" 
                  value={classCode} 
                  onChange={e => setClassCode(e.target.value)} 
                  className={`w-full border rounded-2xl py-3 px-4 transition-all focus:outline-none focus:border-orange-500/50 ${
                    isDarkMode ? 'bg-black/40 border-white/5 text-white' : 'bg-slate-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400'
                  }`} 
                  placeholder="Ex: ENG-C01" 
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-extrabold text-zinc-550">Turno</label>
                <select 
                  value={classShift} 
                  onChange={e => setClassShift(e.target.value as any)} 
                  className={`w-full border rounded-2xl py-3 px-4 transition-all focus:outline-none focus:border-orange-500/50 outline-none appearance-none ${
                    isDarkMode ? 'bg-black/40 border-white/5 text-white' : 'bg-slate-50 border-zinc-200 text-zinc-900'
                  }`}
                >
                  <option value="Manhã" className="bg-[var(--bg-card)] text-[var(--text-main)]">Manhã</option>
                  <option value="Tarde" className="bg-[var(--bg-card)] text-[var(--text-main)]">Tarde</option>
                  <option value="Noite" className="bg-[var(--bg-card)] text-[var(--text-main)]">Noite</option>
                  <option value="Integral" className="bg-[var(--bg-card)] text-[var(--text-main)]">Integral</option>
                </select>
              </div>
              <button type="submit" disabled={isLoading} className="w-full mt-6 bg-orange-600 hover:bg-orange-500 text-white font-extrabold py-4 rounded-2xl transition-all flex justify-center">
                {isLoading ? <Loader2 className="animate-spin" size={20} /> : 'Salvar Turma'}
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, title, value, color, bg, isDarkMode }: any) {
  return (
    <div className={`p-5 rounded-2xl flex items-center gap-4 border transition-all duration-300 ${
      isDarkMode 
        ? 'glass border-white/10 bg-zinc-900/40' 
        : 'bg-white border-zinc-200 shadow-md'
    }`}>
      <div className={`w-12 h-12 rounded-xl ${bg} flex items-center justify-center shrink-0`}>
        <Icon size={24} className={color} />
      </div>
      <div>
        <p className="text-xs font-extrabold text-zinc-500">{title}</p>
        <p className="text-2xl font-display font-extrabold leading-none mt-1 text-[var(--text-main)]">{value}</p>
      </div>
    </div>
  );
}
