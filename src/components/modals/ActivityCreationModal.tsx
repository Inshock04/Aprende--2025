import { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Trash2,
  CheckCircle2,
  ChevronDown,
  Circle,
  AlignLeft,
  PenTool,
  Send,
  Sparkles,
  Image as ImageIcon,
  Users,
  User,
  Filter,
  School,
  Tag,
  ArrowLeft,
  ArrowRight,
  AlertTriangle,
  Upload,
  Loader2,
  Clock,
  ShieldAlert,
  ShieldCheck,
  Plus,
  GraduationCap,
  Save,
} from 'lucide-react';
import {
  Activity,
  AuthUser,
  Exam,
  PendingActivityCreation,
  Question,
  QuestionType,
  RoomTeam,
  SchoolMember,
  Subject,
} from '../../types';
import { getRoomTeams } from '../../lib/academicDataStore';
import { adminService } from '../../lib/adminService';
import { generateQuestionsWithAI } from '../../lib/insightsApi';

interface ActivityCreationModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: AuthUser;
  subjects: Subject[];
  schoolMembers: SchoolMember[];
  initialCreation?: PendingActivityCreation | null;
  mode?: 'activity' | 'exam';
  onCreated: (activity: Activity) => void;
  onCreatedExam?: (exam: Exam) => void;
  isDarkMode: boolean;
}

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

type DifficultyLevel = 'Fácil' | 'Médio' | 'Difícil' | 'Misto';

const PRESET_COVERS = [
  {
    id: 'orange',
    name: 'Laranja Tech',
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=60',
  },
  {
    id: 'blue',
    name: 'Azul Abstrato',
    url: 'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?w=800&auto=format&fit=crop&q=60',
  },
  {
    id: 'green',
    name: 'Matemática Verde',
    url: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=800&auto=format&fit=crop&q=60',
  },
  {
    id: 'purple',
    name: 'Roxo Código',
    url: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=60',
  },
];

const SUBJECT_SUGGESTED_TOPICS = {
  math: [
    'Equações do 1º Grau',
    'Frações e Proporções',
    'Expressões Algébricas',
    'Leitura de Gráficos',
    'Porcentagem',
    'Geometria Plana',
  ],
  science: [
    'Células e Organelas',
    'Cadeias Alimentares',
    'Ciclo da Água',
    'Reações Químicas',
    'Sistema Solar',
    'Fotossíntese',
  ],
};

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

function formatDateTimeInputMask(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.length > 12) digits = digits.substring(0, 12);
  let out = digits;
  if (digits.length > 2) out = digits.substring(0, 2) + '/' + digits.substring(2);
  if (digits.length > 4) out = out.substring(0, 5) + '/' + out.substring(5);
  if (digits.length > 8) out = out.substring(0, 10) + ' ' + out.substring(10);
  if (digits.length > 10) out = out.substring(0, 13) + ':' + out.substring(13);
  return out;
}

function parseBrDateTimeToIso(brStr: string): string | null {
  const digits = brStr.replace(/\D/g, '');
  if (digits.length !== 12) return null;
  const dd = Number(digits.substring(0, 2));
  const mm = Number(digits.substring(2, 4)) - 1;
  const yyyy = Number(digits.substring(4, 8));
  const hh = Number(digits.substring(8, 10));
  const min = Number(digits.substring(10, 12));
  const d = new Date(yyyy, mm, dd, hh, min, 0);
  if (isNaN(d.getTime())) return null;
  return d.toISOString();
}

function formatIsoToBr(date: Date): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

function distributePointsEvenly(list: Question[], totalActivityPoints: number): Question[] {
  if (list.length === 0) return list;
  const safeTotal = Math.max(0.5, Number(totalActivityPoints) || 1);
  const perQuestion = Math.floor((safeTotal / list.length) * 100) / 100;
  let accumulated = 0;

  return list.map((q, idx) => {
    if (idx === list.length - 1) {
      const last = Math.max(0.1, Number((safeTotal - accumulated).toFixed(2)));
      return { ...q, points: last };
    }
    accumulated += perQuestion;
    return { ...q, points: perQuestion };
  });
}

function generateQuestionsByAI(params: {
  subjectName: string;
  targetName: string;
  topics: string[];
  difficulty: DifficultyLevel;
  totalPoints: number;
  count?: number;
}): Question[] {
  const { subjectName, targetName, topics, difficulty, totalPoints, count = 4 } = params;
  const isScience =
    subjectName.toLowerCase().includes('ciênc') || subjectName.toLowerCase().includes('cienc');
  const focusTopics =
    topics.length > 0
      ? topics
      : isScience
        ? ['Células e Organelas', 'Cadeias Alimentares', 'Ciclo da Água']
        : ['Equações do 1º Grau', 'Frações e Proporções', 'Leitura de Gráficos'];

  const diffTag = difficulty === 'Misto' ? 'Progressivo' : difficulty;

  const baseTemplates: Question[] = isScience
    ? [
      {
        id: `ai-q1-${Date.now()}`,
        type: 'multiple_choice',
        text: `[${focusTopics[0]} • Nível ${diffTag}] Sobre os processos estudados em ${focusTopics[0]}, qual alternativa descreve corretamente o papel das mitocôndrias na célula eucarionte?`,
        options: [
          'Realizar respiração celular e gerar energia (ATP)',
          'Armazenar exclusivamente material genético viral',
          'Produzir clorofila para fotossíntese animal',
          'Substituir a membrana plasmática',
        ],
        correctAnswer: ['Realizar respiração celular e gerar energia (ATP)'],
        points: 0.25,
      },
      {
        id: `ai-q2-${Date.now() + 1}`,
        type: 'true_false',
        text: `[${focusTopics[1] || focusTopics[0]} • Nível ${diffTag}] Em ${targetName}, analisando ${focusTopics[1] || focusTopics[0]}, os organismos produtores iniciam a transferência de energia na cadeia alimentar.`,
        correctAnswer: 'true',
        points: 0.25,
      },
      {
        id: `ai-q3-${Date.now() + 2}`,
        type: 'essay',
        text: `[${focusTopics[2] || focusTopics[0]} • Nível ${diffTag}] Explique com clareza os impactos de uma alteração em ${focusTopics[2] || focusTopics[0]} sobre o equilíbrio ambiental.`,
        points: 0.25,
      },
      {
        id: `ai-q4-${Date.now() + 3}`,
        type: 'pad',
        text: `[${focusTopics[0]} • PAD • Nível ${diffTag}] Desenhe na lousa digital um esquema identificando os componentes principais de ${focusTopics[0]}.`,
        points: 0.25,
      },
    ]
    : [
      {
        id: `ai-q1-${Date.now()}`,
        type: 'multiple_choice',
        text:
          difficulty === 'Fácil'
            ? `[${focusTopics[0]} • Fácil] Qual é o valor de x na equação x + 7 = 15?`
            : difficulty === 'Difícil'
              ? `[${focusTopics[0]} • Difícil] Resolva a equação 3(2x - 4) = 2x + 12 e assinale o valor de x:`
              : `[${focusTopics[0]} • ${diffTag}] Resolva a equação 4x - 8 = 12 e selecione o valor correto de x:`,
        options:
          difficulty === 'Fácil'
            ? ['6', '8', '10', '22']
            : difficulty === 'Difícil'
              ? ['x = 4', 'x = 6', 'x = 8', 'x = 12']
              : ['x = 3', 'x = 5', 'x = 4', 'x = 1'],
        correctAnswer:
          difficulty === 'Fácil' ? ['8'] : difficulty === 'Difícil' ? ['x = 6'] : ['x = 5'],
        points: 0.25,
      },
      {
        id: `ai-q2-${Date.now() + 1}`,
        type: 'true_false',
        text: `[${focusTopics[1] || focusTopics[0]} • Nível ${diffTag}] As frações 3/4 e 9/12 representam proporções equivalentes.`,
        correctAnswer: 'true',
        points: 0.25,
      },
      {
        id: `ai-q3-${Date.now() + 2}`,
        type: 'pad',
        text:
          difficulty === 'Difícil'
            ? `[${focusTopics[0]} • Lousa PAD • Difícil] Desenvolva passo a passo na lousa digital: (3x - 2)/2 + x = 14.`
            : `[${focusTopics[0]} • Lousa PAD • ${diffTag}] Desenvolva passo a passo na lousa de cálculo a resolução de: 2(x + 3) = 18 - x.`,
        points: 0.25,
      },
      {
        id: `ai-q4-${Date.now() + 3}`,
        type: 'essay',
        text: `[${focusTopics[2] || focusTopics[0]} • Nível ${diffTag}] Justifique a estratégia matemática utilizada para resolver o problema de ${focusTopics[2] || focusTopics[0]} direcionado para ${targetName}.`,
        points: 0.25,
      },
    ];

  const safeCount = Math.min(20, Math.max(1, count));
  const rawQuestions: Question[] = Array.from({ length: safeCount }).map((_, idx) => {
    const tpl = baseTemplates[idx % baseTemplates.length];
    return {
      ...tpl,
      id: `ai-q-${Date.now()}-${idx}`,
      options: tpl.options ? [...tpl.options] : undefined,
      correctAnswer: Array.isArray(tpl.correctAnswer) ? [...tpl.correctAnswer] : tpl.correctAnswer,
    };
  });

  return distributePointsEvenly(rawQuestions, totalPoints);
}

export default function ActivityCreationModal({
  isOpen,
  onClose,
  currentUser,
  subjects,
  schoolMembers,
  initialCreation,
  mode = 'activity',
  onCreated,
  onCreatedExam,
  isDarkMode,
}: ActivityCreationModalProps) {
  const effectiveMode = initialCreation?.mode ?? mode ?? 'activity';
  const isExamMode = effectiveMode === 'exam';

  const allTeams = useMemo(
    () => getRoomTeams(subjects, currentUser.institutionId),
    [subjects, currentUser.institutionId, isOpen],
  );

  const students = useMemo(
    () => schoolMembers.filter((m) => m.role === 'student'),
    [schoolMembers],
  );

  const [step, setStep] = useState<'info' | 'questions'>('info');
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [targetValue, setTargetValue] = useState('');
  const [activityPoints, setActivityPoints] = useState<string>('1');
  const [weight, setWeight] = useState('2.0');
  const [durationMinutes, setDurationMinutes] = useState<number>(60);
  const [allowConsultation, setAllowConsultation] = useState<boolean>(false);
  const [aiQuestionCount, setAiQuestionCount] = useState<number>(5);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Médio');
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [topicDraft, setTopicDraft] = useState('');
  const [startText, setStartText] = useState('');
  const [endText, setEndText] = useState('');
  const [coverUrl, setCoverUrl] = useState(PRESET_COVERS[0].url);
  const [showCustomUrl, setShowCustomUrl] = useState(false);
  const [customCoverUrl, setCustomCoverUrl] = useState('');
  const [instructions, setInstructions] = useState('');

  const [questions, setQuestions] = useState<Question[]>([]);
  const [typeFilter, setTypeFilter] = useState<'all' | QuestionType>('all');
  const [showAiPrompt, setShowAiPrompt] = useState(false);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [aiGeneratedBanner, setAiGeneratedBanner] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorPopup, setErrorPopup] = useState<string | null>(null);

  const coverFileInputRef = useRef<HTMLInputElement | null>(null);
  const questionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const selectedSubject = subjects.find((s) => s.id === subjectId);
  const durationLabel =
    DURATION_OPTIONS.find((d) => d.minutes === durationMinutes)?.label ||
    (durationMinutes >= 60
      ? `${Math.floor(durationMinutes / 60)}h ${durationMinutes % 60 > 0 ? `${durationMinutes % 60}min` : ''}`
      : `${durationMinutes} minutos`);
  const isScienceSubject = Boolean(
    selectedSubject?.name.toLowerCase().includes('ciênc') ||
    selectedSubject?.name.toLowerCase().includes('cienc'),
  );
  const suggestedTopics = isScienceSubject
    ? SUBJECT_SUGGESTED_TOPICS.science
    : SUBJECT_SUGGESTED_TOPICS.math;

  useEffect(() => {
    if (!isOpen) return;

    const now = new Date();
    const inThreeDays = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    const defaultSubId = initialCreation?.subjectId || subjects[0]?.id || '';
    const defaultSub = subjects.find((s) => s.id === defaultSubId);

    setStep('info');
    setStartText(formatIsoToBr(now));
    setEndText(formatIsoToBr(inThreeDays));
    setActivityPoints('1');
    setWeight('2.0');
    setDurationMinutes(60);
    setAllowConsultation(false);
    setAiQuestionCount(5);
    setDifficulty('Médio');
    setTopicDraft('');
    setCoverUrl(PRESET_COVERS[0].url);
    setCustomCoverUrl('');
    setShowCustomUrl(false);
    setTypeFilter('all');
    setErrorPopup(null);
    setAiGeneratedBanner(false);
    setSubjectId(defaultSubId);

    if (!isExamMode && initialCreation && initialCreation.targetType && initialCreation.targetId) {
      setTargetValue(`${initialCreation.targetType}:${initialCreation.targetId}`);
      setTitle(initialCreation.targetName ? `Nivelamento — ${initialCreation.targetName}` : '');
      setSelectedTopics(initialCreation.topics || []);
      setInstructions(
        initialCreation.topics && initialCreation.topics.length > 0
          ? `Atividade valendo 1 ponto no total sobre: ${initialCreation.topics.join(', ')}.`
          : '',
      );
      setQuestions([]);
      setShowAiPrompt(Boolean(initialCreation.triggeredByAI));
      if (initialCreation.triggeredByAI) {
        setStep('questions');
      }
    } else {
      setTargetValue(defaultSubId ? `room:${defaultSubId}` : '');
      setTitle('');
      const initialTopics = defaultSub
        ? (defaultSub.name.toLowerCase().includes('ciênc') || defaultSub.name.toLowerCase().includes('cienc')
          ? SUBJECT_SUGGESTED_TOPICS.science.slice(0, 2)
          : SUBJECT_SUGGESTED_TOPICS.math.slice(0, 2))
        : [];
      setSelectedTopics(initialTopics);
      setInstructions('');
      setQuestions([]);
      setShowAiPrompt(false);
    }
  }, [isOpen, initialCreation, subjects, effectiveMode]);

  const availableTeams: RoomTeam[] = useMemo(() => {
    if (!subjectId) return allTeams;
    return allTeams.filter((t) => t.subjectId === subjectId);
  }, [allTeams, subjectId]);

  const availableStudents: SchoolMember[] = useMemo(() => {
    if (!selectedSubject) return students;
    const filtered = students.filter(
      (st) =>
        selectedSubject.studentIds.includes(st.id) ||
        (st.subjectIds ?? []).includes(selectedSubject.id),
    );
    return filtered.length > 0 ? filtered : students;
  }, [students, selectedSubject]);

  const resolvedTarget = useMemo(() => {
    if (!targetValue.includes(':')) return null;
    const [kind, id] = targetValue.split(':');
    if (kind === 'room') {
      const room = subjects.find((s) => s.id === id) || selectedSubject;
      if (!room) return null;
      return {
        type: 'room' as const,
        id: room.id,
        name: `Sala Toda — ${room.name}`,
        topics: selectedTopics,
      };
    }
    if (kind === 'team') {
      const team = allTeams.find((t) => t.id === id);
      if (!team) return null;
      return {
        type: 'team' as const,
        id: team.id,
        name: team.name,
        topics: team.topics,
      };
    }
    if (kind === 'student') {
      const student = students.find((s) => s.id === id);
      if (!student) return null;
      const gapTopics = (student.topicGaps || [])
        .filter((g) => g.level !== 'Adequado' && (!subjectId || g.subjectId === subjectId))
        .map((g) => g.topic);
      return {
        type: 'student' as const,
        id: student.id,
        name: student.name,
        topics: gapTopics,
      };
    }
    return null;
  }, [targetValue, subjects, selectedSubject, allTeams, students, subjectId, selectedTopics]);

  const scrollToQuestionId = (qId: string) => {
    setTimeout(() => {
      const el = questionRefs.current[qId];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  };

  const handleImportCover = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomCoverUrl(reader.result);
        setShowCustomUrl(true);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleToggleTopic = (topic: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic],
    );
  };

  const handleAddCustomTopic = () => {
    const clean = topicDraft.trim();
    if (!clean) return;
    setSelectedTopics((prev) => Array.from(new Set([...prev, clean])));
    setTopicDraft('');
  };

  const numericTotalPoints = Math.max(0.5, Number(activityPoints.replace(',', '.')) || 1);

  const handleTotalPointsChange = (raw: string) => {
    setActivityPoints(raw);
    const parsed = Number(raw.replace(',', '.'));
    if (!isNaN(parsed) && parsed > 0 && questions.length > 0) {
      setQuestions((prev) => distributePointsEvenly(prev, parsed));
    }
  };

  const handleProceedToQuestions = () => {
    const missing: string[] = [];
    if (isExamMode) {
      if (!title.trim()) missing.push('Título da Prova');
      if (!subjectId) missing.push('Disciplina Alvo');
      if (!weight.trim() || isNaN(Number(weight.replace(',', '.')))) missing.push('Peso na Nota válido');
      if (durationMinutes < 10 || durationMinutes > 1440) missing.push('Tempo para Fechar (10 min a 24h)');
    } else {
      if (!title.trim()) missing.push('Título da Atividade');
      if (!resolvedTarget) missing.push('Destinatário Alvo');
      if (!subjectId) missing.push('Disciplina Alvo');
      const startIso = parseBrDateTimeToIso(startText);
      const endIso = parseBrDateTimeToIso(endText);
      if (!startIso || !endIso) {
        missing.push('Início e Fim da Janela (DD/MM/AAAA HH:MM)');
      } else if (new Date(startIso) >= new Date(endIso)) {
        setErrorPopup('O início da janela deve ser anterior à data/hora final.');
        return;
      }
    }

    if (missing.length > 0) {
      setErrorPopup(`Faltam informações obrigatórias para avançar:\n• ${missing.join('\n• ')}`);
      return;
    }

    setStep('questions');
  };

  const handleGenerateWithAI = async () => {
    if (isGeneratingAI) return;
    const subjName = selectedSubject?.name || 'Matemática';
    const targetName = isExamMode
      ? selectedSubject?.name || 'Turma'
      : resolvedTarget?.name || initialCreation?.targetName || 'Sala Toda';
    const topicsToUse =
      selectedTopics.length > 0
        ? selectedTopics
        : resolvedTarget?.topics && resolvedTarget.topics.length > 0
          ? resolvedTarget.topics
          : initialCreation?.topics || suggestedTopics.slice(0, 2);

    const targetCount = isExamMode ? Math.min(Math.max(aiQuestionCount, 1), 15) : 4;
    const pointsToDistribute = isExamMode ? 10 : numericTotalPoints;

    setIsGeneratingAI(true);
    let generated: Question[] = [];

    try {
      const { data } = await generateQuestionsWithAI({
        kind: isExamMode ? 'exam' : 'activity',
        subjectName: subjName,
        targetName,
        topics: topicsToUse,
        difficulty,
        count: targetCount,
        includePad: true,
      });

      if (data?.questions && data.questions.length > 0) {
        const mapped: Question[] = data.questions.map((q, idx) => {
          const id = `ai-q-${Date.now()}-${idx}`;
          if (q.type === 'true_false') {
            const rawCorrect = Array.isArray(q.correctAnswer)
              ? q.correctAnswer[0]
              : q.correctAnswer;
            return {
              id,
              type: 'true_false',
              text: q.text,
              correctAnswer: rawCorrect === 'false' ? 'false' : 'true',
              points: 1,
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
              points: 1,
            };
          }
          return {
            id,
            type: q.type === 'pad' ? 'pad' : 'essay',
            text: q.text,
            points: 1,
          };
        });
        generated = distributePointsEvenly(mapped, pointsToDistribute);
      }
    } catch {
      // fallback abaixo
    } finally {
      setIsGeneratingAI(false);
    }

    if (generated.length === 0) {
      generated = generateQuestionsByAI({
        subjectName: subjName,
        targetName,
        topics: topicsToUse,
        difficulty,
        totalPoints: pointsToDistribute,
        count: targetCount,
      });
    }

    setQuestions(generated);
    if (!title.trim()) {
      setTitle(`${isExamMode ? 'Prova' : 'Atividade'}: ${topicsToUse[0] || subjName}`);
    }
    if (!isExamMode && !instructions.trim()) {
      setInstructions(
        `Tópicos: ${topicsToUse.join(', ')} | Dificuldade: ${difficulty} | Valor total: ${numericTotalPoints} pt(s).`,
      );
    }
    setShowAiPrompt(false);
    setAiGeneratedBanner(true);
    if (generated.length > 0) {
      scrollToQuestionId(generated[0].id);
    }
  };

  const addQuestion = (type: QuestionType) => {
    const newId = `q-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const newQ: Question = {
      id: newId,
      type,
      text: '',
      points: isExamMode ? 2.5 : 1,
      options: type === 'multiple_choice' ? ['Opção A', 'Opção B', 'Opção C', 'Opção D'] : undefined,
      correctAnswer:
        type === 'multiple_choice'
          ? ['Opção A']
          : type === 'true_false'
            ? 'true'
            : undefined,
    };
    if (isExamMode) {
      setQuestions((prev) => [...prev, newQ]);
    } else {
      setQuestions((prev) => distributePointsEvenly([...prev, newQ], numericTotalPoints));
    }
    setTypeFilter('all');
    scrollToQuestionId(newId);
  };

  const updateQuestion = (id: string, updates: Partial<Question>) => {
    setQuestions((prev) => prev.map((q) => (q.id === id ? { ...q, ...updates } : q)));
  };

  const removeQuestion = (id: string) => {
    if (isExamMode) {
      setQuestions((prev) => prev.filter((q) => q.id !== id));
    } else {
      setQuestions((prev) => distributePointsEvenly(prev.filter((q) => q.id !== id), numericTotalPoints));
    }
  };

  const addOption = (qId: string) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== qId || !q.options) return q;
        return { ...q, options: [...q.options, `Opção ${q.options.length + 1}`] };
      }),
    );
  };

  const removeOption = (qId: string, optIdx: number) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== qId || !q.options || q.options.length <= 2) return q;
        const removed = q.options[optIdx];
        const nextOpts = q.options.filter((_, idx) => idx !== optIdx);
        let nextCorrect = q.correctAnswer;
        if (Array.isArray(nextCorrect)) {
          nextCorrect = nextCorrect.filter((c: string) => c !== removed);
          if (nextCorrect.length === 0) nextCorrect = [nextOpts[0]];
        } else if (nextCorrect === removed) {
          nextCorrect = nextOpts[0];
        }
        return { ...q, options: nextOpts, correctAnswer: nextCorrect };
      }),
    );
  };

  const updateOption = (qId: string, idx: number, val: string) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== qId || !q.options) return q;
        const old = q.options[idx];
        const nextOpts = q.options.map((o, i) => (i === idx ? val : o));
        let nextCorrect = q.correctAnswer;
        if (Array.isArray(nextCorrect)) {
          nextCorrect = nextCorrect.map((c: string) => (c === old ? val : c));
        } else if (nextCorrect === old) {
          nextCorrect = val;
        }
        return { ...q, options: nextOpts, correctAnswer: nextCorrect };
      }),
    );
  };

  const handleSubmit = async () => {
    if (isExamMode) {
      if (!title.trim() || !subjectId) {
        setErrorPopup('Preencha o Título e a Disciplina da Prova antes de publicar.');
        return;
      }
      if (!weight.trim() || isNaN(Number(weight.replace(',', '.')))) {
        setErrorPopup('Informe um Peso na Nota válido antes de publicar.');
        return;
      }
      if (questions.length === 0) {
        setErrorPopup('Adicione ou gere pelo menos uma questão antes de publicar a prova.');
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

      setIsSaving(true);
      const now = new Date();
      const startIso = now.toISOString();
      const deadlineIso = new Date(now.getTime() + durationMinutes * 60 * 1000).toISOString();
      const finalImage = customCoverUrl.trim() || coverUrl;
      let savedExamId = `exam-${Date.now()}`;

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

        if (result.error) {
          setIsSaving(false);
          setErrorPopup(result.error);
          return;
        }
        if (result.data?.id) {
          savedExamId = result.data.id;
        }
      }

      const newExam: Exam = {
        id: savedExamId,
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

      setIsSaving(false);
      onCreatedExam?.(newExam);
      onClose();
      return;
    }

    if (!title.trim() || !resolvedTarget || !subjectId) {
      setErrorPopup('Preencha Título, Destinatário Alvo e Disciplina na etapa de Informações.');
      return;
    }

    const startIso = parseBrDateTimeToIso(startText);
    const endIso = parseBrDateTimeToIso(endText);
    if (!startIso || !endIso) {
      setErrorPopup('Preencha o Início e Fim da Janela no formato DD/MM/AAAA HH:MM.');
      return;
    }
    if (new Date(startIso) >= new Date(endIso)) {
      setErrorPopup('O início da janela deve ser anterior ao prazo final.');
      return;
    }
    if (questions.length === 0) {
      setErrorPopup('Adicione ou gere pelo menos uma questão com a IA antes de postar.');
      return;
    }
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.text.trim()) {
        setErrorPopup(`A Questão ${i + 1} precisa de um enunciado.`);
        scrollToQuestionId(q.id);
        return;
      }
    }

    setIsSaving(true);
    const finalTotalPoints = Number(
      questions.reduce((acc, q) => acc + (Number(q.points) || 0), 0).toFixed(2),
    );
    const finalImage = customCoverUrl.trim() || coverUrl;
    let savedActId = `act-${Date.now()}`;

    if (currentUser.institutionId) {
      const result = await adminService.createActivity({
        subjectId,
        teacherId: currentUser.id,
        title: title.trim(),
        instructions: instructions.trim() || undefined,
        questions,
        totalPoints: finalTotalPoints,
        deadlineDate: endIso,
        status: 'published',
      });
      if (result.error) {
        setIsSaving(false);
        setErrorPopup(result.error);
        return;
      }
      if (result.data?.id) {
        savedActId = result.data.id;
      }
    }

    const createdActivity: Activity = {
      id: savedActId,
      title: title.trim(),
      subjectId,
      teacherId: currentUser.id,
      subject: selectedSubject?.name || 'Disciplina',
      instructions: instructions.trim() || undefined,
      startDate: startIso,
      deadlineDate: endIso,
      status: 'Pendente',
      questions,
      totalPoints: finalTotalPoints,
      createdAt: new Date().toISOString(),
      targetType: resolvedTarget.type,
      targetId: resolvedTarget.id,
      targetName: resolvedTarget.name,
      topics: selectedTopics,
      difficulty,
      image: finalImage,
    };

    setIsSaving(false);
    onCreated(createdActivity);
    onClose();
  };

  const displayedQuestions =
    typeFilter === 'all' ? questions : questions.filter((q) => q.type === typeFilter);

  const sumQuestionPoints = Number(
    questions.reduce((acc, q) => acc + (Number(q.points) || 0), 0).toFixed(2),
  );

  const inputCls = isDarkMode
    ? 'h-10 bg-black/40 border border-white/10 text-white placeholder:text-zinc-500 rounded-xl px-3.5 text-sm font-medium focus:outline-none focus:border-orange-500/60'
    : 'h-10 bg-slate-50 border border-zinc-200 text-zinc-900 placeholder:text-zinc-400 rounded-xl px-3.5 text-sm font-medium focus:outline-none focus:border-orange-500/60';

  const labelCls = 'block text-xs font-extrabold text-[var(--text-muted)] mb-1.5';

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            className={`relative z-10 w-full max-w-4xl max-h-[92vh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden ${isDarkMode ? 'bg-[var(--c-surface)] border-white/10 text-white' : 'bg-white border-zinc-200 text-zinc-900'
              }`}
          >
            {/* CABEÇALHO COM INDICADOR DE ETAPAS NO MESMO ESTILO DE PROVAS */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[var(--border)] shrink-0">
              <div className="flex items-center gap-3">
                {step === 'questions' && (
                  <button
                    type="button"
                    onClick={() => setStep('info')}
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer ${isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-slate-50 border-zinc-200 text-zinc-800'
                      }`}
                    title="Voltar para Informações"
                  >
                    <ArrowLeft size={16} />
                  </button>
                )}
                <div className="w-9 h-9 rounded-xl bg-orange-500/15 text-orange-500 flex items-center justify-center">
                  {isExamMode ? <GraduationCap className="w-5 h-5" /> : <BrainSparkIcon className="w-5 h-5" />}
                </div>
                <div>
                  <h2 className="text-lg font-black font-display leading-tight">
                    {isExamMode ? 'Criar Nova Prova' : 'Criar Atividade'}
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] font-semibold">
                    {isExamMode
                      ? step === 'info'
                        ? 'Etapa 1 de 2 — Informações gerais e configurações'
                        : `Etapa 2 de 2 — Montagem das questões (${questions.length} item(ns) • ${sumQuestionPoints} pt(s))`
                      : `${questions.length} questão(ões) • Total: ${questions.length > 0 ? sumQuestionPoints : numericTotalPoints} pt(s)`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1.5 text-sm font-extrabold">
                  <button
                    type="button"
                    onClick={() => setStep('info')}
                    className={`px-3 py-1.5 rounded-xl cursor-pointer ${step === 'info'
                      ? 'bg-orange-500 text-white'
                      : 'bg-emerald-500/15 text-emerald-500'
                      }`}
                  >
                    1. Informações
                  </button>
                  <span className="text-[var(--text-muted)] font-black">→</span>
                  <button
                    type="button"
                    onClick={handleProceedToQuestions}
                    className={`px-3 py-1.5 rounded-xl cursor-pointer ${step === 'questions'
                      ? 'bg-orange-500 text-white'
                      : isDarkMode
                        ? 'bg-white/10 text-zinc-300'
                        : 'bg-zinc-100 text-zinc-700'
                      }`}
                  >
                    2. Questões
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* CORPO ROLÁVEL */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">
              {/* ========================================== */}
              {/* ETAPA 1: INFORMAÇÕES DA ATIVIDADE OU PROVA */}
              {/* ========================================== */}
              {step === 'info' && isExamMode && (
                <div className="space-y-4">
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

                  {/* Imagem de Capa da Prova */}
                  <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-sm font-extrabold text-[var(--text-main)]">
                        Imagem de Capa da Prova
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          ref={coverFileInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleImportCover}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => coverFileInputRef.current?.click()}
                          className="h-9 px-3.5 rounded-xl bg-orange-500/15 border border-orange-500/35 text-orange-500 text-xs font-extrabold flex items-center gap-1.5 hover:bg-orange-500/25 cursor-pointer"
                        >
                          <Upload size={14} />
                          Importar Imagem (.png, .jpg, .webp)
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowCustomUrl((prev) => !prev)}
                          className="h-9 px-3.5 rounded-xl border border-[var(--border)] text-xs font-extrabold text-[var(--text-main)] hover:text-orange-500 flex items-center gap-1.5 cursor-pointer"
                        >
                          <ImageIcon size={14} />
                          {showCustomUrl ? 'Ocultar URL customizada' : 'Inserir URL customizada'}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {PRESET_COVERS.map((cov) => {
                        const active = !customCoverUrl && coverUrl === cov.url;
                        return (
                          <div
                            key={cov.id}
                            onClick={() => {
                              setCoverUrl(cov.url);
                              setCustomCoverUrl('');
                            }}
                            className={`h-20 rounded-2xl overflow-hidden relative cursor-pointer border-2 transition-all ${active
                              ? 'border-orange-500 scale-[1.02] shadow-lg'
                              : isDarkMode
                                ? 'border-white/10 opacity-75 hover:opacity-100'
                                : 'border-zinc-200 opacity-80 hover:opacity-100'
                              }`}
                          >
                            <img src={cov.url} alt={cov.name} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                              <span className="text-xs font-extrabold text-white text-center px-2">
                                {cov.name}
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
                          value={customCoverUrl}
                          onChange={(e) => setCustomCoverUrl(e.target.value)}
                          placeholder="https://exemplo.com/imagem.png (ou importe do seu dispositivo acima)"
                          className={`flex-1 w-full ${inputCls}`}
                        />
                        {customCoverUrl && (
                          <img
                            src={customCoverUrl}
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

                  <div className="flex justify-center pt-3 border-t border-[var(--border)]">
                    <button
                      type="button"
                      onClick={handleProceedToQuestions}
                      className="h-11 px-8 rounded-2xl sidebar-grad text-white text-sm font-extrabold flex items-center gap-2 shadow-xl transition-all cursor-pointer"
                    >
                      Continuar para Criar Questões
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              )}

              {step === 'info' && !isExamMode && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>Título da Atividade *</label>
                      <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Ex.: Atividade: Equações do 1º Grau"
                        className={`w-full ${inputCls}`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Destinatário Alvo (Obrigatório)</label>
                      <div className="relative">
                        <select
                          value={targetValue}
                          onChange={(e) => {
                            const val = e.target.value;
                            setTargetValue(val);
                            if (val.startsWith('room:')) {
                              setSubjectId(val.replace('room:', ''));
                            } else if (val.startsWith('team:')) {
                              const teamId = val.replace('team:', '');
                              const found = allTeams.find((t) => t.id === teamId);
                              if (found) {
                                setSubjectId(found.subjectId);
                                if (found.topics.length > 0) setSelectedTopics(found.topics);
                              }
                            }
                          }}
                          className={`w-full appearance-none pr-8 cursor-pointer ${inputCls}`}
                        >
                          <option value="">Selecione o destinatário...</option>
                          {subjectId && (
                            <option value={`room:${subjectId}`}>
                              Sala Toda — {selectedSubject?.name}
                            </option>
                          )}
                          {availableTeams.length > 0 && (
                            <optgroup label="Subturmas (Grupo)">
                              {availableTeams.map((team) => (
                                <option key={team.id} value={`team:${team.id}`}>
                                  Subturma: {team.name} ({team.studentIds.length} alunos)
                                </option>
                              ))}
                            </optgroup>
                          )}
                          {availableStudents.length > 0 && (
                            <optgroup label="Alunos (Individual)">
                              {availableStudents.map((st) => (
                                <option key={st.id} value={`student:${st.id}`}>
                                  Aluno: {st.name}
                                </option>
                              ))}
                            </optgroup>
                          )}
                        </select>
                        <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className={labelCls}>Disciplina Alvo *</label>
                      <div className="relative">
                        <select
                          value={subjectId}
                          onChange={(e) => {
                            const nextSubId = e.target.value;
                            setSubjectId(nextSubId);
                            if (targetValue.startsWith('room:') && nextSubId) {
                              setTargetValue(`room:${nextSubId}`);
                            }
                            const nextSub = subjects.find((s) => s.id === nextSubId);
                            if (nextSub) {
                              const sci =
                                nextSub.name.toLowerCase().includes('ciênc') ||
                                nextSub.name.toLowerCase().includes('cienc');
                              setSelectedTopics(
                                sci
                                  ? SUBJECT_SUGGESTED_TOPICS.science.slice(0, 2)
                                  : SUBJECT_SUGGESTED_TOPICS.math.slice(0, 2),
                              );
                            }
                          }}
                          className={`w-full appearance-none pr-8 cursor-pointer ${inputCls}`}
                        >
                          <option value="">Selecione...</option>
                          {subjects.map((sub) => (
                            <option key={sub.id} value={sub.id}>
                              {sub.name}
                            </option>
                          ))}
                        </select>
                        <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                      </div>
                    </div>

                    <div>
                      <label className={labelCls}>Pontos da Atividade Toda *</label>
                      <div className="relative">
                        <input
                          type="number"
                          step="0.5"
                          min="0.5"
                          value={activityPoints}
                          onChange={(e) => handleTotalPointsChange(e.target.value)}
                          placeholder="Ex.: 1"
                          className={`w-full pr-16 ${inputCls}`}
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-extrabold text-[var(--text-muted)]">
                          pts total
                        </span>
                      </div>
                    </div>

                    <div>
                      <label className={labelCls}>Início e Fim da Janela *</label>
                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          type="text"
                          value={startText}
                          onChange={(e) => setStartText(formatDateTimeInputMask(e.target.value))}
                          placeholder="DD/MM/AAAA HH:MM"
                          className={`w-full text-xs px-2.5 ${inputCls}`}
                        />
                        <input
                          type="text"
                          value={endText}
                          onChange={(e) => setEndText(formatDateTimeInputMask(e.target.value))}
                          placeholder="DD/MM/AAAA HH:MM"
                          className={`w-full text-xs px-2.5 ${inputCls}`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Imagem de Capa com cards visuais + Importar Imagem */}
                  <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-sm font-extrabold text-[var(--text-main)]">
                        Imagem de Capa
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          ref={coverFileInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleImportCover}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => coverFileInputRef.current?.click()}
                          className="h-9 px-3.5 rounded-xl bg-orange-500/15 border border-orange-500/35 text-orange-500 text-xs font-extrabold flex items-center gap-1.5 hover:bg-orange-500/25 cursor-pointer"
                        >
                          <Upload size={14} />
                          Importar Imagem
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowCustomUrl((prev) => !prev)}
                          className="h-9 px-3.5 rounded-xl border border-[var(--border)] text-xs font-extrabold text-[var(--text-main)] hover:text-orange-500 flex items-center gap-1.5 cursor-pointer"
                        >
                          <ImageIcon size={14} />
                          {showCustomUrl ? 'Ocultar URL customizada' : 'URL customizada'}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {PRESET_COVERS.map((cov) => {
                        const active = !customCoverUrl && coverUrl === cov.url;
                        return (
                          <div
                            key={cov.id}
                            onClick={() => {
                              setCoverUrl(cov.url);
                              setCustomCoverUrl('');
                            }}
                            className={`h-20 rounded-2xl overflow-hidden relative cursor-pointer border-2 transition-all ${active
                              ? 'border-orange-500 scale-[1.02] shadow-lg'
                              : isDarkMode
                                ? 'border-white/10 opacity-75 hover:opacity-100'
                                : 'border-zinc-200 opacity-80 hover:opacity-100'
                              }`}
                          >
                            <img src={cov.url} alt={cov.name} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                              <span className="text-xs font-extrabold text-white text-center px-2">
                                {cov.name}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {showCustomUrl && (
                      <input
                        type="url"
                        value={customCoverUrl}
                        onChange={(e) => setCustomCoverUrl(e.target.value)}
                        placeholder="https://..."
                        className={`w-full ${inputCls}`}
                      />
                    )}
                  </div>

                  <div className="flex justify-center pt-3 border-t border-[var(--border)]">
                    <button
                      type="button"
                      onClick={handleProceedToQuestions}
                      className="h-11 px-8 rounded-2xl sidebar-grad text-white text-sm font-extrabold flex items-center gap-2 shadow-xl transition-all cursor-pointer"
                    >
                      Continuar para Criar Questões
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              )}

              {/* ========================================== */}
              {/* ETAPA 2: GERADOR INTELIGENTE POR IA + QUESTÕES */}
              {/* ========================================== */}
              {step === 'questions' && (
                <div className="space-y-4">
                  {/* Resumo destacado da Atividade ou Prova */}
                  <div
                    className={`rounded-2xl p-4 border space-y-3 ${isDarkMode ? 'bg-white/[0.03] border-white/10' : 'bg-slate-50 border-zinc-200'
                      }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xl font-black font-display text-[var(--text-main)]">
                          {title || (isExamMode ? 'Prova sem título' : 'Atividade sem título')}
                        </h3>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          <span className="px-2.5 py-0.5 rounded-lg bg-orange-500/15 text-orange-500 text-xs font-extrabold">
                            {selectedSubject?.name}
                          </span>
                          {isExamMode ? (
                            <>
                              <span className="px-2.5 py-0.5 rounded-lg bg-blue-500/15 text-blue-400 text-xs font-extrabold">
                                Fecha em {durationLabel}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-lg bg-purple-500/15 text-purple-400 text-xs font-extrabold">
                                Peso {weight || '1.0'}
                              </span>
                              <span
                                className={`px-2.5 py-0.5 rounded-lg text-xs font-extrabold ${allowConsultation
                                  ? 'bg-emerald-500/15 text-emerald-500'
                                  : 'bg-red-500/15 text-red-500'
                                  }`}
                              >
                                {allowConsultation ? 'Com consulta' : 'Sem consulta'}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-500 text-xs font-extrabold">
                                {sumQuestionPoints} pt(s)
                              </span>
                            </>
                          ) : (
                            <>
                              {resolvedTarget && (
                                <span className="px-2.5 py-0.5 rounded-lg bg-purple-500/15 text-purple-400 text-xs font-extrabold">
                                  {resolvedTarget.name}
                                </span>
                              )}
                              <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-500 text-xs font-extrabold">
                                Vale {numericTotalPoints} pt(s)
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {showAiPrompt && (
                    <div
                      className={`rounded-2xl p-3.5 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${isDarkMode
                        ? 'bg-orange-500/15 border-orange-500/35'
                        : 'bg-orange-50 border-orange-300'
                        }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-orange-500 text-white flex items-center justify-center shrink-0 animate-pulse">
                          <BrainSparkIcon className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-sm font-extrabold text-[var(--text-main)]">
                            Gerar questões por IA com base nas dificuldades deste grupo?
                          </p>
                          <p className="text-xs text-[var(--text-muted)]">
                            Lê os tópicos selecionados, dificuldade ({difficulty}) e {numericTotalPoints} ponto(s).
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isGeneratingAI}
                        onClick={handleGenerateWithAI}
                        className="h-10 px-4 rounded-xl sidebar-grad text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md cursor-pointer shrink-0 disabled:opacity-60"
                      >
                        {isGeneratingAI ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                        {isGeneratingAI ? 'Gerando...' : 'Sim, Gerar'}
                      </button>
                    </div>
                  )}

                  {aiGeneratedBanner && (
                    <div className="rounded-xl px-4 py-3 border border-emerald-500/35 bg-emerald-500/10 text-emerald-500 text-sm font-bold flex flex-wrap items-center justify-between gap-3">
                      <span className="flex items-center gap-2">
                        <CheckCircle2 size={17} />
                        Questões geradas com IA lendo tópicos, dificuldade ({difficulty}) e {numericTotalPoints} ponto(s) no total!
                      </span>
                      <button
                        type="button"
                        disabled={isGeneratingAI}
                        onClick={handleGenerateWithAI}
                        className="h-9 px-4 rounded-xl bg-emerald-500 text-white text-sm font-extrabold hover:bg-emerald-600 transition-colors cursor-pointer shrink-0 disabled:opacity-60 flex items-center gap-1.5"
                      >
                        {isGeneratingAI && <Loader2 size={14} className="animate-spin" />}
                        {isGeneratingAI ? 'Regerando...' : 'Regerar Questões'}
                      </button>
                    </div>
                  )}

                  {/* Gerador Inteligente por IA */}
                  <div
                    className={`rounded-2xl p-4 border space-y-3 ${isDarkMode
                      ? 'bg-orange-500/[0.08] border-orange-500/25'
                      : 'bg-orange-50/70 border-orange-200'
                      }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-extrabold text-orange-500 flex items-center gap-1.5">
                          <BrainSparkIcon className="w-4 h-4" />
                          Gerador Inteligente por IA
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">
                          Selecione os tópicos abordados e a dificuldade — a IA distribui automaticamente os{' '}
                          <strong className="text-[var(--text-main)]">{isExamMode ? 10 : numericTotalPoints} pt(s)</strong>.
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={isGeneratingAI}
                        onClick={handleGenerateWithAI}
                        className="h-10 px-5 rounded-xl bg-orange-500 text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer shrink-0 disabled:opacity-60"
                      >
                        {isGeneratingAI ? <Loader2 size={16} className="animate-spin" /> : <BrainSparkIcon className="w-4 h-4" />}
                        {isGeneratingAI ? 'Gerando com Gemini...' : 'Gerar Questões com IA'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-start">
                      <div className="md:col-span-2 space-y-2">
                        <label className="text-xs font-extrabold text-[var(--text-muted)] flex items-center gap-1">
                          <Tag size={12} className="text-orange-500" />
                          Tópicos Abordados (selecione ou adicione)
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {Array.from(new Set([...suggestedTopics, ...selectedTopics])).map((topic) => {
                            const active = selectedTopics.includes(topic);
                            return (
                              <button
                                key={topic}
                                type="button"
                                onClick={() => handleToggleTopic(topic)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${active
                                  ? 'bg-orange-500 text-white border-orange-500 shadow-sm'
                                  : isDarkMode
                                    ? 'bg-white/5 border-white/10 text-zinc-300 hover:border-orange-500/40'
                                    : 'bg-white border-zinc-200 text-zinc-700 hover:border-orange-500/40'
                                  }`}
                              >
                                {active ? `✓ ${topic}` : `+ ${topic}`}
                              </button>
                            );
                          })}
                        </div>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={topicDraft}
                            onChange={(e) => setTopicDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddCustomTopic();
                              }
                            }}
                            placeholder="Adicionar outro tópico..."
                            className={`flex-1 ${inputCls}`}
                          />
                          <button
                            type="button"
                            onClick={handleAddCustomTopic}
                            className="h-10 px-3.5 rounded-xl bg-orange-500/15 text-orange-500 text-xs font-extrabold cursor-pointer"
                          >
                            Incluir
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className={labelCls}>Dificuldade das Questões</label>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(['Fácil', 'Médio', 'Difícil', 'Misto'] as DifficultyLevel[]).map((lvl) => (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => setDifficulty(lvl)}
                              className={`h-10 rounded-xl border text-xs font-extrabold transition-all cursor-pointer ${difficulty === lvl
                                ? 'bg-orange-500 text-white border-orange-500 shadow-sm'
                                : isDarkMode
                                  ? 'bg-black/30 border-white/10 text-zinc-300 hover:border-white/20'
                                  : 'bg-white border-zinc-200 text-zinc-700 hover:border-zinc-300'
                                }`}
                            >
                              {lvl}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {isExamMode && (
                      <div>
                        <label className={labelCls}>Quantidade de Questões (IA)</label>
                        <div className="flex flex-wrap items-center gap-2">
                          {[3, 5, 10].map((qty) => (
                            <button
                              key={qty}
                              type="button"
                              onClick={() => setAiQuestionCount(qty)}
                              className={`h-9 px-3.5 rounded-xl border text-xs font-extrabold cursor-pointer ${aiQuestionCount === qty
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
                            value={aiQuestionCount}
                            onChange={(e) => setAiQuestionCount(Math.min(20, Math.max(1, Number(e.target.value) || 3)))}
                            className={`w-20 text-center ${inputCls}`}
                          />
                        </div>
                      </div>
                    )}

                    {!isExamMode && (
                      <div>
                        <label className={labelCls}>
                          Instruções para o Aluno (lido pela IA junto aos tópicos, dificuldade e pontuação)
                        </label>
                        <textarea
                          rows={2}
                          value={instructions}
                          onChange={(e) => setInstructions(e.target.value)}
                          placeholder={`Ex.: Atividade valendo ${numericTotalPoints} ponto(s) no total sobre os tópicos selecionados (${difficulty}).`}
                          className={`w-full rounded-xl border p-2.5 text-sm resize-none focus:outline-none focus:border-orange-500/60 ${isDarkMode
                            ? 'bg-black/40 border-white/10 text-white placeholder:text-zinc-500'
                            : 'bg-white border-zinc-200 text-zinc-900 placeholder:text-zinc-400'
                            }`}
                        />
                      </div>
                    )}
                  </div>

                  {/* Barra de Formatos de Questão + Lista */}
                  <div
                    className={`rounded-2xl p-4 border space-y-3 ${isDarkMode ? 'bg-white/[0.03] border-white/10' : 'bg-slate-50 border-zinc-200'
                      }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => addQuestion('multiple_choice')}
                          className="h-9 px-3 rounded-xl bg-orange-500/10 border border-orange-500/25 text-orange-500 text-xs font-extrabold flex items-center gap-1.5 hover:bg-orange-500/20 cursor-pointer"
                        >
                          <Circle size={13} />
                          Múltipla Escolha
                        </button>
                        <button
                          type="button"
                          onClick={() => addQuestion('true_false')}
                          className="h-9 px-3 rounded-xl bg-blue-500/10 border border-blue-500/25 text-blue-500 text-xs font-extrabold flex items-center gap-1.5 hover:bg-blue-500/20 cursor-pointer"
                        >
                          <CheckCircle2 size={13} />
                          Verdadeiro ou Falso
                        </button>
                        <button
                          type="button"
                          onClick={() => addQuestion('essay')}
                          className="h-9 px-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-500 text-xs font-extrabold flex items-center gap-1.5 hover:bg-emerald-500/20 cursor-pointer"
                        >
                          <AlignLeft size={13} />
                          Dissertativa
                        </button>
                        <button
                          type="button"
                          onClick={() => addQuestion('pad')}
                          className="h-9 px-3 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400 text-xs font-extrabold flex items-center gap-1.5 hover:bg-purple-500/25 cursor-pointer"
                        >
                          <PenTool size={13} />
                          PAD (Lousa de Cálculo)
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <Filter size={12} className="text-[var(--text-muted)]" />
                        <select
                          value={typeFilter}
                          onChange={(e) => setTypeFilter(e.target.value as any)}
                          className={`h-9 rounded-xl border px-2.5 text-xs font-bold cursor-pointer ${isDarkMode ? 'bg-black/40 border-white/10 text-zinc-200' : 'bg-white border-zinc-200 text-zinc-700'
                            }`}
                        >
                          <option value="all">Todas ({questions.length})</option>
                          <option value="multiple_choice">Múltipla Escolha</option>
                          <option value="true_false">Verdadeiro ou Falso</option>
                          <option value="essay">Dissertativa</option>
                          <option value="pad">PAD (Lousa)</option>
                        </select>
                      </div>
                    </div>

                    {displayedQuestions.length === 0 ? (
                      <div className="py-6 text-center text-sm text-[var(--text-muted)] border border-dashed border-[var(--border)] rounded-xl">
                        Clique em <strong>&ldquo;Gerar Questões com IA&rdquo;</strong> acima ou adicione questões manualmente.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {displayedQuestions.map((q, idx) => (
                          <div
                            key={q.id}
                            ref={(el) => {
                              questionRefs.current[q.id] = el;
                            }}
                            className={`rounded-2xl p-4 border space-y-2.5 ${isDarkMode ? 'bg-black/30 border-white/10' : 'bg-white border-zinc-200'
                              }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="w-6 h-6 rounded-full sidebar-grad text-white text-xs font-black flex items-center justify-center">
                                  {idx + 1}
                                </span>
                                <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-md bg-orange-500/10 text-orange-500">
                                  {q.type === 'multiple_choice'
                                    ? 'Múltipla Escolha'
                                    : q.type === 'true_false'
                                      ? 'Verdadeiro ou Falso'
                                      : q.type === 'pad'
                                        ? 'PAD — Lousa de Cálculo'
                                        : 'Dissertativa'}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <label className="text-xs font-bold text-[var(--text-muted)]">Pts:</label>
                                <input
                                  type="number"
                                  step="0.05"
                                  value={q.points}
                                  onChange={(e) => updateQuestion(q.id, { points: Number(e.target.value) })}
                                  className={`w-16 h-8 rounded-lg border px-2 text-center text-sm font-bold ${isDarkMode ? 'bg-black/40 border-white/10 text-white' : 'bg-slate-50 border-zinc-200 text-zinc-900'
                                    }`}
                                />
                                <button
                                  type="button"
                                  onClick={() => removeQuestion(q.id)}
                                  className="p-1.5 text-zinc-400 hover:text-red-500 rounded-lg hover:bg-red-500/10 cursor-pointer"
                                  title="Remover questão"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>

                            <input
                              type="text"
                              value={q.text}
                              onChange={(e) => updateQuestion(q.id, { text: e.target.value })}
                              placeholder="Enunciado da questão..."
                              className={`w-full ${inputCls}`}
                            />

                            {q.type === 'multiple_choice' && q.options && (
                              <div className="space-y-2 pt-1">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {q.options.map((opt, oIdx) => {
                                    const isCorrect = Array.isArray(q.correctAnswer)
                                      ? q.correctAnswer.includes(opt)
                                      : q.correctAnswer === opt;
                                    return (
                                      <div key={oIdx} className="flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => updateQuestion(q.id, { correctAnswer: [opt] })}
                                          className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${isCorrect
                                            ? 'bg-emerald-500 border-emerald-500 text-white'
                                            : 'border-[var(--border)] text-transparent'
                                            }`}
                                          title="Marcar alternativa correta"
                                        >
                                          <CheckCircle2 size={12} />
                                        </button>
                                        <input
                                          type="text"
                                          value={opt}
                                          onChange={(e) => updateOption(q.id, oIdx, e.target.value)}
                                          className={`flex-1 h-9 rounded-lg border px-2.5 text-xs ${isDarkMode
                                            ? 'bg-black/25 border-white/10 text-zinc-200'
                                            : 'bg-slate-50 border-zinc-200 text-zinc-800'
                                            }`}
                                        />
                                        {q.options!.length > 2 && (
                                          <button
                                            type="button"
                                            onClick={() => removeOption(q.id, oIdx)}
                                            className="p-1.5 text-zinc-400 hover:text-red-500 cursor-pointer"
                                            title="Remover alternativa"
                                          >
                                            <Trash2 size={13} />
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
                              <div className="flex items-center gap-2 pt-1">
                                <span className="text-xs font-bold text-[var(--text-muted)]">Gabarito:</span>
                                {(['true', 'false'] as const).map((val) => (
                                  <button
                                    key={val}
                                    type="button"
                                    onClick={() => updateQuestion(q.id, { correctAnswer: val })}
                                    className={`h-8 px-3 rounded-lg border text-xs font-bold cursor-pointer ${q.correctAnswer === val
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
                              <div className="px-3 py-2 rounded-lg border border-purple-500/25 bg-purple-500/10 text-purple-400 text-xs font-medium flex items-center gap-2">
                                <PenTool size={14} />
                                Ao responder, o aluno receberá uma lousa digital interativa (Canvas) para desenhar os cálculos à mão livre.
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* RODAPÉ DO MODAL */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-t border-[var(--border)] shrink-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                {isExamMode ? (
                  <>
                    {selectedSubject && (
                      <span className="inline-flex items-center gap-1.5 font-bold text-orange-500">
                        <GraduationCap size={14} />
                        {selectedSubject.name}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 font-bold text-blue-400">
                      • Fecha em {durationLabel}
                    </span>
                    <span className={`font-bold ${allowConsultation ? 'text-emerald-500' : 'text-red-400'}`}>
                      • {allowConsultation ? 'Com consulta' : 'Sem consulta'}
                    </span>
                  </>
                ) : resolvedTarget ? (
                  <span className="inline-flex items-center gap-1.5 font-bold text-orange-500">
                    {resolvedTarget.type === 'room' ? (
                      <School size={14} />
                    ) : resolvedTarget.type === 'team' ? (
                      <Users size={14} />
                    ) : (
                      <User size={14} />
                    )}
                    Destino: {resolvedTarget.name}
                  </span>
                ) : (
                  <span>Selecione o destinatário (Sala Toda, Subturma ou Aluno)</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 px-4 rounded-xl border border-[var(--border)] text-xs font-bold text-[var(--text-muted)] cursor-pointer"
                >
                  Cancelar
                </button>
                {step === 'info' ? (
                  <button
                    type="button"
                    onClick={handleProceedToQuestions}
                    className="h-9 px-5 rounded-xl sidebar-grad text-white text-xs font-extrabold flex items-center gap-1.5 shadow-lg cursor-pointer"
                  >
                    Avançar para Questões
                    <ArrowRight size={14} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={isSaving}
                    className="h-9 px-5 rounded-xl sidebar-grad text-white text-xs font-extrabold flex items-center gap-1.5 shadow-lg disabled:opacity-50 cursor-pointer"
                  >
                    {isExamMode ? <Save size={14} /> : <Send size={14} />}
                    {isExamMode
                      ? isSaving ? 'Publicando...' : 'Publicar Prova'
                      : isSaving ? 'Postando...' : 'Postar Atividade'}
                  </button>
                )}
              </div>
            </div>
          </motion.div>

          {/* POPUP DE ERRO DE VALIDAÇÃO */}
          <AnimatePresence>
            {errorPopup && (
              <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setErrorPopup(null)}
                  className="absolute inset-0 bg-black/75 backdrop-blur-sm"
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
      )}
    </AnimatePresence>
  );
}
