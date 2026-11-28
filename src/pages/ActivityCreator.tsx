import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowLeft, Save, Plus, Trash2, CheckCircle2, 
  Circle, HelpCircle, AlignLeft, Calendar, BookOpen, Clock, 
  Settings2, Image as ImageIcon, Target, Type, PenTool
} from 'lucide-react';
import { Subject, Question, QuestionType, AuthUser } from '../types';
import { adminService } from '../lib/adminService';
import Header from '../components/layout/Header';
import DateTimeInput from '../components/ui/DateTimeInput';

interface ActivityCreatorProps {
  currentUser: AuthUser;
  subjects: Subject[];
  onBack: () => void;
  onNavigate: (section: string) => void;
  onReload?: (subjectId?: string) => void;
  isDarkMode: boolean;
}

export default function ActivityCreator({ currentUser, subjects, onBack, onNavigate, onReload, isDarkMode }: ActivityCreatorProps) {
  // Configurações Gerais da Atividade
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [instructions, setInstructions] = useState('');
  const [deadline, setDeadline] = useState('');
  
  // Lista de Questões
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState<{type: 'success' | 'error', msg: string} | null>(null);

  // Derivados
  const totalPoints = questions.reduce((acc, q) => acc + (Number(q.points) || 0), 0);

  // ==========================================
  // LÓGICA DE QUESTÕES
  // ==========================================
  const addQuestion = (type: QuestionType) => {
    const newQuestion: Question = {
      id: `q-${Date.now()}`,
      type,
      text: '',
      points: 10,
      options: type === 'multiple_choice' ? ['Opção 1', 'Opção 2'] : undefined,
      correctAnswer: type === 'multiple_choice' ? ['Opção 1'] : type === 'true_false' ? 'true' : undefined
    };
    setQuestions([...questions, newQuestion]);
  };

  const updateQuestion = (id: string, updates: Partial<Question>) => {
    setQuestions(questions.map(q => q.id === id ? { ...q, ...updates } : q));
  };

  const removeQuestion = (id: string) => {
    setQuestions(questions.filter(q => q.id !== id));
  };

  const updateOption = (qId: string, optIndex: number, newValue: string) => {
    setQuestions(questions.map(q => {
      if (q.id !== qId || !q.options) return q;
      const newOptions = [...q.options];
      const oldVal = newOptions[optIndex];
      newOptions[optIndex] = newValue;
      
      // Se a opção que mudou era a resposta certa, atualiza a resposta certa
      let newCorrectAnswer = q.correctAnswer;
      if (Array.isArray(q.correctAnswer)) {
        if (q.correctAnswer.includes(oldVal)) {
          newCorrectAnswer = q.correctAnswer.map((ans: string) => ans === oldVal ? newValue : ans);
        }
      } else if (q.correctAnswer === oldVal) {
        newCorrectAnswer = newValue;
      }
      
      return { ...q, options: newOptions, correctAnswer: newCorrectAnswer };
    }));
  };

  const addOption = (qId: string) => {
    setQuestions(questions.map(q => {
      if (q.id !== qId || !q.options) return q;
      return { ...q, options: [...q.options, `Nova Opção ${q.options.length + 1}`] };
    }));
  };

  const removeOption = (qId: string, optIndex: number) => {
    setQuestions(questions.map(q => {
      if (q.id !== qId || !q.options) return q;
      const newOptions = q.options.filter((_, idx) => idx !== optIndex);
      return { ...q, options: newOptions };
    }));
  };

  // ==========================================
  // SALVAR NO BANCO
  // ==========================================
  const handleSave = async () => {
    if (!title || !subjectId || !deadline) {
      setFeedback({ type: 'error', msg: 'Preencha o Título, Disciplina e Data de Entrega.' });
      return;
    }
    if (questions.length === 0) {
      setFeedback({ type: 'error', msg: 'Adicione pelo menos uma questão.' });
      return;
    }
    
    // Validar se perguntas têm texto e opções válidas
    for (const q of questions) {
      if (!q.text.trim()) {
        setFeedback({ type: 'error', msg: 'Todas as questões precisam de um enunciado.' });
        return;
      }
      if (q.type === 'multiple_choice' && (!q.options || q.options.length < 2)) {
        setFeedback({ type: 'error', msg: 'Questões de múltipla escolha precisam de pelo menos 2 opções.' });
        return;
      }
    }

    setIsLoading(true);
    setFeedback(null);

    const result = await adminService.createActivity({
      subjectId,
      teacherId: currentUser.id,
      title,
      instructions,
      questions,
      totalPoints,
      deadlineDate: deadline,
      status: 'published'
    });

    setIsLoading(false);

    if (result.error) {
      setFeedback({ type: 'error', msg: result.error });
    } else {
      setFeedback({ type: 'success', msg: 'Atividade criada com sucesso!' });
      if (onReload) onReload(subjectId);
      setTimeout(() => {
        onNavigate('activities');
      }, 1500);
    }
  };

  // ==========================================
  // RENDERIZAÇÃO
  // ==========================================
  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-[var(--bg-body)] text-[var(--text-main)] relative">
      <div className={`flex items-center justify-between p-6 lg:px-12 border-b z-10 shrink-0 backdrop-blur-md ${
        isDarkMode ? 'border-white/5 bg-black/20' : 'border-zinc-200/80 bg-white/60'
      }`}>
        <div className="flex items-center gap-4">
          <button 
            onClick={onBack}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
              isDarkMode ? 'bg-white/5 hover:bg-white/10 text-white' : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-800'
            }`}
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className={`text-2xl font-black font-display tracking-tight ${isDarkMode ? 'text-white' : 'text-zinc-900'}`}>Criador de Atividades</h1>
            <p className={`text-xs font-medium ${isDarkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>Elabore provas e exercícios com correção automática</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="hidden md:flex flex-col items-end mr-4">
            <span className={`text-xs font-bold ${isDarkMode ? 'text-zinc-550' : 'text-zinc-400'}`}>Total de Pontos</span>
            <span className="text-2xl font-black text-orange-500">{totalPoints} <span className="text-sm text-zinc-550">pts</span></span>
          </div>
          <button 
            onClick={handleSave}
            disabled={isLoading}
            className="sidebar-grad text-white px-8 py-3.5 rounded-2xl font-extrabold flex items-center gap-2 hover:shadow-lg transition-all disabled:opacity-50 cursor-pointer"
          >
            <Save size={20} />
            {isLoading ? 'Salvando...' : 'Salvar e Publicar'}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 lg:p-12 custom-scrollbar">
        <div className="max-w-5xl mx-auto space-y-8 pb-32">
          
          {feedback && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
              className={`p-4 rounded-2xl font-bold flex items-center gap-3 ${
                feedback.type === 'success' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'
              }`}
            >
              {feedback.type === 'success' ? <CheckCircle2 size={20} /> : <HelpCircle size={20} />}
              {feedback.msg}
            </motion.div>
          )}

          {/* Configurações Gerais */}
          <div className={`border rounded-2xl p-8 md:p-10 space-y-8 transition-all duration-300 ${
            isDarkMode 
              ? 'glass border-white/5 shadow-2xl' 
              : 'bg-white border-zinc-200/80 shadow-xl'
          }`}>
            <div className={`flex items-center gap-3 border-b pb-4 ${isDarkMode ? 'border-white/5' : 'border-zinc-200/80'}`}>
              <Settings2 className="text-orange-500" size={24} />
              <h2 className={`text-xl font-bold font-display ${isDarkMode ? 'text-white' : 'text-zinc-950'}`}>Configurações Gerais</h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2 md:col-span-2">
                <label className={`text-xs font-bold ${isDarkMode ? 'text-zinc-400' : 'text-zinc-550'}`}>Título da Atividade</label>
                <input 
                  type="text" 
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="Ex: Prova Final de Cálculo II"
                  className={`w-full border rounded-2xl px-5 py-4 focus:outline-none focus:border-orange-500 transition-colors font-bold text-lg ${
                    isDarkMode 
                      ? 'bg-black/40 border-white/10 text-white placeholder:text-zinc-650' 
                      : 'bg-slate-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400'
                  }`}
                />
              </div>

              <div className="space-y-2">
                <label className={`text-xs font-bold ${isDarkMode ? 'text-zinc-400' : 'text-zinc-550'}`}>Disciplina Alvo</label>
                <div className="relative">
                  <BookOpen className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-500" size={20} />
                  <select 
                    value={subjectId}
                    onChange={e => setSubjectId(e.target.value)}
                    className={`w-full border rounded-2xl pl-14 pr-5 py-4 focus:outline-none focus:border-orange-500 transition-colors appearance-none font-bold ${
                      isDarkMode 
                        ? 'bg-black/40 border-white/10 text-white' 
                        : 'bg-slate-50 border-zinc-200 text-zinc-900'
                    }`}
                  >
                    <option value="" className={isDarkMode ? 'bg-zinc-900 text-white' : 'bg-white text-zinc-900'}>Selecione uma disciplina...</option>
                    {subjects.map(s => (
                      <option key={s.id} value={s.id} className={isDarkMode ? 'bg-zinc-900 text-white' : 'bg-white text-zinc-900'}>{s.name} ({s.code})</option>
                    ))}
                  </select>
                </div>
              </div>

              <DateTimeInput
                value={deadline}
                onChange={setDeadline}
                label="Data e Hora Limite"
              />

              <div className="space-y-2 md:col-span-2">
                <label className={`text-xs font-bold ${isDarkMode ? 'text-zinc-400' : 'text-zinc-550'}`}>Instruções aos Alunos (Opcional)</label>
                <textarea 
                  value={instructions}
                  onChange={e => setInstructions(e.target.value)}
                  placeholder="Descreva as regras da prova, o que é permitido consultar, etc."
                  rows={3}
                  className={`w-full border rounded-2xl px-5 py-4 focus:outline-none focus:border-orange-500 transition-colors resize-none font-medium text-sm ${
                    isDarkMode 
                      ? 'bg-black/40 border-white/10 text-white placeholder:text-zinc-650' 
                      : 'bg-slate-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-450'
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Construtor de Questões */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className={`text-2xl font-black font-display flex items-center gap-3 ${isDarkMode ? 'text-white' : 'text-zinc-900'}`}>
                <Target className="text-orange-500" />
                Questões da Atividade
              </h2>
              <span className={`font-bold text-sm ${isDarkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>{questions.length} questões</span>
            </div>

            <AnimatePresence>
              {questions.map((q, index) => (
                <motion.div 
                  key={q.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className={`border rounded-2xl p-8 relative group transition-all duration-300 ${
                    isDarkMode 
                      ? 'glass border-white/10 shadow-2xl' 
                      : 'bg-white border-zinc-200/80 shadow-xl'
                  }`}
                >
                  <button 
                    onClick={() => removeQuestion(q.id)}
                    className="absolute top-6 right-6 text-zinc-500 hover:text-red-500 hover:bg-red-500/10 p-2 rounded-xl transition-all opacity-0 group-hover:opacity-100 cursor-pointer"
                    title="Remover Questão"
                  >
                    <Trash2 size={20} />
                  </button>

                  <div className="flex flex-col md:flex-row gap-6 mb-6">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="w-8 h-8 rounded-full sidebar-grad flex items-center justify-center text-sm font-black text-white">
                          {index + 1}
                        </span>
                        <span className={`text-xs font-bold border px-3 py-1 rounded-full ${
                          isDarkMode 
                            ? 'text-orange-500 border-orange-500/20 bg-orange-500/10' 
                            : 'text-orange-650 border-orange-200 bg-orange-50/60'
                        }`}>
                          {q.type === 'multiple_choice'
                            ? 'Múltipla Escolha'
                            : q.type === 'true_false'
                              ? 'Verdadeiro ou Falso'
                              : q.type === 'pad'
                                ? 'PAD (Lousa de Cálculo)'
                                : 'Dissertativa'}
                        </span>
                      </div>
                      <textarea 
                        value={q.text}
                        onChange={e => updateQuestion(q.id, { text: e.target.value })}
                        placeholder="Digite o enunciado da questão..."
                        rows={2}
                        className={`w-full bg-transparent border-b focus:border-orange-500 px-0 py-2 focus:outline-none transition-colors resize-none font-bold text-lg ${
                          isDarkMode ? 'border-white/10 text-white placeholder:text-zinc-650' : 'border-zinc-200 text-zinc-900 placeholder:text-zinc-400'
                        }`}
                      />
                    </div>
                    
                    <div className="w-32 shrink-0 space-y-2">
                      <label className={`text-xs font-bold ${isDarkMode ? 'text-zinc-400' : 'text-zinc-550'}`}>Pontos</label>
                      <input 
                        type="number" 
                        value={q.points}
                        onChange={e => updateQuestion(q.id, { points: Number(e.target.value) })}
                        className={`w-full border rounded-xl px-4 py-3 focus:outline-none focus:border-orange-500 transition-colors font-black text-center text-xl ${
                          isDarkMode 
                            ? 'bg-black/40 border-white/10 text-white' 
                            : 'bg-slate-50 border-zinc-200 text-zinc-900'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Lógica Específica por Tipo */}
                  <div className="pl-11">
                    {q.type === 'multiple_choice' && (
                      <div className="space-y-3">
                        <label className={`text-xs font-bold block mb-2 ${isDarkMode ? 'text-zinc-400' : 'text-zinc-550'}`}>
                          Defina as opções e marque a correta (Correção Automática)
                        </label>
                        {q.options?.map((opt, optIdx) => (
                          <div key={optIdx} className="flex items-center gap-3">
                            <button 
                              onClick={() => {
                                const currentAnswers = Array.isArray(q.correctAnswer) ? [...q.correctAnswer] : (q.correctAnswer ? [q.correctAnswer] : []);
                                const isSelected = currentAnswers.includes(opt);
                                let newAnswers;
                                if (isSelected) {
                                  newAnswers = currentAnswers.filter(a => a !== opt);
                                } else {
                                  newAnswers = [...currentAnswers, opt];
                                }
                                updateQuestion(q.id, { correctAnswer: newAnswers });
                              }}
                              className={`w-6 h-6 rounded-md border-2 flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                                (Array.isArray(q.correctAnswer) ? q.correctAnswer.includes(opt) : q.correctAnswer === opt) 
                                  ? 'bg-emerald-500 border-emerald-500 text-white' 
                                  : (isDarkMode ? 'border-zinc-600 hover:border-zinc-400' : 'border-zinc-300 hover:border-zinc-400')
                              }`}
                            >
                              {(Array.isArray(q.correctAnswer) ? q.correctAnswer.includes(opt) : q.correctAnswer === opt) && <CheckCircle2 size={14} />}
                            </button>
                            <input 
                              type="text" 
                              value={opt}
                              onChange={e => updateOption(q.id, optIdx, e.target.value)}
                              className={`flex-1 border rounded-xl px-4 py-2 text-sm font-medium focus:outline-none transition-colors ${
                                (Array.isArray(q.correctAnswer) ? q.correctAnswer.includes(opt) : q.correctAnswer === opt) 
                                  ? (isDarkMode ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-100' : 'bg-emerald-50/60 border-emerald-500/50 text-emerald-900') 
                                  : (isDarkMode ? 'bg-black/20 border-white/5 text-zinc-350 focus:border-white/20' : 'bg-slate-50 border-zinc-200 text-zinc-700 focus:border-zinc-350')
                              }`}
                            />
                            {q.options!.length > 2 && (
                              <button 
                                onClick={() => removeOption(q.id, optIdx)}
                                className="text-zinc-500 hover:text-red-500 p-2 cursor-pointer"
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
                          </div>
                        ))}
                        <button 
                          onClick={() => addOption(q.id)}
                          className="mt-2 text-xs font-bold text-orange-500 hover:text-orange-400 flex items-center gap-1 cursor-pointer"
                        >
                          <Plus size={14} /> Adicionar Opção
                        </button>
                      </div>
                    )}

                    {q.type === 'true_false' && (
                      <div className="flex items-center gap-4 mt-4">
                        <span className={`text-xs font-bold ${isDarkMode ? 'text-zinc-400' : 'text-zinc-550'}`}>Gabarito:</span>
                        <button 
                          onClick={() => updateQuestion(q.id, { correctAnswer: 'true' })}
                          className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all border cursor-pointer ${
                            q.correctAnswer === 'true' 
                              ? (isDarkMode ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' : 'bg-emerald-50 border-emerald-500 text-emerald-700') 
                              : (isDarkMode ? 'bg-black/20 border-white/5 text-zinc-400 hover:bg-white/5' : 'bg-slate-100 border-zinc-200 text-zinc-650 hover:bg-slate-200/70')
                          }`}
                        >
                          Verdadeiro
                        </button>
                        <button 
                          onClick={() => updateQuestion(q.id, { correctAnswer: 'false' })}
                          className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all border cursor-pointer ${
                            q.correctAnswer === 'false' 
                              ? (isDarkMode ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' : 'bg-emerald-50 border-emerald-500 text-emerald-700') 
                              : (isDarkMode ? 'bg-black/20 border-white/5 text-zinc-400 hover:bg-white/5' : 'bg-slate-100 border-zinc-200 text-zinc-650 hover:bg-slate-200/70')
                          }`}
                        >
                          Falso
                        </button>
                      </div>
                    )}

                    {q.type === 'essay' && (
                      <div className={`border rounded-2xl p-4 flex items-start gap-3 mt-4 transition-colors duration-300 ${
                        isDarkMode ? 'bg-orange-500/5 border-orange-500/10' : 'bg-orange-50 border-orange-200/60'
                      }`}>
                        <HelpCircle className="text-orange-500 shrink-0 mt-0.5" size={18} />
                        <div>
                          <p className={`text-sm font-bold ${isDarkMode ? 'text-orange-200' : 'text-orange-950'}`}>Correção Manual</p>
                          <p className={`text-xs mt-1 leading-relaxed ${isDarkMode ? 'text-orange-200/70' : 'text-orange-700/80'}`}>
                            O sistema não fará a correção automática desta questão. O aluno digitará um texto livre e você atribuirá a nota posteriormente na aba de "Submissões".
                          </p>
                        </div>
                      </div>
                    )}

                    {q.type === 'pad' && (
                      <div className={`border rounded-2xl p-4 flex items-start gap-3 mt-4 transition-colors duration-300 ${
                        isDarkMode ? 'bg-purple-500/5 border-purple-500/20' : 'bg-purple-50 border-purple-200/70'
                      }`}>
                        <PenTool className="text-purple-500 shrink-0 mt-0.5" size={18} />
                        <div>
                          <p className={`text-sm font-bold ${isDarkMode ? 'text-purple-200' : 'text-purple-950'}`}>PAD — Lousa de Cálculo</p>
                          <p className={`text-xs mt-1 leading-relaxed ${isDarkMode ? 'text-purple-200/70' : 'text-purple-700/80'}`}>
                            O aluno terá um quadro branco interativo (Canvas) para desenhar cálculos matemáticos à mão livre e anexar a resolução visual.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Botões de Adicionar Nova Questão */}
            <div className="flex flex-col sm:flex-row gap-4 pt-6">
              <button 
                onClick={() => addQuestion('multiple_choice')}
                className={`flex-1 border p-5 rounded-2xl font-extrabold flex items-center justify-center gap-3 transition-all group cursor-pointer ${
                  isDarkMode 
                    ? 'glass border-orange-500/30 hover:bg-orange-500/10 text-orange-500' 
                    : 'bg-white border-orange-500/35 hover:bg-orange-50/50 text-orange-600 shadow-sm hover:shadow-md'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-orange-500/20 flex items-center justify-center transition-transform">
                  <Circle size={20} />
                </div>
                Múltipla Escolha
              </button>

              <button 
                onClick={() => addQuestion('true_false')}
                className={`flex-1 border p-5 rounded-2xl font-extrabold flex items-center justify-center gap-3 transition-all group cursor-pointer ${
                  isDarkMode 
                    ? 'glass border-blue-500/30 hover:bg-blue-500/10 text-blue-500' 
                    : 'bg-white border-blue-500/35 hover:bg-blue-50/50 text-blue-600 shadow-sm hover:shadow-md'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center transition-transform">
                  <CheckCircle2 size={20} />
                </div>
                Verdadeiro ou Falso
              </button>

              <button 
                onClick={() => addQuestion('essay')}
                className={`flex-1 border p-5 rounded-2xl font-extrabold flex items-center justify-center gap-3 transition-all group cursor-pointer ${
                  isDarkMode 
                    ? 'glass border-emerald-500/30 hover:bg-emerald-500/10 text-emerald-500' 
                    : 'bg-white border-emerald-500/35 hover:bg-emerald-50/50 text-emerald-650 shadow-sm hover:shadow-md'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center transition-transform">
                  <AlignLeft size={20} />
                </div>
                Dissertativa
              </button>

              <button 
                onClick={() => addQuestion('pad')}
                className={`flex-1 border p-5 rounded-2xl font-extrabold flex items-center justify-center gap-3 transition-all group cursor-pointer ${
                  isDarkMode 
                    ? 'glass border-purple-500/30 hover:bg-purple-500/10 text-purple-400' 
                    : 'bg-white border-purple-500/35 hover:bg-purple-50/50 text-purple-600 shadow-sm hover:shadow-md'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center transition-transform">
                  <PenTool size={20} />
                </div>
                PAD (Lousa)
              </button>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
