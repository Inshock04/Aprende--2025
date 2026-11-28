import { useState } from 'react';
import { X, Plus, Trash2, Save, Image as ImageIcon, ChevronDown, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Activity, Question, QuestionType, Subject } from '../../types';

interface ActivityFormProps {
  activity?: Activity;
  onSave: (activity: Activity) => void;
  onCancel: () => void;
  subjects?: Subject[]; // Disciplinas disponíveis para vinculação relacional
}

export default function ActivityForm({ activity, onSave, onCancel, subjects = [] }: ActivityFormProps) {
  // ==========================================
  // ESTADOS DO FORMULÁRIO
  // ==========================================
  const [title, setTitle] = useState(activity?.title || '');
  const [subjectId, setSubjectId] = useState(activity?.subjectId || (subjects.length > 0 ? subjects[0].id : ''));
  const [subject, setSubject] = useState(activity?.subject || (subjects.length > 0 ? subjects[0].name : ''));
  const [deadlineDate, setDeadlineDate] = useState(activity?.deadlineDate || '');
  const [questions, setQuestions] = useState<Question[]>(activity?.questions || []);

  // ==========================================
  // MANIPULAÇÃO DE QUESTÕES
  // ==========================================
  const addQuestion = () => {
    const newQuestion: Question = {
      id: Math.random().toString(36).substr(2, 9),
      text: '',
      type: 'multiple_choice',
      options: ['', ''],
      points: 2,
      correctAnswer: []
    };
    setQuestions([...questions, newQuestion]);
  };

  const removeQuestion = (id: string) => {
    setQuestions(questions.filter(q => q.id !== id));
  };

  const updateQuestion = (id: string, updates: Partial<Question>) => {
    setQuestions(questions.map(q => q.id === id ? { ...q, ...updates } : q));
  };

  // ==========================================
  // MANIPULAÇÃO DE ALTERNATIVAS
  // ==========================================
  const addOption = (questionId: string) => {
    setQuestions(questions.map(q => {
      if (q.id === questionId) {
        return { ...q, options: [...(q.options || []), ''] };
      }
      return q;
    }));
  };

  const removeOption = (questionId: string, optIdx: number) => {
    setQuestions(questions.map(q => {
      if (q.id === questionId) {
        const newOpts = [...(q.options || [])];
        newOpts.splice(optIdx, 1);
        
        let newCorrect = q.correctAnswer;
        const removedOpt = q.options![optIdx];
        if (Array.isArray(newCorrect)) {
          newCorrect = newCorrect.filter(c => c !== removedOpt);
        } else if (newCorrect === removedOpt) {
          newCorrect = '';
        }

        return { ...q, options: newOpts, correctAnswer: newCorrect };
      }
      return q;
    }));
  };

  const toggleCorrectAnswer = (questionId: string, option: string) => {
    setQuestions(questions.map(q => {
      if (q.id === questionId) {
        let newCorrect = Array.isArray(q.correctAnswer) ? [...q.correctAnswer] : [q.correctAnswer].filter(Boolean);
        
        if (newCorrect.includes(option)) {
          newCorrect = newCorrect.filter(c => c !== option);
        } else {
          newCorrect.push(option);
        }
        
        return { ...q, correctAnswer: newCorrect };
      }
      return q;
    }));
  };

  // ==========================================
  // VALIDAÇÃO E SALVAMENTO
  // ==========================================
  const handleSave = () => {
    if (!title || !deadlineDate || questions.length === 0) {
      alert('Por favor, preencha o título, o prazo e adicione pelo menos uma questão.');
      return;
    }

    const totalPoints = questions.reduce((acc, q) => acc + q.points, 0);

    const newActivity: Activity = {
      id: activity?.id || Math.random().toString(36).substr(2, 9),
      title,
      subject,
      subjectId, // Vínculo relacional com a disciplina selecionada
      teacherId: '', // placeholder, should be passed from App
      deadlineDate,
      status: activity?.status || 'Pendente',
      questions,
      totalPoints
    };

    onSave(newActivity);
  };

  // ==========================================
  // RENDERIZAÇÃO DO FORMULÁRIO
  // ==========================================
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-xl z-[100] flex items-center justify-center p-4 md:p-8">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="glass border border-white/10 w-full max-w-7xl max-h-[90vh] rounded-2xl overflow-hidden flex flex-col shadow-2xl shadow-black/50"
      >
        {/* Cabeçalho do Modal */}
        <div className="p-8 md:p-10 border-b border-white/5 flex justify-between items-center bg-white/5">
          <div className="flex items-center gap-5">
            <div className="w-14 h-14 sidebar-grad rounded-2xl flex items-center justify-center text-white shadow-lg">
              <Plus size={32} />
            </div>
            <div>
              <h2 className="text-2xl md:text-3xl font-extrabold font-display tracking-tight">{activity ? 'Editar Atividade' : 'Criar Nova Atividade'}</h2>
              <p className="text-sm text-[var(--text-muted)] font-medium">Preencha os detalhes para seus alunos.</p>
            </div>
          </div>
          <motion.button 


            onClick={onCancel} 
            className="p-3 hover:bg-white/10 rounded-2xl transition-all text-[var(--text-muted)] hover:text-white border border-transparent hover:border-white/5"
          >
            <X size={24} />
          </motion.button>
        </div>

        {/* Corpo do Formulário */}
        <div className="flex-1 overflow-y-auto p-8 md:p-12 space-y-12 custom-scrollbar">
          {/* Informações Básicas */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div className="space-y-8">
              <div className="space-y-3">
                <label className="text-xs font-extrabold text-[var(--text-muted)] ml-1">Título da Atividade</label>
                <input 
                  type="text" 
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Equações do Segundo Grau"
                  className="w-full glass border border-white/5 rounded-2xl py-5 px-6 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500/50 transition-all text-lg font-medium"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <label className="text-xs font-extrabold text-[var(--text-muted)] ml-1">Disciplina / Turma</label>
                  <div className="relative">
                    <select 
                      value={subjectId}
                      onChange={(e) => {
                        const selected = subjects.find(s => s.id === e.target.value);
                        setSubjectId(e.target.value);
                        setSubject(selected?.name || e.target.value);
                      }}
                      className="w-full glass border border-white/5 rounded-2xl py-5 px-6 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500/50 transition-all text-sm font-extrabold appearance-none cursor-pointer"
                    >
                      {subjects.length > 0 ? (
                        subjects.map(sub => (
                          <option key={sub.id} value={sub.id}>{sub.code} — {sub.name}</option>
                        ))
                      ) : (
                        <option value="">Nenhuma disciplina cadastrada</option>
                      )}
                    </select>
                    <ChevronDown size={20} className="absolute right-6 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                  </div>
                </div>
                <div className="space-y-3">
                  <label className="text-xs font-extrabold text-[var(--text-muted)] ml-1">Prazo Final</label>
                  <input 
                    type="datetime-local" 
                    value={deadlineDate}
                    onChange={(e) => setDeadlineDate(e.target.value)}
                    className="w-full glass border border-white/5 rounded-2xl py-5 px-6 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500/50 transition-all text-sm font-bold"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Seção de Questões */}
          <div className="pt-12 border-t border-white/5">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-12 gap-6">
              <div>
                <h3 className="text-2xl font-extrabold font-display tracking-tight">Questões da Atividade</h3>
                <p className="text-sm text-[var(--text-muted)] font-medium mt-1">Adicione questões de múltipla escolha, verdadeiro/falso ou dissertativas.</p>
              </div>
              <motion.button 


                onClick={addQuestion}
                className="flex items-center gap-3 bg-orange-500/10 text-orange-500 px-8 py-4 rounded-2xl text-sm font-extrabold hover:bg-orange-500 hover:text-white transition-all shadow-lg border border-orange-500/20"
              >
                <Plus size={20} />
                Adicionar Questão
              </motion.button>
            </div>

            <div className="space-y-12">
              <AnimatePresence mode="popLayout">
                {questions.map((q, idx) => (
                  <motion.div 
                    key={q.id} 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="glass border border-white/5 rounded-2xl p-8 md:p-12 relative group hover:border-orange-500/20 transition-all shadow-xl"
                  >
                    <motion.button 


                      onClick={() => removeQuestion(q.id)}
                      className="absolute top-8 right-8 p-3 text-zinc-600 transition-all bg-white/5 rounded-2xl border border-white/5"
                      title="Remover Questão"
                    >
                      <Trash2 size={20} />
                    </motion.button>

                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-12">
                      <div className="lg:col-span-3 space-y-8">
                        <div className="space-y-4">
                          <div className="flex items-center gap-4 mb-4">
                            <span className="w-10 h-10 rounded-xl bg-orange-500 text-white flex items-center justify-center text-sm font-extrabold shadow-lg">
                              {idx + 1}
                            </span>
                            <label className="text-xs font-extrabold text-[var(--text-muted)]">Enunciado da Questão</label>
                          </div>
                          <textarea 
                            value={q.text}
                            onChange={(e) => updateQuestion(q.id, { text: e.target.value })}
                            placeholder="Digite aqui o que você quer perguntar..."
                            className="w-full glass border border-white/5 rounded-2xl py-6 px-8 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500/50 transition-all text-lg font-medium min-h-[140px] resize-none leading-relaxed"
                          />
                        </div>

                        {q.type === 'multiple_choice' && (
                          <div className="space-y-6">
                            <div className="flex justify-between items-center">
                              <label className="text-xs font-extrabold text-[var(--text-muted)] ml-1">Alternativas (Marque as corretas)</label>
                              <button 
                                onClick={() => addOption(q.id)}
                                className="text-xs font-extrabold text-orange-500 hover:text-orange-400 flex items-center gap-2 transition-colors"
                              >
                                <Plus size={14} /> Adicionar Alternativa
                              </button>
                            </div>
                            <div className="grid grid-cols-1 gap-4">
                              {q.options?.map((opt, optIdx) => (
                                <motion.div 
                                  key={optIdx} 
                                  initial={{ opacity: 0, x: -10 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  className="flex items-center gap-4 group/opt"
                                >
                                  <motion.div 

                                    onClick={() => toggleCorrectAnswer(q.id, opt)}
                                    className={`w-8 h-8 rounded-xl border-2 flex items-center justify-center cursor-pointer transition-all shrink-0 ${
                                      (Array.isArray(q.correctAnswer) ? q.correctAnswer.includes(opt) : q.correctAnswer === opt) && opt !== ''
                                        ? 'bg-orange-500 border-orange-500 text-white shadow-lg' 
                                        : 'border-white/10 hover:border-orange-500/50'
                                    }`}
                                  >
                                    {(Array.isArray(q.correctAnswer) ? q.correctAnswer.includes(opt) : q.correctAnswer === opt) && opt !== '' && <Check size={18} />}
                                  </motion.div>
                                  <input 
                                    type="text" 
                                    value={opt}
                                    onChange={(e) => {
                                      const newOpts = [...(q.options || [])];
                                      newOpts[optIdx] = e.target.value;
                                      updateQuestion(q.id, { options: newOpts });
                                    }}
                                    placeholder={`Opção ${optIdx + 1}`}
                                    className="flex-1 glass border border-white/5 rounded-2xl py-4 px-6 text-base font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500/50 transition-all"
                                  />
                                  {q.options!.length > 2 && (
                                    <button 
                                      onClick={() => removeOption(q.id, optIdx)}
                                      className="p-3 text-zinc-600 hover:text-red-500 opacity-0 group-hover/opt:opacity-100 transition-all bg-white/5 rounded-xl border border-white/5"
                                    >
                                      <X size={18} />
                                    </button>
                                  )}
                                </motion.div>
                              ))}
                            </div>
                          </div>
                        )}

                        {q.type === 'true_false' && (
                          <div className="flex flex-col sm:flex-row gap-6">
                            <motion.button 


                              onClick={() => updateQuestion(q.id, { correctAnswer: true })}
                              className={`flex-1 py-6 rounded-2xl font-extrabold text-base transition-all border ${q.correctAnswer === true ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/50 shadow-lg' : 'glass border-white/5 text-[var(--text-muted)] hover:border-emerald-500/30'}`}
                            >
                              Verdadeiro
                            </motion.button>
                            <motion.button 


                              onClick={() => updateQuestion(q.id, { correctAnswer: false })}
                              className={`flex-1 py-6 rounded-2xl font-extrabold text-base transition-all border ${q.correctAnswer === false ? 'bg-red-500/10 text-red-500 border-red-500/50 shadow-lg' : 'glass border-white/5 text-[var(--text-muted)] hover:border-red-500/30'}`}
                            >
                              Falso
                            </motion.button>
                          </div>
                        )}
                      </div>

                      <div className="space-y-8">
                        <div className="glass bg-white/5 p-8 rounded-2xl border border-white/5 space-y-8">
                          <div className="space-y-4">
                            <label className="text-xs font-extrabold text-[var(--text-muted)] ml-1">Tipo de Questão</label>
                            <div className="relative">
                              <select 
                                value={q.type}
                                onChange={(e) => updateQuestion(q.id, { type: e.target.value as QuestionType, options: e.target.value === 'multiple_choice' ? ['', ''] : undefined, correctAnswer: e.target.value === 'multiple_choice' ? [] : '' })}
                                className="w-full glass bg-black/40 border border-white/5 rounded-2xl py-4 pl-6 pr-12 text-xs font-extrabold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500/50 transition-all appearance-none cursor-pointer"
                              >
                                <option value="multiple_choice">MÚLTIPLA ESCOLHA</option>
                                <option value="true_false">VERDADEIRO/FALSO</option>
                                <option value="essay">DISSERTATIVA</option>
                              </select>
                              <ChevronDown size={18} className="absolute right-6 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                            </div>
                          </div>
                          <div className="space-y-4">
                            <label className="text-xs font-extrabold text-[var(--text-muted)] ml-1">Nota</label>
                            <div className="flex items-center gap-4">
                              <input 
                                type="number" 
                                value={q.points}
                                onChange={(e) => updateQuestion(q.id, { points: parseFloat(e.target.value) || 0 })}
                                className="w-full glass bg-black/40 border border-white/5 rounded-2xl py-4 px-4 text-center font-extrabold text-lg text-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500/50 transition-all"
                              />
                              <span className="text-xs font-extrabold text-[var(--text-muted)]">PTS</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Rodapé com Botões de Ação */}
        <div className="p-8 md:p-10 border-t border-white/5 flex flex-col sm:flex-row justify-end gap-6 bg-white/5">
          <motion.button 


            onClick={onCancel}
            className="px-10 py-5 rounded-2xl font-extrabold text-sm text-[var(--text-muted)] hover:text-white transition-all order-2 sm:order-1 glass border border-white/5"
          >
            Descartar
          </motion.button>
          <motion.button 


            onClick={handleSave}
            className="sidebar-grad text-white px-12 py-5 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-3 hover:shadow-2xl transition-all order-1 sm:order-2"
          >
            <Save size={20} />
            Finalizar Atividade
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}
