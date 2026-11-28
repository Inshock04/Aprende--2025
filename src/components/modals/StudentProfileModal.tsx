import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Mail,
  Phone,
  ShieldAlert,
  BookOpen,
  Sparkles,
  Loader2,
  RefreshCw,
  AlertTriangle,
  ThumbsUp,
  AlertCircle,
  GraduationCap,
  Hash,
  CheckCircle2,
  ClipboardList,
} from 'lucide-react';
import {
  Activity,
  SchoolClass,
  SchoolMember,
  StudentCall,
  StudentSubjectDifficulty,
  Subject,
} from '../../types';
import {
  getStudentInsightsWithAI,
  StudentInsightResult,
} from '../../lib/insightsApi';

interface StudentProfileModalProps {
  student: SchoolMember | null;
  isOpen: boolean;
  onClose: () => void;
  subjects: Subject[];
  classes: SchoolClass[];
  activities: Activity[];
  isDarkMode: boolean;
}

function buildFallbackInsight(
  student: SchoolMember,
  difficultSubjects: StudentSubjectDifficulty[],
  calls: StudentCall[],
): StudentInsightResult {
  const hardest = difficultSubjects.filter((d) => d.level !== 'Adequado');
  const strongest = [...difficultSubjects]
    .sort((a, b) => b.averageGrade - a.averageGrade)
    .slice(0, 2);

  const activeCalls = calls.filter((c) => c.status === 'ativo');
  const totalNeg = student.negativePoints ?? 0;

  return {
    overallSummary:
      hardest.length > 0 || activeCalls.length > 0
        ? `${student.name} apresenta pontos de atenção em ${
            hardest.map((h) => h.subjectName).join(', ') || 'organização de entregas'
          }${
            activeCalls.length > 0
              ? ` e possui ${activeCalls.length} chamado(s) ativo(s) registrados por professores (total de ${totalNeg} pontos negativos)`
              : ''
          }. Recomenda-se acompanhamento pedagógico próximo e alinhamento com o responsável.`
        : `${student.name} mantém desempenho estável nas disciplinas matriculadas, sem chamados disciplinares ativos no momento.`,
    estimatedStudyFocus:
      hardest[0]?.subjectName
        ? `Prioridade: ${hardest[0].subjectName} (${hardest[0].averageGrade.toFixed(1)}/10)`
        : 'Manutenção de ritmo e revisão contínua',
    strengths:
      strongest.length > 0
        ? strongest.map((s) => ({
            topic: s.subjectName,
            description: `Desempenho consistente com média estimada de ${s.averageGrade.toFixed(1)} / 10.`,
            evidence:
              s.pendingActivities === 0
                ? 'Sem pendências registradas'
                : `${s.pendingActivities} pendência(s) recente(s)`,
          }))
        : [
            {
              topic: 'Participação Geral',
              description: 'Frequência regular nas avaliações da turma.',
              evidence: 'Histórico institucional ativo',
            },
          ],
    focusAreas:
      hardest.length > 0
        ? hardest.map((h) => ({
            topic: h.subjectName,
            description: `Média atual de ${h.averageGrade.toFixed(1)} / 10 com ${h.pendingActivities} atividade(s) pendente(s).`,
            recommendedAction:
              'Agendar plantão de dúvidas semanal e revisar listas anteriores com o professor.',
          }))
        : [
            {
              topic: 'Rotina de Estudos',
              description: 'Consolidar entregas antecipadas para evitar acúmulo antes das provas.',
              recommendedAction: 'Manter cronograma semanal de revisão.',
            },
          ],
    studyRecommendations: [
      ...(activeCalls.length > 0
        ? [
            `Realizar reunião de alinhamento com o responsável (${student.guardianName || 'Responsável'} — ${student.guardianPhone || 'contato cadastrado'}) sobre os chamados recentes.`,
          ]
        : []),
      ...(hardest[0]
        ? [
            `Dedicar sessões extras de reforço em ${hardest[0].subjectName} com foco nos exercícios práticos.`,
          ]
        : []),
      'Acompanhar semanalmente o cumprimento dos deveres de casa junto à coordenação.',
    ],
  };
}

function getCallCategoryLabel(category: StudentCall['category']): string {
  switch (category) {
    case 'dever_de_casa':
      return 'Dever de Casa';
    case 'comportamento':
      return 'Comportamento';
    case 'desempenho':
      return 'Desempenho';
    default:
      return 'Aviso';
  }
}

function formatCallDate(dateStr: string): string {
  const parsed = dateStr.includes('T')
    ? new Date(dateStr)
    : new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('pt-BR');
}

export default function StudentProfileModal({
  student,
  isOpen,
  onClose,
  subjects,
  classes,
  activities,
  isDarkMode,
}: StudentProfileModalProps) {
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const [aiInsight, setAiInsight] = useState<StudentInsightResult | null>(null);
  const [insightSource, setInsightSource] = useState<'gemini' | 'local'>('local');
  const requestIdRef = useRef(0);

  const studentClass = student?.classId
    ? classes.find((c) => c.id === student.classId)
    : undefined;

  const difficultSubjects: StudentSubjectDifficulty[] =
    student?.difficultSubjects || [];

  const calls: StudentCall[] = student?.calls || [];
  const activeCalls = calls.filter((c) => c.status === 'ativo');
  const negativePoints = student?.negativePoints ?? 0;

  const loadStudentInsights = async (
    targetStudent: SchoolMember,
    forceRefresh: boolean = false,
  ) => {
    const reqId = ++requestIdRef.current;
    setIsLoadingAI(true);
    try {
      let res = await getStudentInsightsWithAI({
        studentId: targetStudent.id,
        forceRefresh,
      });

      if (!res.data) {
        const studentSubjectIds = subjects
          .filter(
            (s) =>
              s.studentIds.includes(targetStudent.id) ||
              targetStudent.subjectIds?.includes(s.id),
          )
          .map((s) => s.id);

        const relatedActivities = activities.filter(
          (a) =>
            (!a.subjectId || studentSubjectIds.includes(a.subjectId)) &&
            Array.isArray(a.questions) &&
            a.questions.length > 0,
        );

        if (relatedActivities.length > 0) {
          res = await getStudentInsightsWithAI({
            studentName: targetStudent.name,
            evaluations: relatedActivities.slice(0, 5).map((a) => ({
              title: a.title,
              subject: a.subject,
              questions: a.questions,
              answers: Object.fromEntries(
                a.questions.map((q) => [
                  q.id,
                  q.correctAnswer ?? 'Resposta registrada',
                ]),
              ),
            })),
            forceRefresh,
          });
        }
      }

      if (reqId !== requestIdRef.current) return;

      if (res.data) {
        setAiInsight(res.data);
        setInsightSource('gemini');
      } else {
        setAiInsight(
          buildFallbackInsight(
            targetStudent,
            targetStudent.difficultSubjects || [],
            targetStudent.calls || [],
          ),
        );
        setInsightSource('local');
      }
    } catch {
      if (reqId !== requestIdRef.current) return;
      setAiInsight(
        buildFallbackInsight(
          targetStudent,
          targetStudent.difficultSubjects || [],
          targetStudent.calls || [],
        ),
      );
      setInsightSource('local');
    } finally {
      if (reqId === requestIdRef.current) {
        setIsLoadingAI(false);
      }
    }
  };

  useEffect(() => {
    if (!isOpen || !student) {
      requestIdRef.current += 1;
      setAiInsight(null);
      setIsLoadingProfile(false);
      setIsLoadingAI(false);
      return;
    }

    let active = true;
    setIsLoadingProfile(true);
    setAiInsight(null);

    const timer = window.setTimeout(() => {
      if (!active) return;
      setIsLoadingProfile(false);
      loadStudentInsights(student, false);
    }, 180);

    return () => {
      active = false;
      requestIdRef.current += 1;
      window.clearTimeout(timer);
    };
  }, [isOpen, student?.id]);

  return (
    <AnimatePresence>
      {isOpen && student && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        />

        <motion.div
          initial={{ scale: 0.96, opacity: 0, y: 12 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.96, opacity: 0, y: 12 }}
          className={`relative z-10 w-full max-w-4xl max-h-[90vh] overflow-y-auto custom-scrollbar rounded-2xl border p-6 md:p-8 shadow-2xl ${
            isDarkMode
              ? 'bg-zinc-900/95 border-white/10 text-white'
              : 'bg-white border-zinc-200 text-zinc-900'
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            className={`absolute top-6 right-6 p-2 rounded-xl transition-colors cursor-pointer ${
              isDarkMode
                ? 'text-zinc-400 hover:text-white hover:bg-white/5'
                : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100'
            }`}
          >
            <X size={20} />
          </button>

          {/* Cabeçalho do Perfil */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-[var(--border)] pr-10">
            <div className="w-16 h-16 rounded-2xl bg-orange-500/15 text-orange-500 flex items-center justify-center text-2xl font-extrabold font-display shrink-0">
              {student.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-2xl md:text-3xl font-extrabold font-display truncate">
                  {student.name}
                </h2>
                <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-orange-500/10 text-orange-500 border border-orange-500/20">
                  {student.ra || 'RA-N/D'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-muted)] font-medium mt-1.5">
                <span className="flex items-center gap-1.5">
                  <Mail size={13} className="text-orange-500" />
                  {student.email}
                </span>
                {studentClass && (
                  <span className="flex items-center gap-1.5">
                    <GraduationCap size={13} className="text-orange-500" />
                    {studentClass.name} ({studentClass.shift})
                  </span>
                )}
              </div>
            </div>
          </div>

          {isLoadingProfile ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-[var(--text-muted)]">
              <Loader2 size={28} className="animate-spin text-orange-500" />
              <p className="text-xs font-bold">
                Carregando perfil completo do aluno...
              </p>
            </div>
          ) : (
            <div className="space-y-6 pt-6">
              {/* Bloco 1: Dados Cadastrais, Responsável e Indicadores */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div
                  className={`p-4 rounded-2xl border space-y-1.5 ${
                    isDarkMode
                      ? 'bg-white/[0.03] border-white/10'
                      : 'bg-slate-50 border-zinc-200'
                  }`}
                >
                  <span className="text-xs font-extrabold text-[var(--text-muted)] flex items-center gap-1.5">
                    <Hash size={12} className="text-orange-500" />
                    Registro Acadêmico (RA)
                  </span>
                  <p className="text-base font-extrabold">{student.ra || '—'}</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Turma: {studentClass?.name || 'Sem turma vinculada'}
                  </p>
                </div>

                <div
                  className={`p-4 rounded-2xl border space-y-1.5 ${
                    isDarkMode
                      ? 'bg-white/[0.03] border-white/10'
                      : 'bg-slate-50 border-zinc-200'
                  }`}
                >
                  <span className="text-xs font-extrabold text-[var(--text-muted)] flex items-center gap-1.5">
                    <Phone size={12} className="text-orange-500" />
                    Contato do Responsável
                  </span>
                  <p className="text-sm font-extrabold truncate">
                    {student.guardianName || 'Responsável não informado'}
                  </p>
                  <p className="text-xs font-bold text-orange-500">
                    {student.guardianPhone || 'Telefone não cadastrado'}
                  </p>
                </div>

                <div
                  className={`p-4 rounded-2xl border space-y-1.5 ${
                    negativePoints > 0 || activeCalls.length > 0
                      ? 'bg-red-500/10 border-red-500/20'
                      : isDarkMode
                        ? 'bg-emerald-500/10 border-emerald-500/20'
                        : 'bg-emerald-50 border-emerald-200'
                  }`}
                >
                  <span className="text-xs font-extrabold text-[var(--text-muted)] flex items-center gap-1.5">
                    <ShieldAlert
                      size={12}
                      className={
                        negativePoints > 0 || activeCalls.length > 0
                          ? 'text-red-500'
                          : 'text-emerald-500'
                      }
                    />
                    Pontuação & Chamados
                  </span>
                  <div className="flex items-baseline gap-4">
                    <div>
                      <span
                        className={`text-xl font-black ${
                          negativePoints > 0 ? 'text-red-500' : 'text-emerald-500'
                        }`}
                      >
                        -{negativePoints}
                      </span>
                      <span className="text-xs font-bold text-[var(--text-muted)] ml-1">
                        pts neg.
                      </span>
                    </div>
                    <div>
                      <span
                        className={`text-xl font-black ${
                          activeCalls.length > 0 ? 'text-amber-500' : 'text-emerald-500'
                        }`}
                      >
                        {activeCalls.length}
                      </span>
                      <span className="text-xs font-bold text-[var(--text-muted)] ml-1">
                        chamados ativos
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bloco 2: Matérias com Mais Dificuldades & Chamados Realizados pelo Professor */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Matérias com Dificuldades */}
                <div
                  className={`p-5 rounded-3xl border space-y-4 ${
                    isDarkMode
                      ? 'bg-white/[0.03] border-white/10'
                      : 'bg-slate-50/70 border-zinc-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold flex items-center gap-2">
                      <BookOpen size={16} className="text-orange-500" />
                      Matérias com Mais Dificuldades
                    </h3>
                    <span className="text-xs font-bold text-[var(--text-muted)]">
                      {difficultSubjects.length} disciplinas
                    </span>
                  </div>

                  {difficultSubjects.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] py-4">
                      Nenhuma disciplina vinculada ao aluno até o momento.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {difficultSubjects.map((sub, i) => {
                        const pct = Math.min(100, Math.round((sub.averageGrade / 10) * 100));
                        const badgeColor =
                          sub.level === 'Alta Dificuldade'
                            ? 'bg-red-500/10 text-red-500 border-red-500/20'
                            : sub.level === 'Atenção'
                              ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                              : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
                        const barColor =
                          sub.level === 'Alta Dificuldade'
                            ? 'bg-red-500'
                            : sub.level === 'Atenção'
                              ? 'bg-amber-500'
                              : 'bg-emerald-500';
                        return (
                          <div
                            key={sub.subjectId || i}
                            className={`p-3.5 rounded-2xl border space-y-2 ${
                              isDarkMode
                                ? 'bg-black/25 border-white/5'
                                : 'bg-white border-zinc-200'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-xs font-extrabold">{sub.subjectName}</p>
                                <p className="text-xs text-[var(--text-muted)] font-medium mt-0.5">
                                  {sub.subjectCode ? `${sub.subjectCode} • ` : ''}
                                  Média: {sub.averageGrade.toFixed(1)}/10 •{' '}
                                  {sub.pendingActivities} pendência(s)
                                </p>
                              </div>
                              <span
                                className={`text-xs font-extrabold px-2 py-0.5 rounded-full border shrink-0 ${badgeColor}`}
                              >
                                {sub.level}
                              </span>
                            </div>
                            <div
                              className={`h-1.5 w-full rounded-full overflow-hidden ${
                                isDarkMode ? 'bg-zinc-800' : 'bg-slate-200'
                              }`}
                            >
                              <div
                                className={`h-full rounded-full ${barColor}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Avisos / Chamados Realizados pelo Professor */}
                <div
                  className={`p-5 rounded-3xl border space-y-4 ${
                    isDarkMode
                      ? 'bg-white/[0.03] border-white/10'
                      : 'bg-slate-50/70 border-zinc-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold flex items-center gap-2">
                      <ClipboardList size={16} className="text-red-500" />
                      Avisos e Chamados do Professor
                    </h3>
                    <span className="text-xs font-bold text-[var(--text-muted)]">
                      {calls.length} registro(s)
                    </span>
                  </div>

                  {calls.length === 0 ? (
                    <div
                      className={`p-5 rounded-2xl border border-dashed text-center space-y-1.5 ${
                        isDarkMode ? 'border-white/10' : 'border-zinc-200 bg-white'
                      }`}
                    >
                      <CheckCircle2 size={24} className="mx-auto text-emerald-500" />
                      <p className="text-xs font-bold">Nenhum chamado registrado</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        O aluno não possui avisos de professores no histórico.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-72 overflow-y-auto custom-scrollbar pr-1">
                      {calls.map((call) => (
                        <div
                          key={call.id}
                          className={`p-3.5 rounded-2xl border space-y-1.5 ${
                            isDarkMode
                              ? 'bg-black/25 border-white/5'
                              : 'bg-white border-zinc-200'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-500 border border-orange-500/20">
                              {getCallCategoryLabel(call.category)}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-extrabold text-red-500">
                                -{call.negativePoints} pts
                              </span>
                              <span
                                className={`text-xs font-extrabold px-2 py-0.5 rounded-full ${
                                  call.status === 'ativo'
                                    ? 'bg-red-500/15 text-red-500'
                                    : 'bg-emerald-500/15 text-emerald-500'
                                }`}
                              >
                                {call.status === 'ativo' ? 'Ativo' : 'Resolvido'}
                              </span>
                            </div>
                          </div>
                          <p className="text-xs font-extrabold">{call.title}</p>
                          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                            {call.description}
                          </p>
                          <p className="text-xs text-[var(--text-muted)] font-semibold pt-1">
                            {call.teacherName} • {call.subjectName} •{' '}
                            {formatCallDate(call.date)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Bloco 3: Insights Feitos pela IA (carregado somente ao abrir) */}
              <div
                className={`p-6 rounded-3xl border space-y-4 ${
                  isDarkMode
                    ? 'bg-orange-600/10 border-orange-500/20'
                    : 'bg-orange-50/50 border-orange-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2.5 rounded-xl bg-orange-500/15 text-orange-500">
                      <Sparkles size={18} />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold">
                        Insights Pedagógicos da IA
                      </h3>
                      <p className="text-xs text-[var(--text-muted)]">
                        {insightSource === 'gemini'
                          ? 'Análise gerada via Gemini AI com base nas entregas do aluno.'
                          : 'Síntese inteligente gerada a partir das notas, pendências e chamados do aluno.'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isLoadingAI}
                    onClick={() => loadStudentInsights(student, true)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 ${
                      isDarkMode
                        ? 'bg-white/5 border-white/10 hover:border-orange-500/40 text-zinc-200'
                        : 'bg-white border-zinc-200 hover:border-orange-500/40 text-zinc-700'
                    }`}
                  >
                    <RefreshCw size={13} className={isLoadingAI ? 'animate-spin' : ''} />
                    Atualizar Insights
                  </button>
                </div>

                {isLoadingAI || !aiInsight ? (
                  <div className="py-8 flex items-center justify-center gap-2.5 text-xs font-bold text-orange-500">
                    <Loader2 size={18} className="animate-spin" />
                    <span>Colhendo insights da IA para {student.name}...</span>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-xs md:text-sm leading-relaxed font-medium">
                      {aiInsight.overallSummary}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div
                        className={`p-4 rounded-2xl border space-y-2 ${
                          isDarkMode
                            ? 'bg-black/25 border-white/5'
                            : 'bg-white border-zinc-200'
                        }`}
                      >
                        <h4 className="text-xs font-extrabold text-emerald-500 flex items-center gap-1.5">
                          <ThumbsUp size={14} /> Pontos Fortes
                        </h4>
                        <ul className="space-y-1.5">
                          {aiInsight.strengths.map((s, idx) => (
                            <li
                              key={idx}
                              className="text-xs text-[var(--text-muted)] leading-relaxed"
                            >
                              <strong className="text-[var(--text-main)]">{s.topic}:</strong>{' '}
                              {s.description}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div
                        className={`p-4 rounded-2xl border space-y-2 ${
                          isDarkMode
                            ? 'bg-black/25 border-white/5'
                            : 'bg-white border-zinc-200'
                        }`}
                      >
                        <h4 className="text-xs font-extrabold text-amber-500 flex items-center gap-1.5">
                          <AlertCircle size={14} /> Pontos de Atenção e Foco
                        </h4>
                        <ul className="space-y-1.5">
                          {aiInsight.focusAreas.map((f, idx) => (
                            <li
                              key={idx}
                              className="text-xs text-[var(--text-muted)] leading-relaxed"
                            >
                              <strong className="text-[var(--text-main)]">{f.topic}:</strong>{' '}
                              {f.description}{' '}
                              <span className="text-orange-500 font-semibold">
                                ({f.recommendedAction})
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {aiInsight.studyRecommendations.length > 0 && (
                      <div
                        className={`p-4 rounded-2xl border space-y-1.5 ${
                          isDarkMode
                            ? 'bg-black/25 border-white/5'
                            : 'bg-white border-zinc-200'
                        }`}
                      >
                        <h4 className="text-xs font-extrabold text-orange-500 flex items-center gap-1.5">
                          <AlertTriangle size={14} /> Recomendações de Acompanhamento
                        </h4>
                        <ul className="list-disc list-inside text-xs text-[var(--text-muted)] space-y-1">
                          {aiInsight.studyRecommendations.map((rec, idx) => (
                            <li key={idx}>{rec}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </motion.div>
      </div>
      )}
    </AnimatePresence>
  );
}
