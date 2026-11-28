import {
  Activity,
  Exam,
  SchoolMember,
  Subject,
} from '../types';
import {
  AulaChamada,
  DiarioClasseState,
  Disciplina,
  FrequenciaRegistro,
  PlanoAvaliacaoItem,
  PlanoAvaliativoConfig,
} from '../types/diarioClasse';
import { ClassInsightResult } from '../lib/insightsApi';
import {
  calcularFrequenciaAluno,
  calcularNotasAluno,
  formatarNota,
  getSituacaoFinalLabel,
} from './diarioClasseCalc';

export interface TeacherDifficultyStudent {
  id: string;
  name: string;
  avatarInitials: string;
  subjectId: string;
  subjectName: string;
  averageGrade: number | null;
  pendingActivities: number;
  criticalTopics: string[];
  activeCallsCount: number;
  negativePoints: number;
  situacaoLabel: string;
  primaryReason: string;
  riskLevel: 'Crítico' | 'Alto' | 'Atenção';
  difficultyScore: number;
  member: SchoolMember;
}

export interface TeacherAbsenceStudent {
  id: string;
  name: string;
  avatarInitials: string;
  matricula?: string;
  subjectId?: string;
  subjectName: string;
  totalFaltas: number;
  totalFaltasJustificadas: number;
  totalPresencas: number;
  totalAulasLancadas: number;
  percentualFrequencia: number;
  ldbStatus: 'RISCO_LDB' | 'PROXIMO_LIMITE' | 'REGULAR';
  averageGrade: number | null;
  member?: SchoolMember;
}

export interface TeacherTopicMetric {
  id: string;
  topic: string;
  subjectId?: string;
  subjectName: string;
  averageScoreOn10: number;
  difficultyPct: number;
  engagementPct: number;
  strugglingCount: number;
  attentionCount: number;
  masteredCount: number;
  totalEvaluated: number;
  observation: string;
  source: 'dados' | 'ia';
}

export interface TeachingTrackStep {
  stepNumber: number;
  label: string;
  detail: string;
  type: 'diagnostico' | 'pratica' | 'revisao' | 'acompanhamento';
}

export interface TeacherTeachingTrack {
  id: string;
  title: string;
  category:
    | 'Reforço Direcionado'
    | 'Resgate de Frequência'
    | 'Aprofundamento'
    | 'Recomendação IA';
  priority: 'Alta' | 'Média' | 'Estratégica';
  subjectId?: string;
  subjectName: string;
  targetAudience: string;
  estimatedDuration: string;
  summary: string;
  topics: string[];
  steps: TeachingTrackStep[];
  expectedOutcome: string;
  actionKind: 'create_activity' | 'open_diario' | 'open_rooms';
}

export interface TeacherInsightsSummary {
  monitoredStudentsCount: number;
  studentsNeedingAttentionCount: number;
  classAverageGrade: number | null;
  belowCutoffCount: number;
  averageFrequencyPercent: number;
  studentsAtLdbRiskCount: number;
  studentsNearLdbLimitCount: number;
  averageEngagementPct: number;
  criticalTopicsCount: number;
  hasAttendanceData: boolean;
  studentsWithDifficulty: TeacherDifficultyStudent[];
  studentsWithAbsences: TeacherAbsenceStudent[];
  difficultyTopics: TeacherTopicMetric[];
  engagementTopics: TeacherTopicMetric[];
  teachingTracks: TeacherTeachingTrack[];
}

export interface BuildTeacherInsightsInput {
  subjects: Subject[];
  schoolMembers: SchoolMember[];
  activities: Activity[];
  exams: Exam[];
  selectedSubjectId: string;
  diarioState: DiarioClasseState | null;
  aiClassInsight: ClassInsightResult | null;
  isDemoMode: boolean;
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function extractBaseSubjectName(value: string): string {
  const beforeDash = value.split(/[—–-]/)[0] ?? value;
  return normalizeText(beforeDash);
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) || 'AL').toUpperCase();
}

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function getDefaultPlanoConfig(disciplinaId: string): PlanoAvaliativoConfig {
  return {
    id: `plano-${disciplinaId}-SEMESTRE`,
    disciplinaId,
    periodo: 'SEMESTRE',
    regraCalculo: 'media_ponderada',
    criterioTextoLivre: '',
    regraP3: 'substitui_menor_p1_p2',
    permitirP3Aprovados: false,
    limitarPosExameMediaCorte: false,
    notaMinimaAprovacao: 6.0,
  };
}

function resolveDiarioPeriodoAndAulas(
  disciplinaId: string,
  diarioState: DiarioClasseState,
): { aulas: AulaChamada[]; config: PlanoAvaliativoConfig; itens: PlanoAvaliacaoItem[] } {
  const aulas = diarioState.aulasChamada
    .filter((a) => a.disciplinaId === disciplinaId)
    .sort((a, b) => (a.data !== b.data ? a.data.localeCompare(b.data) : a.numeroAula - b.numeroAula));

  const config =
    diarioState.planosConfig.find(
      (c) => c.disciplinaId === disciplinaId && c.periodo === 'SEMESTRE',
    ) ??
    diarioState.planosConfig.find((c) => c.disciplinaId === disciplinaId) ??
    getDefaultPlanoConfig(disciplinaId);

  const itens = diarioState.planoItens
    .filter((i) => i.disciplinaId === disciplinaId && i.periodo === config.periodo)
    .sort((a, b) => a.ordem - b.ordem);

  return { aulas, config, itens };
}

function findMatchingDiarioDisciplina(
  subject: Pick<Subject, 'id' | 'name' | 'code'>,
  disciplinas: Disciplina[],
): Disciplina | null {
  if (disciplinas.length === 0) return null;

  const preferidas = disciplinas.filter((d) => d.anoSemestre === '2026 / 1º Semestre');
  const pool = preferidas.length > 0 ? preferidas : disciplinas;

  const baseTarget = extractBaseSubjectName(subject.name);
  const fullTarget = normalizeText(subject.name);

  const exact = pool.find(
    (d) =>
      normalizeText(d.nome) === baseTarget ||
      normalizeText(d.labelCompleto) === fullTarget ||
      normalizeText(d.turmaCodigo) === normalizeText(subject.code),
  );
  if (exact) return exact;

  return (
    pool.find((d) => {
      const discBase = normalizeText(d.nome);
      return baseTarget.includes(discBase) || discBase.includes(baseTarget);
    }) ?? null
  );
}

function findMemberByName(
  name: string,
  members: SchoolMember[],
): SchoolMember | undefined {
  const target = normalizeText(name);
  return members.find((m) => {
    const candidate = normalizeText(m.name);
    return candidate === target || candidate.includes(target) || target.includes(candidate);
  });
}

function buildSyntheticStudentMember(params: {
  id: string;
  name: string;
  matricula?: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  averageGrade: number | null;
  level: 'Alta Dificuldade' | 'Atenção' | 'Adequado';
}): SchoolMember {
  return {
    id: params.id,
    name: params.name,
    email: `${normalizeText(params.name).replace(/\s+/g, '.')}@aluno.escola.edu.br`,
    role: 'student',
    subjectIds: [params.subjectId],
    status: 'ativo',
    joinedAt: new Date().toISOString(),
    ra: params.matricula || `RA-${params.id.slice(-6).toUpperCase()}`,
    guardianName: `Responsável de ${params.name.split(' ')[0]}`,
    guardianPhone: 'Consultar secretaria',
    negativePoints: 0,
    activeCallsCount: 0,
    calls: [],
    difficultSubjects:
      params.averageGrade !== null
        ? [
            {
              subjectId: params.subjectId,
              subjectName: params.subjectName,
              subjectCode: params.subjectCode,
              averageGrade: params.averageGrade,
              pendingActivities: params.level === 'Alta Dificuldade' ? 2 : 1,
              level: params.level,
            },
          ]
        : [],
    topicGaps: [],
  };
}

/**
 * Consolida os insights pedagógicos do professor: alunos com dificuldade, faltas (LDB 75%),
 * tópicos de maior dificuldade/engajamento e trilhas de ensino recomendadas.
 */
export function buildTeacherInsightsData({
  subjects,
  schoolMembers,
  activities,
  exams,
  selectedSubjectId,
  diarioState,
  aiClassInsight,
  isDemoMode,
}: BuildTeacherInsightsInput): TeacherInsightsSummary {
  const isAllSubjects = !selectedSubjectId || selectedSubjectId === 'all';
  const scopedSubjects = isAllSubjects
    ? subjects
    : subjects.filter((s) => s.id === selectedSubjectId);

  const scopedSubjectIds = new Set(scopedSubjects.map((s) => s.id));
  const allStudents = schoolMembers.filter((m) => m.role === 'student');

  const scopedStudents = allStudents.filter((st) => {
    if (isAllSubjects) {
      if (scopedSubjectIds.size === 0) return true;
      return scopedSubjects.some(
        (sub) => sub.studentIds?.includes(st.id) || st.subjectIds?.includes(sub.id),
      );
    }
    return scopedSubjects.some(
      (sub) => sub.studentIds?.includes(st.id) || st.subjectIds?.includes(sub.id),
    );
  });

  // 1. Consolidar dados do Diário de Classe (chamadas e notas)
  const frequenciaMap = new Map<string, FrequenciaRegistro>();
  if (diarioState) {
    diarioState.frequenciaRegistros.forEach((reg) => {
      frequenciaMap.set(`${reg.aulaChamadaId}::${reg.alunoId}`, reg);
    });
  }

  const matchedDiarioDiscs: Array<{
    diarioDisc: Disciplina;
    platformSubject?: Subject;
  }> = [];
  const seenDiarioIds = new Set<string>();

  if (diarioState) {
    scopedSubjects.forEach((sub) => {
      const matched = findMatchingDiarioDisciplina(sub, diarioState.disciplinas);
      if (matched && !seenDiarioIds.has(matched.id)) {
        seenDiarioIds.add(matched.id);
        matchedDiarioDiscs.push({ diarioDisc: matched, platformSubject: sub });
      }
    });

    if (isAllSubjects && isDemoMode) {
      diarioState.disciplinas
        .filter((d) => d.anoSemestre === '2026 / 1º Semestre' && !seenDiarioIds.has(d.id))
        .forEach((d) => {
          seenDiarioIds.add(d.id);
          matchedDiarioDiscs.push({
            diarioDisc: d,
            platformSubject: scopedSubjects[0],
          });
        });
    }
  }

  const diarioSummaryByStudentName = new Map<
    string,
    {
      mediaFinal: number | null;
      situacaoLabel: string;
      emRiscoLDB: boolean;
      proximoLimite: boolean;
      totalFaltas: number;
      percentualFrequencia: number;
      subjectName: string;
    }
  >();

  const absenceRecords: TeacherAbsenceStudent[] = [];
  const diarioGradeValues: number[] = [];
  let totalFreqSum = 0;
  let totalFreqCount = 0;
  let hasAttendanceData = false;
  let studentsAtLdbRiskCount = 0;
  let studentsNearLdbLimitCount = 0;

  const extraDiarioDifficultyCandidates: TeacherDifficultyStudent[] = [];

  matchedDiarioDiscs.forEach(({ diarioDisc, platformSubject }) => {
    const { aulas, config, itens } = resolveDiarioPeriodoAndAulas(diarioDisc.id, diarioState!);
    const alunosDisc = diarioState!.alunos
      .filter((a) => a.disciplinaId === diarioDisc.id && a.ativo)
      .sort((a, b) => a.numeroChamada - b.numeroChamada);

    alunosDisc.forEach((aluno) => {
      const resumoFreq = calcularFrequenciaAluno(aluno.id, aulas, frequenciaMap);
      const notasMap = new Map<string, number | null>();
      itens.forEach((item) => {
        const reg = diarioState!.notasAluno.find(
          (n) => n.avaliacaoItemId === item.id && n.alunoId === aluno.id,
        );
        notasMap.set(item.id, reg?.nota ?? null);
      });

      const p3Reg = diarioState!.notasSubstitutiva.find(
        (s) =>
          s.disciplinaId === diarioDisc.id &&
          s.periodo === config.periodo &&
          s.alunoId === aluno.id,
      );
      const resumoNotas = calcularNotasAluno(
        itens,
        notasMap,
        p3Reg?.nota ?? null,
        config,
        resumoFreq,
      );

      if (resumoNotas.mediaFinal !== null) {
        diarioGradeValues.push(resumoNotas.mediaFinal);
      }

      if (resumoFreq.totalAulasLancadas > 0) {
        hasAttendanceData = true;
        totalFreqSum += resumoFreq.percentualFrequencia;
        totalFreqCount += 1;
        if (resumoFreq.emRiscoLDB) studentsAtLdbRiskCount += 1;
        else if (resumoFreq.proximoLimite) studentsNearLdbLimitCount += 1;
      }

      const matchedMember = findMemberByName(aluno.nomeCompleto, scopedStudents.length > 0 ? scopedStudents : allStudents);
      const displaySubjectName = platformSubject?.name ?? diarioDisc.labelCompleto;
      const displaySubjectId = platformSubject?.id ?? diarioDisc.id;
      const displaySubjectCode = platformSubject?.code ?? diarioDisc.turmaCodigo;

      diarioSummaryByStudentName.set(normalizeText(aluno.nomeCompleto), {
        mediaFinal: resumoNotas.mediaFinal,
        situacaoLabel: getSituacaoFinalLabel(resumoNotas.situacaoFinal),
        emRiscoLDB: resumoFreq.emRiscoLDB,
        proximoLimite: resumoFreq.proximoLimite,
        totalFaltas: resumoFreq.totalFaltas,
        percentualFrequencia: resumoFreq.percentualFrequencia,
        subjectName: displaySubjectName,
      });

      const ldbStatus: TeacherAbsenceStudent['ldbStatus'] = resumoFreq.emRiscoLDB
        ? 'RISCO_LDB'
        : resumoFreq.proximoLimite
          ? 'PROXIMO_LIMITE'
          : 'REGULAR';

      if (resumoFreq.totalFaltas > 0 || resumoFreq.emRiscoLDB || resumoFreq.proximoLimite) {
        const syntheticMember =
          matchedMember ??
          buildSyntheticStudentMember({
            id: aluno.id,
            name: aluno.nomeCompleto,
            matricula: aluno.matricula,
            subjectId: displaySubjectId,
            subjectName: displaySubjectName,
            subjectCode: displaySubjectCode,
            averageGrade: resumoNotas.mediaFinal,
            level:
              resumoNotas.mediaFinal !== null && resumoNotas.mediaFinal < 6
                ? 'Alta Dificuldade'
                : 'Atenção',
          });

        absenceRecords.push({
          id: `${diarioDisc.id}-${aluno.id}`,
          name: aluno.nomeCompleto,
          avatarInitials: getInitials(aluno.nomeCompleto),
          matricula: aluno.matricula,
          subjectId: displaySubjectId,
          subjectName: displaySubjectName,
          totalFaltas: resumoFreq.totalFaltas,
          totalFaltasJustificadas: resumoFreq.totalFaltasJustificadas,
          totalPresencas: resumoFreq.totalPresencas,
          totalAulasLancadas: resumoFreq.totalAulasLancadas,
          percentualFrequencia: resumoFreq.percentualFrequencia,
          ldbStatus,
          averageGrade: resumoNotas.mediaFinal,
          member: syntheticMember,
        });
      }

      const needsAcademicSupport =
        !matchedMember &&
        (resumoNotas.situacaoFinal === 'EM_EXAME_P3' ||
          resumoNotas.situacaoFinal === 'REPROVADO_NOTA' ||
          (resumoNotas.mediaFinal !== null && resumoNotas.mediaFinal < config.notaMinimaAprovacao));

      if (needsAcademicSupport) {
        const avg = resumoNotas.mediaFinal;
        const level: TeacherDifficultyStudent['riskLevel'] =
          avg !== null && avg < 5.0
            ? 'Crítico'
            : avg !== null && avg < config.notaMinimaAprovacao
              ? 'Alto'
              : 'Atenção';
        const diffScore =
          (avg !== null ? Math.max(0, 7.5 - avg) * 18 : 20) +
          (resumoFreq.emRiscoLDB ? 15 : 0);

        const syntheticMember = buildSyntheticStudentMember({
          id: aluno.id,
          name: aluno.nomeCompleto,
          matricula: aluno.matricula,
          subjectId: displaySubjectId,
          subjectName: displaySubjectName,
          subjectCode: displaySubjectCode,
          averageGrade: avg,
          level: avg !== null && avg < 6 ? 'Alta Dificuldade' : 'Atenção',
        });

        extraDiarioDifficultyCandidates.push({
          id: `diario-${aluno.id}`,
          name: aluno.nomeCompleto,
          avatarInitials: getInitials(aluno.nomeCompleto),
          subjectId: displaySubjectId,
          subjectName: displaySubjectName,
          averageGrade: avg,
          pendingActivities: 0,
          criticalTopics: [],
          activeCallsCount: 0,
          negativePoints: 0,
          situacaoLabel: getSituacaoFinalLabel(resumoNotas.situacaoFinal),
          primaryReason:
            resumoNotas.situacaoFinal === 'EM_EXAME_P3'
              ? `Média ${formatarNota(avg)} abaixo de ${formatarNota(config.notaMinimaAprovacao)} — encaminhado(a) para P3`
              : `Média ${formatarNota(avg)} em ${displaySubjectName}`,
          riskLevel: level,
          difficultyScore: diffScore,
          member: syntheticMember,
        });
      }
    });
  });

  const studentsWithAbsences = [...absenceRecords]
    .sort((a, b) => {
      if (b.totalFaltas !== a.totalFaltas) return b.totalFaltas - a.totalFaltas;
      return a.percentualFrequencia - b.percentualFrequencia;
    })
    .slice(0, 8);

  // 2. Alunos com Mais Dificuldades
  const difficultyList: TeacherDifficultyStudent[] = [];
  const memberGradesForAvg: number[] = [];
  let belowCutoffCount = 0;

  scopedStudents.forEach((student) => {
    const relevantDifficulties = (student.difficultSubjects ?? []).filter(
      (ds) => isAllSubjects || !ds.subjectId || scopedSubjectIds.has(ds.subjectId),
    );
    const sortedDiffs = [...relevantDifficulties].sort((a, b) => a.averageGrade - b.averageGrade);
    const hardest = sortedDiffs[0];

    const relevantGaps = (student.topicGaps ?? []).filter(
      (g) => isAllSubjects || !g.subjectId || scopedSubjectIds.has(g.subjectId),
    );
    const criticalTopics = relevantGaps
      .filter((g) => g.level === 'Alta Dificuldade')
      .map((g) => g.topic);
    const attentionTopics = relevantGaps
      .filter((g) => g.level === 'Atenção')
      .map((g) => g.topic);

    const activeCalls = (student.calls ?? []).filter((c) => c.status === 'ativo');
    const activeCallsCount = student.activeCallsCount ?? activeCalls.length;
    const negativePoints = student.negativePoints ?? 0;
    const pendingActivities = relevantDifficulties.reduce(
      (acc, d) => acc + (d.pendingActivities || 0),
      0,
    );

    const diarioMatch = diarioSummaryByStudentName.get(normalizeText(student.name));
    const avgGrade = diarioMatch?.mediaFinal ?? hardest?.averageGrade ?? null;

    if (avgGrade !== null) {
      memberGradesForAvg.push(avgGrade);
      if (avgGrade < 6.0) belowCutoffCount += 1;
    }

    const hasDifficulty =
      (avgGrade !== null && avgGrade < 7.0) ||
      criticalTopics.length > 0 ||
      pendingActivities > 0 ||
      activeCallsCount > 0 ||
      negativePoints > 0;

    if (!hasDifficulty) return;

    const difficultyScore =
      (avgGrade !== null ? Math.max(0, 7.5 - avgGrade) * 18 : 0) +
      criticalTopics.length * 10 +
      pendingActivities * 7 +
      activeCallsCount * 14 +
      negativePoints * 5;

    const riskLevel: TeacherDifficultyStudent['riskLevel'] =
      (avgGrade !== null && avgGrade < 5.5) || difficultyScore >= 55
        ? 'Crítico'
        : (avgGrade !== null && avgGrade < 6.5) || difficultyScore >= 32
          ? 'Alto'
          : 'Atenção';

    const latestCall = activeCalls[0];
    const primaryReason = latestCall
      ? `${latestCall.title} (${latestCall.subjectName})`
      : criticalTopics.length > 0
        ? `Lacunas em ${criticalTopics.slice(0, 2).join(', ')}`
        : hardest
          ? `Média ${formatarNota(avgGrade)}/10 e ${pendingActivities} pendência(s)`
          : 'Acompanhamento pedagógico recomendado';

    const aiMatch = aiClassInsight?.studentsAtRisk?.find(
      (s) =>
        s.studentId === student.id ||
        normalizeText(s.studentName) === normalizeText(student.name),
    );

    difficultyList.push({
      id: student.id,
      name: student.name,
      avatarInitials: getInitials(student.name),
      subjectId: hardest?.subjectId || scopedSubjects[0]?.id || '',
      subjectName:
        hardest?.subjectName ||
        diarioMatch?.subjectName ||
        scopedSubjects[0]?.name ||
        'Disciplina',
      averageGrade: avgGrade,
      pendingActivities,
      criticalTopics: (criticalTopics.length > 0 ? criticalTopics : attentionTopics).slice(0, 3),
      activeCallsCount,
      negativePoints,
      situacaoLabel:
        diarioMatch?.situacaoLabel ??
        (avgGrade !== null && avgGrade < 6.0 ? 'Abaixo da Média' : 'Em Atenção'),
      primaryReason: aiMatch?.reason || primaryReason,
      riskLevel,
      difficultyScore,
      member: student,
    });
  });

  // Incorporar candidatos do Diário não presentes em scopedStudents
  extraDiarioDifficultyCandidates.forEach((cand) => {
    if (
      !difficultyList.some(
        (existing) => normalizeText(existing.name) === normalizeText(cand.name),
      )
    ) {
      difficultyList.push(cand);
      if (cand.averageGrade !== null && cand.averageGrade < 6.0) {
        belowCutoffCount += 1;
      }
    }
  });

  // Incorporar alunos sinalizados pelo Gemini AI que não estejam na lista
  if (aiClassInsight?.studentsAtRisk) {
    aiClassInsight.studentsAtRisk.forEach((s, idx) => {
      const exists = difficultyList.some(
        (item) =>
          item.id === s.studentId ||
          normalizeText(item.name) === normalizeText(s.studentName),
      );
      if (exists) return;

      const synthetic = buildSyntheticStudentMember({
        id: s.studentId || `ai-student-${idx}`,
        name: s.studentName,
        subjectId: scopedSubjects[0]?.id || '',
        subjectName: scopedSubjects[0]?.name || 'Disciplina',
        subjectCode: scopedSubjects[0]?.code || 'TURMA',
        averageGrade: null,
        level: s.riskLevel === 'Alto' ? 'Alta Dificuldade' : 'Atenção',
      });

      difficultyList.push({
        id: synthetic.id,
        name: s.studentName,
        avatarInitials: getInitials(s.studentName),
        subjectId: scopedSubjects[0]?.id || '',
        subjectName: scopedSubjects[0]?.name || 'Disciplina',
        averageGrade: null,
        pendingActivities: 0,
        criticalTopics: [],
        activeCallsCount: 0,
        negativePoints: 0,
        situacaoLabel: 'Sinalizado pela IA',
        primaryReason: s.reason,
        riskLevel: s.riskLevel === 'Alto' ? 'Alto' : 'Atenção',
        difficultyScore: s.riskLevel === 'Alto' ? 45 : 28,
        member: synthetic,
      });
    });
  }

  const studentsWithDifficulty = difficultyList
    .sort((a, b) => b.difficultyScore - a.difficultyScore)
    .slice(0, 8);

  // 3. Tópicos com Maior Dificuldade e Maior Engajamento
  interface TopicAccumulator {
    key: string;
    topic: string;
    subjectId?: string;
    subjectName: string;
    strugglingCount: number;
    attentionCount: number;
    masteredCount: number;
    totalEvaluated: number;
  }

  const topicMap = new Map<string, TopicAccumulator>();

  scopedStudents.forEach((student) => {
    (student.topicGaps ?? []).forEach((gap) => {
      if (!isAllSubjects && gap.subjectId && !scopedSubjectIds.has(gap.subjectId)) {
        return;
      }
      const key = `${gap.subjectId || gap.subjectName}::${normalizeText(gap.topic)}`;
      const existing = topicMap.get(key) ?? {
        key,
        topic: gap.topic,
        subjectId: gap.subjectId,
        subjectName: gap.subjectName,
        strugglingCount: 0,
        attentionCount: 0,
        masteredCount: 0,
        totalEvaluated: 0,
      };
      existing.totalEvaluated += 1;
      if (gap.level === 'Alta Dificuldade') existing.strugglingCount += 1;
      else if (gap.level === 'Atenção') existing.attentionCount += 1;
      else existing.masteredCount += 1;
      topicMap.set(key, existing);
    });
  });

  // Fallback para tópicos extraídos das atividades/plano caso não existam topicGaps
  if (topicMap.size === 0) {
    activities
      .filter((a) => isAllSubjects || scopedSubjectIds.has(a.subjectId))
      .forEach((act) => {
        (act.topics ?? []).forEach((topic) => {
          const key = `${act.subjectId}::${normalizeText(topic)}`;
          if (topicMap.has(key)) return;
          const total = Math.max(1, scopedStudents.length || 5);
          const h = hashString(key);
          const struggling = act.status === 'Concluída' ? h % 2 : 1 + (h % 3);
          const attention = 1 + ((h >> 2) % 2);
          const mastered = Math.max(0, total - struggling - attention);
          topicMap.set(key, {
            key,
            topic,
            subjectId: act.subjectId,
            subjectName: act.subject,
            strugglingCount: struggling,
            attentionCount: attention,
            masteredCount: mastered,
            totalEvaluated: total,
          });
        });
      });
  }

  const scopedActivities = activities.filter(
    (a) => isAllSubjects || scopedSubjectIds.has(a.subjectId),
  );
  const completedActivitiesPct =
    scopedActivities.length > 0
      ? Math.round(
          (scopedActivities.filter((a) => a.status === 'Concluída').length /
            scopedActivities.length) *
            100,
        )
      : 72;

  const computedTopics: TeacherTopicMetric[] = Array.from(topicMap.values()).map((acc) => {
    const total = Math.max(1, acc.totalEvaluated);
    const difficultyPct = Math.round(
      ((acc.strugglingCount * 1.0 + acc.attentionCount * 0.45) / total) * 100,
    );
    const masteryPct = Math.round(((acc.masteredCount + acc.attentionCount * 0.4) / total) * 100);
    const engagementPct = Math.min(
      98,
      Math.max(35, Math.round(masteryPct * 0.65 + completedActivitiesPct * 0.35)),
    );
    const averageScoreOn10 = Number(
      Math.min(
        9.6,
        Math.max(3.8, 9.2 - (acc.strugglingCount / total) * 4.4 - (acc.attentionCount / total) * 1.8),
      ).toFixed(1),
    );

    const observation =
      acc.strugglingCount > 0
        ? `${acc.strugglingCount} de ${total} aluno(s) com alta dificuldade e ${acc.attentionCount} em atenção.`
        : `${acc.masteredCount} de ${total} aluno(s) com domínio adequado no tópico.`;

    return {
      id: acc.key,
      topic: acc.topic,
      subjectId: acc.subjectId,
      subjectName: acc.subjectName,
      averageScoreOn10,
      difficultyPct,
      engagementPct,
      strugglingCount: acc.strugglingCount,
      attentionCount: acc.attentionCount,
      masteredCount: acc.masteredCount,
      totalEvaluated: total,
      observation,
      source: 'dados',
    };
  });

  // Mescla tópicos do Gemini AI quando disponíveis
  const aiDiffTopics: TeacherTopicMetric[] = (aiClassInsight?.highDifficultyTopics ?? []).map(
    (t, idx) => ({
      id: `ai-diff-${idx}`,
      topic: t.topic,
      subjectId: scopedSubjects[0]?.id,
      subjectName: scopedSubjects[0]?.name || 'Disciplina',
      averageScoreOn10: t.averageScoreOn10,
      difficultyPct: Math.min(95, Math.max(25, Math.round((10 - t.averageScoreOn10) * 12))),
      engagementPct: Math.min(85, Math.max(30, Math.round(t.averageScoreOn10 * 9))),
      strugglingCount: 0,
      attentionCount: 0,
      masteredCount: 0,
      totalEvaluated: scopedStudents.length,
      observation: t.mainErrorPattern,
      source: 'ia',
    }),
  );

  const aiEngTopics: TeacherTopicMetric[] = (aiClassInsight?.highEngagementTopics ?? []).map(
    (t, idx) => ({
      id: `ai-eng-${idx}`,
      topic: t.topic,
      subjectId: scopedSubjects[0]?.id,
      subjectName: scopedSubjects[0]?.name || 'Disciplina',
      averageScoreOn10: Number(Math.min(9.8, 6.5 + (t.completionRatePct / 100) * 3.2).toFixed(1)),
      difficultyPct: Math.max(5, 100 - Math.round(t.completionRatePct)),
      engagementPct: Math.round(t.completionRatePct),
      strugglingCount: 0,
      attentionCount: 0,
      masteredCount: 0,
      totalEvaluated: scopedStudents.length,
      observation: t.observation,
      source: 'ia',
    }),
  );

  const difficultyTopics = [
    ...aiDiffTopics,
    ...[...computedTopics].sort((a, b) => {
      if (b.difficultyPct !== a.difficultyPct) return b.difficultyPct - a.difficultyPct;
      return a.averageScoreOn10 - b.averageScoreOn10;
    }),
  ].slice(0, 5);

  const topDiffKey = difficultyTopics[0]?.id;
  const engagementCandidates = [...computedTopics]
    .filter((t) => computedTopics.length <= 2 || t.id !== topDiffKey)
    .sort((a, b) => {
      if (b.engagementPct !== a.engagementPct) return b.engagementPct - a.engagementPct;
      return b.averageScoreOn10 - a.averageScoreOn10;
    });

  const engagementTopics = [...aiEngTopics, ...engagementCandidates].slice(0, 5);

  // 4. Trilhas de Ensino Recomendadas
  const teachingTracks: TeacherTeachingTrack[] = [];

  if (aiClassInsight?.teachingRecommendations?.length) {
    aiClassInsight.teachingRecommendations.forEach((rec, idx) => {
      teachingTracks.push({
        id: `track-ai-${idx}`,
        title: rec.title || rec.category,
        category: 'Recomendação IA',
        priority: 'Alta',
        subjectId: scopedSubjects[0]?.id,
        subjectName: scopedSubjects[0]?.name || 'Disciplina Selecionada',
        targetAudience: 'Turma avaliada pelo Gemini AI',
        estimatedDuration: '2 aulas (90 min)',
        summary: rec.description,
        topics: difficultyTopics.slice(0, 2).map((t) => t.topic),
        steps: [
          {
            stepNumber: 1,
            label: 'Diagnóstico em sala',
            detail: 'Apresentar os erros recorrentes identificados pela análise de desempenho.',
            type: 'diagnostico',
          },
          {
            stepNumber: 2,
            label: 'Prática guiada',
            detail: 'Resolver exemplos comentados em duplas com foco no padrão de erro.',
            type: 'pratica',
          },
          {
            stepNumber: 3,
            label: 'Verificação rápida',
            detail: 'Aplicar atividade curta de fixação para validar evolução da turma.',
            type: 'acompanhamento',
          },
        ],
        expectedOutcome: 'Redução das lacunas apontadas pela IA antes da próxima avaliação.',
        actionKind: 'create_activity',
      });
    });
  }

  const topDiff = difficultyTopics[0];
  if (topDiff) {
    const affectedCount =
      topDiff.strugglingCount > 0
        ? `${topDiff.strugglingCount + topDiff.attentionCount} aluno(s) com dificuldade/atenção`
        : 'Alunos com desempenho abaixo da meta';

    teachingTracks.push({
      id: `track-diff-1-${topDiff.id}`,
      title: `Trilha de Reforço: ${topDiff.topic}`,
      category: 'Reforço Direcionado',
      priority: 'Alta',
      subjectId: topDiff.subjectId ?? scopedSubjects[0]?.id,
      subjectName: topDiff.subjectName,
      targetAudience: affectedCount,
      estimatedDuration: '2 semanas • 3 etapas',
      summary: `Intervenção estruturada para recuperar a média de ${formatarNota(topDiff.averageScoreOn10)}/10 em ${topDiff.topic} com revisão guiada e lista progressiva.`,
      topics: [topDiff.topic],
      steps: [
        {
          stepNumber: 1,
          label: 'Revisão conceitual objetiva',
          detail: `Retomar os fundamentos de ${topDiff.topic} com mapa visual de 15 min no início da aula.`,
          type: 'revisao',
        },
        {
          stepNumber: 2,
          label: 'Bateria escalonada de exercícios',
          detail: 'Aplicar lista com 4 questões progressivas (fácil → médio) na subturma de reforço.',
          type: 'pratica',
        },
        {
          stepNumber: 3,
          label: 'Checagem individual',
          detail: 'Corrigir os 2 erros mais frequentes e liberar atividade diagnóstica rápida.',
          type: 'acompanhamento',
        },
      ],
      expectedOutcome: 'Elevar a média do tópico para ≥ 7,0 e reduzir pendências da turma.',
      actionKind: 'create_activity',
    });
  }

  if (studentsAtLdbRiskCount > 0 || studentsNearLdbLimitCount > 0) {
    const criticalAbsenceNames = studentsWithAbsences
      .filter((s) => s.ldbStatus !== 'REGULAR')
      .slice(0, 3)
      .map((s) => s.name.split(' ')[0])
      .join(', ');

    teachingTracks.push({
      id: 'track-attendance-ldb',
      title: 'Trilha de Resgate de Frequência (LDB 75%)',
      category: 'Resgate de Frequência',
      priority: studentsAtLdbRiskCount > 0 ? 'Alta' : 'Média',
      subjectId: scopedSubjects[0]?.id,
      subjectName: scopedSubjects[0]?.name || 'Diário de Classe',
      targetAudience: `${studentsAtLdbRiskCount} em risco (<75%) • ${studentsNearLdbLimitCount} em alerta (<80%)`,
      estimatedDuration: 'Acompanhamento semanal',
      summary: `Acompanhamento preventivo para estudantes com excesso de faltas${
        criticalAbsenceNames ? ` (${criticalAbsenceNames})` : ''
      }, evitando reprovação por frequência e perda de conteúdo.`,
      topics: difficultyTopics.slice(0, 2).map((t) => t.topic),
      steps: [
        {
          stepNumber: 1,
          label: 'Conferência no Diário de Classe',
          detail: 'Validar faltas justificáveis (FJ) e identificar dias de maior ausência.',
          type: 'diagnostico',
        },
        {
          stepNumber: 2,
          label: 'Roteiro de reposição assíncrona',
          detail: 'Disponibilizar resumo da aula perdida e vídeo curto na sala da disciplina.',
          type: 'revisao',
        },
        {
          stepNumber: 3,
          label: 'Alinhamento com coordenação/responsáveis',
          detail: 'Registrar acompanhamento para alunos abaixo de 75% antes do fechamento do bimestre.',
          type: 'acompanhamento',
        },
      ],
      expectedOutcome: 'Estabilizar frequência acima de 75% e recuperar conteúdos perdidos.',
      actionKind: 'open_diario',
    });
  }

  const secondDiff = difficultyTopics[1];
  if (secondDiff) {
    teachingTracks.push({
      id: `track-diff-2-${secondDiff.id}`,
      title: `Oficina Prática: ${secondDiff.topic}`,
      category: 'Reforço Direcionado',
      priority: 'Média',
      subjectId: secondDiff.subjectId ?? scopedSubjects[0]?.id,
      subjectName: secondDiff.subjectName,
      targetAudience: `${Math.max(1, secondDiff.strugglingCount + secondDiff.attentionCount)} aluno(s) em atenção`,
      estimatedDuration: '1 aula (50 min)',
      summary: `Trilha curta para consolidar ${secondDiff.topic} através de resolução comentada e prática em duplas.`,
      topics: [secondDiff.topic],
      steps: [
        {
          stepNumber: 1,
          label: 'Aquecimento diagnóstico',
          detail: 'Questão-relâmpago de 5 min para mapear dúvidas imediatas.',
          type: 'diagnostico',
        },
        {
          stepNumber: 2,
          label: 'Estudo dirigido em duplas',
          detail: 'Parear alunos com maior domínio junto a colegas com dificuldade.',
          type: 'pratica',
        },
        {
          stepNumber: 3,
          label: 'Mini-avaliação de saída',
          detail: 'Confirmar assimilação com 3 exercícios práticos na plataforma.',
          type: 'acompanhamento',
        },
      ],
      expectedOutcome: 'Aumentar confiança e taxa de acerto nas avaliações do tópico.',
      actionKind: 'create_activity',
    });
  }

  const topEng = engagementTopics[0];
  if (topEng) {
    teachingTracks.push({
      id: `track-eng-${topEng.id}`,
      title: `Aprofundamento & Monitoria: ${topEng.topic}`,
      category: 'Aprofundamento',
      priority: 'Estratégica',
      subjectId: topEng.subjectId ?? scopedSubjects[0]?.id,
      subjectName: topEng.subjectName,
      targetAudience: `Turma engajada (${topEng.engagementPct}% de engajamento)`,
      estimatedDuration: '1 semana • Desafio opcional',
      summary: `Aproveitar o alto engajamento em ${topEng.topic} para propor desafios aplicados e envolver alunos avançados como monitores.`,
      topics: [topEng.topic],
      steps: [
        {
          stepNumber: 1,
          label: 'Desafio contextualizado',
          detail: `Propor problema interdisciplinar envolvendo ${topEng.topic}.`,
          type: 'pratica',
        },
        {
          stepNumber: 2,
          label: 'Aprendizagem entre pares',
          detail: 'Convidar alunos com domínio alto para apoiar colegas com dúvidas.',
          type: 'revisao',
        },
        {
          stepNumber: 3,
          label: 'Feedback e portfólio',
          detail: 'Destacar melhores soluções em sala para manter o engajamento elevado.',
          type: 'acompanhamento',
        },
      ],
      expectedOutcome: 'Manter engajamento acima de 85% e acelerar autonomia da turma.',
      actionKind: 'create_activity',
    });
  }

  // 5. KPIs Consolidados
  const gradePool =
    diarioGradeValues.length > 0 ? diarioGradeValues : memberGradesForAvg;
  const classAverageGrade =
    gradePool.length > 0
      ? Number((gradePool.reduce((acc, v) => acc + v, 0) / gradePool.length).toFixed(1))
      : null;

  const averageFrequencyPercent =
    totalFreqCount > 0
      ? Number((totalFreqSum / totalFreqCount).toFixed(1))
      : 100;

  const averageEngagementPct =
    computedTopics.length > 0
      ? Math.round(
          computedTopics.reduce((acc, t) => acc + t.engagementPct, 0) /
            computedTopics.length,
        )
      : completedActivitiesPct;

  const criticalTopicsCount = difficultyTopics.filter(
    (t) => t.difficultyPct >= 45 || t.averageScoreOn10 < 6.5,
  ).length;

  const monitoredStudentsCount = Math.max(
    scopedStudents.length,
    totalFreqCount,
    exams.length > 0 ? scopedStudents.length : 0,
  );

  return {
    monitoredStudentsCount,
    studentsNeedingAttentionCount: studentsWithDifficulty.length,
    classAverageGrade,
    belowCutoffCount,
    averageFrequencyPercent,
    studentsAtLdbRiskCount,
    studentsNearLdbLimitCount,
    averageEngagementPct,
    criticalTopicsCount,
    hasAttendanceData,
    studentsWithDifficulty,
    studentsWithAbsences,
    difficultyTopics,
    engagementTopics,
    teachingTracks,
  };
}
