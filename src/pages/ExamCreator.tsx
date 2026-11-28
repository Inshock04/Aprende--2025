import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Save,
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  HelpCircle,
  AlignLeft,
  Clock,
  Image as ImageIcon,
  PenTool,
  ShieldAlert,
  ShieldCheck,
  ChevronDown,
  AlertTriangle,
  Upload,
  Sparkles,
  X,
  Loader2,
} from 'lucide-react';
import { Subject, Question, QuestionType, AuthUser, Exam } from '../types';
import { adminService } from '../lib/adminService';
import { generateQuestionsWithAI } from '../lib/insightsApi';

interface ExamCreatorProps {
  currentUser: AuthUser;
  subjects: Subject[];
  onBack: () => void;
  onNavigate: (section: string) => void;
  onReload?: (subjectId?: string) => void;
  onCreatedExam?: (exam: Exam) => void;
  isDarkMode: boolean;
}

const PRESET_IMAGES = [
  {
    name: 'Laranja Tech',
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=60',
  },
  {
    name: 'Azul Abstrato',
    url: 'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?w=800&auto=format&fit=crop&q=60',
  },
  {
    name: 'Matemática Verde',
    url: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=800&auto=format&fit=crop&q=60',
  },
  {
    name: 'Roxo Código',
    url: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=60',
  },
];

const DURATION_OPTIONS = [
  { label: '10 minutos', minutes: 10 },
  { label: '15 minutos', minutes: 15 },
  { label: '20 minutos', minutes: 20 },
  { label: '30 minutos', minutes: 30 },
  { label: '45 minutos', minutes: 45 },
  { label: '1 hora (60 min)', minutes: 60 },
  { label: '1 hora e 30 min', minutes: 90 },
  { label: '2 horas (120 min)', minutes: 120 },
  { label: '3 horas', minutes: 180 },
  { label: '4 horas', minutes: 240 },
  { label: '6 horas', minutes: 360 },
  { label: '12 horas', minutes: 720 },
  { label: '24 horas', minutes: 1440 },
];

type ExamDifficulty = 'Fácil' | 'Médio' | 'Difícil';

function BrainSparkIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9.5 4.5a3 3 0 0 0-3 3v.5a2.5 2.5 0 0 0-2 2.5 2.5 2.5 0 0 0 1 2 2.5 2.5 0 0 0 .5 4 3 3 0 0 0 3 2.5h.5V4.5Z" />
      <path d="M14.5 4.5a3 3 0 0 1 3 3v.5a2.5 2.5 0 0 1 2 2.5 2.5 2.5 0 0 1-1 2 2.5 2.5 0 0 1-.5 4 3 3 0 0 1-3 2.5H14V4.5Z" />
      <path d="M9.5 9.5h-2M9.5 13.5H8M14.5 10.5h2" />
      <path d="M19 2l.7 1.8L21.5 4.5l-1.8.7L19 7l-.7-1.8-1.8-.7 1.8-.7L19 2z" fill="currentColor" stroke="none" />
    </svg>
  );
}

function generateExamQuestionsWithAI(params: {
  subjectName: string;
  keywords: string;
  difficulty: ExamDifficulty;
  count: number;
}): Question[] {
  const { subjectName, keywords, difficulty, count } = params;
  const parsedTopics = keywords
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);
  const isScience =
    subjectName.toLowerCase().includes('ciênc') || subjectName.toLowerCase().includes('cienc');
  const topics =
    parsedTopics.length > 0
      ? parsedTopics
      : isScience
        ? ['Células e Organelas', 'Cadeias Alimentares', 'Reações Químicas']
        : ['Equação de 1º Grau', 'Frações', 'Regra de Três'];

  const safeCount = Math.min(20, Math.max(1, count));
  const pointsPerQ = Number((10 / safeCount).toFixed(2));
  const formats: QuestionType[] = ['multiple_choice', 'true_false', 'pad', 'essay'];

  return Array.from({ length: safeCount }).map((_, idx) => {
    const topic = topics[idx % topics.length];
    const fmt = formats[idx % formats.length];
    const id = `ai-exam-q-${Date.now()}-${idx}`;

    if (fmt === 'multiple_choice') {
      return {
        id,
        type: 'multiple_choice',
        text: isScience
          ? `[${topic} • ${difficulty}] Sobre os conceitos fundamentais de ${topic}, assinale a alternativa correta:`
          : `[${topic} • ${difficulty}] Aplicando os princípios de ${topic}, qual é o resultado correto para a expressão proposta (${idx + 1})?`,
        options: isScience
          ? ['Estrutura e função celular preservada', 'Processo exclusivo de seres inorgânicos', 'Ausência de metabolismo energético', 'Nenhuma das anteriores']
          : [`${(idx + 2) * 3}`, `${(idx + 2) * 2}`, `${idx + 5}`, `${(idx + 1) * 4}`],
        correctAnswer: [
          isScience ? 'Estrutura e função celular preservada' : `${(idx + 2) * 3}`,
        ],
        points: pointsPerQ,
      };
    }

    if (fmt === 'true_false') {
      return {
        id,
        type: 'true_false',
        text: isScience
          ? `[${topic} • ${difficulty}] Os mecanismos estudados em ${topic} influenciam diretamente o equilíbrio do sistema analisado.`
          : `[${topic} • ${difficulty}] Em problemas envolvendo ${topic}, manter a equivalência entre os termos preserva o resultado final.`,
        correctAnswer: 'true',
        points: pointsPerQ,
      };
    }

    if (fmt === 'pad') {
      return {
        id,
        type: 'pad',
        text: isScience
          ? `[${topic} • Paint/PAD • ${difficulty}] Desenhe na lousa digital um diagrama explicando ${topic}.`
          : `[${topic} • Paint/PAD • ${difficulty}] Desenvolva passo a passo na lousa de cálculo uma resolução completa envolvendo ${topic}.`,
        points: pointsPerQ,
      };
    }

    return {
      id,
      type: 'essay',
      text: `[${topic} • ${difficulty}] Explique com suas palavras o raciocínio utilizado para resolver questões de ${topic}.`,
      points: pointsPerQ,
    };
  });
}

export default function ExamCreator({
  currentUser,
  subjects,
  onBack,
  onNavigate,
  onReload,
  onCreatedExam,
  isDarkMode,
}: ExamCreatorProps) {
  const [step, setStep] = useState<'info' | 'questions'>('info');

  // Etapa 1: Configurações Gerais
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [weight, setWeight] = useState('2.0');
  const [durationMinutes, setDurationMinutes] = useState<number>(60);
  const [allowConsultation, setAllowConsultation] = useState<boolean>(false);
  const [instructions, setInstructions] = useState('');
  const [imageUrl, setImageUrl] = useState(PRESET_IMAGES[0].url);
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [showCustomUrl, setShowCustomUrl] = useState(false);

  // Etapa 2: Lista de Questões + Gerador IA
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [aiKeywords, setAiKeywords] = useState('');
  const [aiDifficulty, setAiDifficulty] = useState<ExamDifficulty>('Médio');
  const [aiCount, setAiCount] = useState<number>(5);

  const [isLoading, setIsLoading] = useState(false);
  const [errorPopup, setErrorPopup] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const coverFileInputRef = useRef<HTMLInputElement | null>(null);
  const questionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const totalPoints = questions.reduce((acc, q) => acc + (Number(q.points) || 0), 0);
  const selectedSubject = subjects.find((s) => s.id === subjectId);

  const durationLabel =
    DURATION_OPTIONS.find((d) => d.minutes === durationMinutes)?.label ||
    (durationMinutes >= 60
      ? `${Math.floor(durationMinutes / 60)}h ${durationMinutes % 60 > 0 ? `${durationMinutes % 60}min` : ''}`
      : `${durationMinutes} minutos`);

  const scrollToQuestionId = (qId: string) => {
    setTimeout(() => {
      const el = questionRefs.current[qId];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  };

  const handleImportCoverImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomImageUrl(reader.result);
        setShowCustomUrl(true);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleProceedToQuestions = () => {
    const missing: string[] = [];
    if (!title.trim()) missing.push('Título da Prova');
    if (!subjectId) missing.push('Disciplina Alvo');
    if (!weight.trim() || isNaN(Number(weight.replace(',', '.')))) missing.push('Peso na Nota válido');
    if (durationMinutes < 10 || durationMinutes > 1440) missing.push('Tempo para Fechar (10 min a 24h)');

    if (missing.length > 0) {
      setErrorPopup(`Faltam informações obrigatórias para avançar:\n• ${missing.join('\n• ')}`);
      return;
    }

    setStep('questions');
  };

  // ==========================================
  // LÓGICA DE QUESTÕES
  // ==========================================
  const addQuestion = (type: QuestionType) => {
    const newId = `q-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const newQuestion: Question = {
      id: newId,
      type,
      text: '',
      points: 2.5,
      options: type === 'multiple_choice' ? ['Opção 1', 'Opção 2', 'Opção 3', 'Opção 4'] : undefined,
      correctAnswer:
        type === 'multiple_choice'
          ? ['Opção 1']
          : type === 'true_false'
            ? 'true'
            : undefined,
    };
    setQuestions((prev) => [...prev, newQuestion]);
    scrollToQuestionId(newId);
  };

  const handleConfirmGenerateAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGeneratingAI) return;
    if (!aiKeywords.trim()) {
      setErrorPopup('Informe os assuntos (palavras-chave) separados por vírgula para gerar a prova com IA.');
      return;
    }

    const keywordsList = aiKeywords
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const subjName = selectedSubject?.name || 'Matemática';
    const targetCount = Math.min(Math.max(aiCount, 1), 15);
    const defaultPts = Number((10 / targetCount).toFixed(2));

    setIsGeneratingAI(true);
    let generated: Question[] = [];

    try {
      const { data } = await generateQuestionsWithAI({
        kind: 'exam',
        subjectName: subjName,
        targetName: selectedSubject?.name || 'Turma',
        topics: keywordsList,
        difficulty: aiDifficulty,
        count: targetCount,
        includePad: true,
      });

      if (data?.questions && data.questions.length > 0) {
        generated = data.questions.map((q, idx) => {
          const id = `ai-exam-q-${Date.now()}-${idx}`;
          if (q.type === 'true_false') {
            const rawCorrect = Array.isArray(q.correctAnswer)
              ? q.correctAnswer[0]
              : q.correctAnswer;
            return {
              id,
              type: 'true_false',
              text: q.text,
              correctAnswer: rawCorrect === 'false' ? 'false' : 'true',
              points: defaultPts,
            };
          }
          if (q.type === 'multiple_choice') {
            const opts =
              Array.isArray(q.options) && q.options.length >= 2
                ? q.options
                : ['Alternativa A', 'Alternativa B', 'Alternativa C', 'Alternativa D'];
            const corr =
              Array.isArray(q.correctAnswer) && q.correctAnswer.length > 0
                ? [q.correctAnswer[0]]
                : [opts[0]];
            return {
              id,
              type: 'multiple_choice',
              text: q.text,
              options: opts,
              correctAnswer: corr,
              points: defaultPts,
            };
          }
          return {
            id,
            type: q.type === 'pad' ? 'pad' : 'essay',
            text: q.text,
            points: defaultPts,
          };
        });
      }
    } catch {
      // fallback abaixo
    } finally {
      setIsGeneratingAI(false);
    }

    if (generated.length === 0) {
      generated = generateExamQuestionsWithAI({
        subjectName: subjName,
        keywords: aiKeywords,
        difficulty: aiDifficulty,
        count: aiCount,
      });
    }

    setQuestions(generated);
    setIsAiModalOpen(false);
    if (generated.length > 0) {
      scrollToQuestionId(generated[0].id);
    }
  };

  const updateQuestion = (id: string, updates: Partial<Question>) => {
    setQuestions((prev) => prev.map((q) => (q.id === id ? { ...q, ...updates } : q)));
  };

  const removeQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const updateOption = (qId: string, optIndex: number, newValue: string) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== qId || !q.options) return q;
        const newOptions = [...q.options];
        const oldVal = newOptions[optIndex];
        newOptions[optIndex] = newValue;

        let newCorrectAnswer = q.correctAnswer;
        if (Array.isArray(q.correctAnswer)) {
          if (q.correctAnswer.includes(oldVal)) {
            newCorrectAnswer = q.correctAnswer.map((ans: string) => (ans === oldVal ? newValue : ans));
          }
        } else if (q.correctAnswer === oldVal) {
          newCorrectAnswer = newValue;
        }

        return { ...q, options: newOptions, correctAnswer: newCorrectAnswer };
      }),
    );
  };

  const addOption = (qId: string) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== qId || !q.options) return q;
        return { ...q, options: [...q.options, `Opção ${q.options.length + 1}`] };
      }),
    );
  };

  const removeOption = (qId: string, optIndex: number) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== qId || !q.options) return q;
        return { ...q, options: q.options.filter((_, idx) => idx !== optIndex) };
      }),
    );
  };

  // ==========================================
  // PUBLICAR PROVA
  // ==========================================
  const handleSave = async () => {
    if (!title.trim() || !subjectId) {
      setErrorPopup('Preencha o Título e a Disciplina da Prova antes de publicar.');
      return;
    }
    if (questions.length === 0) {
      setErrorPopup('Adicione ou gere pelo menos uma questão para publicar a prova.');
      return;
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.text.trim()) {
        setErrorPopup(`A Questão ${i + 1} está sem enunciado. Preencha o texto da questão.`);
        scrollToQuestionId(q.id);
        return;
      }
      if (q.type === 'multiple_choice' && (!q.options || q.options.length < 2)) {
        setErrorPopup(`A Questão ${i + 1} precisa de pelo menos 2 alternativas.`);
        scrollToQuestionId(q.id);
        return;
      }
      if (
        (q.type === 'multiple_choice' || q.type === 'true_false') &&
        (!q.correctAnswer || (Array.isArray(q.correctAnswer) && q.correctAnswer.length === 0))
      ) {
        setErrorPopup(`Defina o gabarito da Questão ${i + 1} antes de publicar.`);
        scrollToQuestionId(q.id);
        return;
      }
    }

    setIsLoading(true);
    const now = new Date();
    const startIso = now.toISOString();
    const deadlineIso = new Date(now.getTime() + durationMinutes * 60 * 1000).toISOString();
    const finalImage = customImageUrl.trim() || imageUrl;

    if (currentUser.institutionId) {
      const result = await adminService.createExam({
        subjectId,
        teacherId: currentUser.id,
        title: title.trim(),
        instructions: instructions.trim() || undefined,
        duration: durationMinutes,
        questionsCount: questions.length,
        weight: weight.replace(',', '.'),
        image: finalImage,
        questions,
        startDate: startIso,
        deadlineDate: deadlineIso,
        status: 'published',
      });

      setIsLoading(false);

      if (result.error) {
        setErrorPopup(result.error);
        return;
      }
      if (onReload) onReload(subjectId);
    } else {
      setIsLoading(false);
    }

    const newExam: Exam = {
      id: `exam-${Date.now()}`,
      title: title.trim(),
      subject: selectedSubject?.name || 'Disciplina',
      subjectId,
      teacherId: currentUser.id,
      instructions: instructions.trim() || undefined,
      duration: String(durationMinutes),
      questionsCount: questions.length,
      startDate: startIso,
      deadlineDate: deadlineIso,
      weight: weight.replace(',', '.') || '1.0',
      image: finalImage,
      questions,
      status: 'Disponível',
      allowConsultation,
    };

    onCreatedExam?.(newExam);
    setSuccessMsg('Prova publicada com sucesso!');
    setTimeout(() => {
      onNavigate('activities');
    }, 800);
  };

  const inputCls = isDarkMode
    ? 'h-10 bg-black/40 border border-white/10 text-white placeholder:text-zinc-500 rounded-xl px-3.5 text-sm font-medium focus:outline-none focus:border-orange-500/60'
    : 'h-10 bg-slate-50 border border-zinc-200 text-zinc-900 placeholder:text-zinc-400 rounded-xl px-3.5 text-sm font-medium focus:outline-none focus:border-orange-500/60';

  const labelCls = 'block text-xs font-extrabold text-[var(--text-muted)] mb-1.5';

  return (
    <div className="flex-1 flex flex-col min-h-[calc(100vh-5rem)] bg-[var(--bg-body)] text-[var(--text-main)] pb-12">
      {/* TOP BAR COM BARRA DE PROGRESSO MAIOR E DESTACADA */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 px-5 py-4 border rounded-2xl mb-5 ${isDarkMode ? 'glass border-white/10' : 'bg-white border-zinc-200 shadow-sm'
          }`}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (step === 'questions') setStep('info');
              else onBack();
            }}
            className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${isDarkMode
              ? 'bg-white/5 border-white/10 hover:bg-white/10 text-white'
              : 'bg-slate-50 border-zinc-200 hover:bg-zinc-100 text-zinc-800'
              }`}
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-lg sm:text-xl font-black font-display leading-tight">
              Criar Nova Prova
            </h1>
            <p className="text-xs font-semibold text-[var(--text-muted)]">
              {step === 'info'
                ? 'Etapa 1 de 2 — Informações gerais e configurações'
                : `Etapa 2 de 2 — Montagem das questões (${questions.length} item(ns) • ${totalPoints.toFixed(1)} pts)`}
            </p>
          </div>
        </div>

        {/* Barra de Progresso Maior + Botão Superior em Destaque */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-sm sm:text-base font-extrabold">
            <button
              type="button"
              onClick={() => setStep('info')}
              className={`px-3.5 py-1.5 rounded-xl cursor-pointer transition-all ${step === 'info'
                ? 'bg-orange-500 text-white shadow-md'
                : 'bg-emerald-500/15 text-emerald-500'
                }`}
            >
              1. Informações
            </button>
            <span className="text-[var(--text-muted)] text-lg font-black">→</span>
            <button
              type="button"
              onClick={handleProceedToQuestions}
              className={`px-3.5 py-1.5 rounded-xl cursor-pointer transition-all ${step === 'questions'
                ? 'bg-orange-500 text-white shadow-md'
                : isDarkMode
                  ? 'bg-white/10 text-zinc-300'
                  : 'bg-zinc-100 text-zinc-700'
                }`}
            >
              2. Questões
            </button>
          </div>

          {step === 'info' ? (
            <button
              type="button"
              onClick={handleProceedToQuestions}
              className="h-10 px-5 rounded-xl sidebar-grad text-white text-sm font-extrabold flex items-center gap-2 shadow-lg cursor-pointer"
            >
              Avançar para Questões
              <ArrowRight size={16} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSave}
              disabled={isLoading}
              className="h-10 px-5 rounded-xl sidebar-grad text-white text-sm font-extrabold flex items-center gap-2 shadow-lg disabled:opacity-50 cursor-pointer"
            >
              <Save size={16} />
              {isLoading ? 'Publicando...' : 'Publicar Prova'}
            </button>
          )}
        </div>
      </div>

      {successMsg && (
        <div className="mb-4 px-4 py-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 text-sm font-bold flex items-center gap-2">
          <CheckCircle2 size={18} />
          {successMsg}
        </div>
      )}

      {/* ========================================== */}
      {/* ETAPA 1: INFORMAÇÕES DA PROVA */}
      {/* ========================================== */}
      {step === 'info' && (
        <div
          className={`border rounded-3xl p-5 sm:p-6 space-y-5 ${isDarkMode ? 'glass border-white/10' : 'bg-white border-zinc-200 shadow-sm'
            }`}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Título da Prova *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Prova 18 do 11 — Equações"
                className={`w-full ${inputCls}`}
              />
            </div>

            <div>
              <label className={labelCls}>Disciplina Alvo *</label>
              <div className="relative">
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className={`w-full appearance-none pr-9 cursor-pointer ${inputCls}`}
                >
                  <option value="">Selecione uma disciplina...</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
                <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Tempo para Fechar a Prova *</label>
              <div className="relative">
                <Clock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-orange-500 pointer-events-none" />
                <select
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className={`w-full appearance-none pl-9 pr-9 cursor-pointer ${inputCls}`}
                >
                  {DURATION_OPTIONS.map((opt) => (
                    <option key={opt.minutes} value={opt.minutes}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
              </div>
            </div>

            <div>
              <label className={labelCls}>Peso na Nota *</label>
              <input
                type="text"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="Ex.: 2.0"
                className={`w-full ${inputCls}`}
              />
            </div>

            <div>
              <label className={labelCls}>Permitir Consulta?</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAllowConsultation(false)}
                  className={`h-10 px-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${!allowConsultation
                    ? 'bg-red-500/15 border-red-500 text-red-500'
                    : isDarkMode
                      ? 'bg-black/30 border-white/10 text-zinc-400'
                      : 'bg-slate-50 border-zinc-200 text-zinc-600'
                    }`}
                >
                  <ShieldAlert size={14} />
                  Não Permitir
                </button>
                <button
                  type="button"
                  onClick={() => setAllowConsultation(true)}
                  className={`h-10 px-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${allowConsultation
                    ? 'bg-emerald-500/15 border-emerald-500 text-emerald-500'
                    : isDarkMode
                      ? 'bg-black/30 border-white/10 text-zinc-400'
                      : 'bg-slate-50 border-zinc-200 text-zinc-600'
                    }`}
                >
                  <ShieldCheck size={14} />
                  Permitir
                </button>
              </div>
            </div>
          </div>

          {!allowConsultation && (
            <div className="px-4 py-2.5 rounded-xl border border-red-500/25 bg-red-500/10 text-red-400 text-xs font-bold flex items-center gap-2">
              <ShieldAlert size={15} className="shrink-0" />
              Modo sem consulta ativo: se o aluno trocar de aba, sair da janela ou fechar a aba, a prova será encerrada e entregue automaticamente.
            </div>
          )}

          {/* Imagem de Capa da Prova (MANTIDA EXATAMENTE COM AS IMAGENS + Importar Imagem Destacada) */}
          <div className="space-y-3 pt-2 border-t border-[var(--border)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-sm font-extrabold text-[var(--text-main)]">
                Imagem de Capa da Prova
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={coverFileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImportCoverImage}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => coverFileInputRef.current?.click()}
                  className="h-9 px-3.5 rounded-xl bg-orange-500/15 border border-orange-500/35 text-orange-500 text-sm font-extrabold flex items-center gap-1.5 hover:bg-orange-500/25 cursor-pointer"
                >
                  <Upload size={15} />
                  Importar Imagem (.png, .jpg, .webp)
                </button>
                <button
                  type="button"
                  onClick={() => setShowCustomUrl((prev) => !prev)}
                  className="h-9 px-3.5 rounded-xl border border-[var(--border)] text-sm font-extrabold text-[var(--text-main)] hover:text-orange-500 flex items-center gap-1.5 cursor-pointer"
                >
                  <ImageIcon size={15} />
                  {showCustomUrl ? 'Ocultar URL customizada' : 'Inserir URL customizada'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {PRESET_IMAGES.map((img) => {
                const isSelected = imageUrl === img.url && !customImageUrl;
                return (
                  <div
                    key={img.name}
                    onClick={() => {
                      setImageUrl(img.url);
                      setCustomImageUrl('');
                    }}
                    className={`h-24 rounded-2xl overflow-hidden relative cursor-pointer border-2 transition-all ${isSelected
                      ? 'border-orange-500 scale-[1.02] shadow-lg'
                      : isDarkMode
                        ? 'border-white/10 opacity-75 hover:opacity-100'
                        : 'border-zinc-200 opacity-80 hover:opacity-100'
                      }`}
                  >
                    <img src={img.url} alt={img.name} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                      <span className="text-xs font-extrabold text-white text-center px-2">
                        {img.name}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {showCustomUrl && (
              <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
                <input
                  type="url"
                  value={customImageUrl}
                  onChange={(e) => setCustomImageUrl(e.target.value)}
                  placeholder="https://exemplo.com/imagem.png (ou importe do seu dispositivo acima)"
                  className={`flex-1 w-full ${inputCls}`}
                />
                {customImageUrl && (
                  <img
                    src={customImageUrl}
                    alt="Prévia da capa importada"
                    className="h-10 w-16 rounded-lg object-cover border border-orange-500/40 shrink-0"
                  />
                )}
              </div>
            )}
          </div>

          <div>
            <label className={labelCls}>Instruções aos Alunos (Opcional)</label>
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Regras rápidas da prova (será aberta em janela externa dedicada ao aluno)..."
              className={`w-full rounded-xl border p-3 text-sm resize-none focus:outline-none focus:border-orange-500/60 ${isDarkMode
                ? 'bg-black/40 border-white/10 text-white placeholder:text-zinc-500'
                : 'bg-slate-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400'
                }`}
            />
          </div>

          {/* Botão Centralizado com Letra Maior para não sobrepor o botão de tema */}
          <div className="flex justify-center pt-3 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={handleProceedToQuestions}
              className="h-12 px-8 rounded-2xl sidebar-grad text-white text-base font-extrabold flex items-center gap-2.5 shadow-xl transition-all cursor-pointer"
            >
              Continuar para Criar Questões
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* ETAPA 2: CRIAÇÃO DAS QUESTÕES + GERADOR POR IA */}
      {/* ========================================== */}
      {step === 'questions' && (
        <div className="space-y-5">
          {/* Cabeçalho Destacado da Prova + Botão Gerar Prova com IA + Barra de Formatos embaixo do título */}
          <div
            className={`border rounded-3xl p-5 sm:p-6 space-y-5 ${isDarkMode ? 'glass border-white/10' : 'bg-white border-zinc-200 shadow-sm'
              }`}
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-2">
                <h2 className="text-2xl sm:text-3xl font-black font-display text-[var(--text-main)] leading-tight">
                  {title}
                </h2>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-3 py-1 rounded-xl bg-orange-500/15 border border-orange-500/30 text-orange-500 text-sm font-extrabold">
                    {selectedSubject?.name}
                  </span>
                  <span className="px-3 py-1 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-400 text-sm font-extrabold">
                    Fecha em {durationLabel}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-xl border text-sm font-extrabold ${allowConsultation
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-500'
                      : 'bg-red-500/15 border-red-500/30 text-red-500'
                      }`}
                  >
                    {allowConsultation ? 'Com consulta' : 'Sem consulta'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsAiModalOpen(true)}
                className="h-11 px-5 rounded-2xl bg-orange-500 text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer shrink-0"
              >
                <BrainSparkIcon className="w-5 h-5" />
                Gerar Prova com IA
              </button>
            </div>

            {/* Seletores de Tipo de Questão logo abaixo do título em destaque */}
            <div className="pt-4 border-t border-[var(--border)]">
              <p className="text-xs font-extrabold text-[var(--text-muted)] mb-2.5">
                Adicionar Questão Rápida
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() => addQuestion('multiple_choice')}
                  className="h-11 px-3.5 rounded-xl bg-orange-500/10 border border-orange-500/30 text-orange-500 text-sm font-extrabold flex items-center justify-center gap-2 hover:bg-orange-500/20 cursor-pointer"
                >
                  <Circle size={15} />
                  Múltipla Escolha
                </button>
                <button
                  type="button"
                  onClick={() => addQuestion('true_false')}
                  className="h-11 px-3.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-500 text-sm font-extrabold flex items-center justify-center gap-2 hover:bg-blue-500/20 cursor-pointer"
                >
                  <CheckCircle2 size={15} />
                  V ou F
                </button>
                <button
                  type="button"
                  onClick={() => addQuestion('essay')}
                  className="h-11 px-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-sm font-extrabold flex items-center justify-center gap-2 hover:bg-emerald-500/20 cursor-pointer"
                >
                  <AlignLeft size={15} />
                  Dissertativa
                </button>
                <button
                  type="button"
                  onClick={() => addQuestion('pad')}
                  className="h-11 px-3.5 rounded-xl bg-purple-500/15 border border-purple-500/35 text-purple-400 text-sm font-extrabold flex items-center justify-center gap-2 hover:bg-purple-500/25 cursor-pointer"
                >
                  <PenTool size={15} />
                  Paint / PAD (Lousa)
                </button>
              </div>
            </div>
          </div>

          {questions.length === 0 ? (
            <div
              className={`border border-dashed rounded-3xl py-12 text-center space-y-2 ${isDarkMode ? 'border-white/15 bg-white/[0.02]' : 'border-zinc-300 bg-white'
                }`}
            >
              <p className="text-base font-bold text-[var(--text-main)]">
                Nenhuma questão adicionada ainda
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Use os botões acima ou clique em &ldquo;Gerar Prova com IA&rdquo; para criar questões automaticamente.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              <AnimatePresence>
                {questions.map((q, index) => (
                  <motion.div
                    key={q.id}
                    ref={(el) => {
                      questionRefs.current[q.id] = el;
                    }}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className={`border rounded-2xl p-5 space-y-3 ${isDarkMode ? 'glass border-white/10' : 'bg-white border-zinc-200 shadow-sm'
                      }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-full sidebar-grad text-white text-xs font-black flex items-center justify-center">
                          {index + 1}
                        </span>
                        <span className="text-xs font-extrabold px-3 py-1 rounded-lg bg-orange-500/10 text-orange-500">
                          {q.type === 'multiple_choice'
                            ? 'Múltipla Escolha'
                            : q.type === 'true_false'
                              ? 'Verdadeiro ou Falso'
                              : q.type === 'pad'
                                ? 'Paint / PAD — Lousa de Cálculo'
                                : 'Dissertativa'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <label className="text-xs font-bold text-[var(--text-muted)]">Pontos:</label>
                        <input
                          type="number"
                          step="0.25"
                          value={q.points}
                          onChange={(e) => updateQuestion(q.id, { points: Number(e.target.value) })}
                          className={`w-18 h-9 rounded-lg border px-2 text-center text-sm font-bold ${isDarkMode ? 'bg-black/40 border-white/10 text-white' : 'bg-slate-50 border-zinc-200 text-zinc-900'
                            }`}
                        />
                        <button
                          type="button"
                          onClick={() => removeQuestion(q.id)}
                          className="p-2 text-zinc-400 hover:text-red-500 rounded-lg hover:bg-red-500/10 cursor-pointer"
                          title="Remover Questão"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={q.text}
                      onChange={(e) => updateQuestion(q.id, { text: e.target.value })}
                      placeholder="Digite o enunciado da questão..."
                      className={`w-full ${inputCls}`}
                    />

                    {q.type === 'multiple_choice' && q.options && (
                      <div className="space-y-2">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt, optIdx) => {
                            const isSelected = Array.isArray(q.correctAnswer)
                              ? q.correctAnswer.includes(opt)
                              : q.correctAnswer === opt;
                            return (
                              <div key={optIdx} className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => updateQuestion(q.id, { correctAnswer: [opt] })}
                                  className={`w-7 h-7 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${isSelected
                                    ? 'bg-emerald-500 border-emerald-500 text-white'
                                    : 'border-[var(--border)] text-transparent'
                                    }`}
                                  title="Marcar alternativa correta"
                                >
                                  <CheckCircle2 size={14} />
                                </button>
                                <input
                                  type="text"
                                  value={opt}
                                  onChange={(e) => updateOption(q.id, optIdx, e.target.value)}
                                  className={`flex-1 h-9 rounded-lg border px-3 text-sm ${isDarkMode
                                    ? 'bg-black/30 border-white/10 text-zinc-200'
                                    : 'bg-slate-50 border-zinc-200 text-zinc-800'
                                    }`}
                                />
                                {q.options!.length > 2 && (
                                  <button
                                    type="button"
                                    onClick={() => removeOption(q.id, optIdx)}
                                    className="p-1.5 text-zinc-400 hover:text-red-500 cursor-pointer"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                        <button
                          type="button"
                          onClick={() => addOption(q.id)}
                          className="text-xs font-bold text-orange-500 hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Plus size={13} /> Adicionar alternativa
                        </button>
                      </div>
                    )}

                    {q.type === 'true_false' && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[var(--text-muted)]">Gabarito:</span>
                        {(['true', 'false'] as const).map((val) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => updateQuestion(q.id, { correctAnswer: val })}
                            className={`h-9 px-4 rounded-lg border text-xs font-bold cursor-pointer ${q.correctAnswer === val
                              ? 'bg-emerald-500/20 border-emerald-500 text-emerald-500'
                              : 'border-[var(--border)] text-[var(--text-muted)]'
                              }`}
                          >
                            {val === 'true' ? 'Verdadeiro' : 'Falso'}
                          </button>
                        ))}
                      </div>
                    )}

                    {q.type === 'pad' && (
                      <div className="px-3.5 py-2.5 rounded-xl border border-purple-500/25 bg-purple-500/10 text-purple-400 text-xs font-medium flex items-center gap-2">
                        <PenTool size={14} />
                        Lousa estilo Paint integrada: na janela externa da prova, o aluno desenha os cálculos à mão livre.
                      </div>
                    )}

                    {q.type === 'essay' && (
                      <div className="px-3.5 py-2.5 rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-500 text-xs font-medium flex items-center gap-2">
                        <HelpCircle size={14} />
                        Questão dissertativa para correção manual pelo professor.
                      </div>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      )}

      {/* MODAL GERAR PROVA COM IA */}
      <AnimatePresence>
        {isAiModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAiModalOpen(false)}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-[var(--bg-card)] border border-[var(--border)] w-full max-w-md rounded-3xl p-6 relative z-10 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-orange-500/15 text-orange-500 flex items-center justify-center">
                    <BrainSparkIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-extrabold font-display">Gerar Prova com IA</h3>
                    <p className="text-xs text-[var(--text-muted)]">{selectedSubject?.name}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAiModalOpen(false)}
                  className="p-2 text-[var(--text-muted)] rounded-lg cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleConfirmGenerateAI} className="space-y-4">
                <div>
                  <label className={labelCls}>Assuntos (Palavras-chave) *</label>
                  <input
                    type="text"
                    value={aiKeywords}
                    onChange={(e) => setAiKeywords(e.target.value)}
                    placeholder="Ex.: Frações, Equação de 1º Grau, Regra de Três"
                    className={`w-full ${inputCls}`}
                  />
                </div>

                <div>
                  <label className={labelCls}>Dificuldade</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Fácil', 'Médio', 'Difícil'] as ExamDifficulty[]).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setAiDifficulty(lvl)}
                        className={`h-10 rounded-xl border text-xs font-extrabold cursor-pointer transition-all ${aiDifficulty === lvl
                          ? 'bg-orange-500 text-white border-orange-500'
                          : isDarkMode
                            ? 'bg-black/30 border-white/10 text-zinc-300'
                            : 'bg-slate-50 border-zinc-200 text-zinc-700'
                          }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className={labelCls}>Quantidade de Questões</label>
                  <div className="flex items-center gap-2">
                    {[3, 5, 10].map((qty) => (
                      <button
                        key={qty}
                        type="button"
                        onClick={() => setAiCount(qty)}
                        className={`h-10 px-4 rounded-xl border text-xs font-extrabold cursor-pointer ${aiCount === qty
                          ? 'bg-orange-500/15 border-orange-500 text-orange-500'
                          : 'border-[var(--border)] text-[var(--text-muted)]'
                          }`}
                      >
                        {qty} questões
                      </button>
                    ))}
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={aiCount}
                      onChange={(e) => setAiCount(Number(e.target.value) || 3)}
                      className={`w-20 text-center ${inputCls}`}
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsAiModalOpen(false)}
                    className="flex-1 h-10 rounded-xl border border-[var(--border)] text-xs font-bold text-[var(--text-muted)] cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isGeneratingAI}
                    className="flex-1 h-10 rounded-xl sidebar-grad text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-lg cursor-pointer disabled:opacity-60"
                  >
                    {isGeneratingAI ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                    {isGeneratingAI ? 'Gerando com Gemini...' : 'Gerar Questões'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* POPUP DE ERRO DE VALIDAÇÃO */}
      <AnimatePresence>
        {errorPopup && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setErrorPopup(null)}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              className="bg-[var(--bg-card)] border border-red-500/40 w-full max-w-md rounded-3xl p-6 relative z-10 shadow-2xl space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-red-500/15 text-red-500 flex items-center justify-center shrink-0">
                  <AlertTriangle size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold font-display text-[var(--text-main)]">
                    Atenção — Campo Obrigatório
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">Verifique as informações antes de continuar</p>
                </div>
              </div>
              <p className="text-sm font-medium text-[var(--text-main)] whitespace-pre-line leading-relaxed">
                {errorPopup}
              </p>
              <button
                type="button"
                onClick={() => setErrorPopup(null)}
                className="w-full h-10 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-extrabold cursor-pointer"
              >
                Entendi, vou corrigir
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
