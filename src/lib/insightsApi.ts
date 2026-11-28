import { Question } from '../types';
import { supabase } from './supabase';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

// Sem VITE_API_URL, a API NestJS só existe no computador de quem desenvolve.
// No site publicado, nem tentamos o localhost: evita erro de rede e o pedido
// de permissão de "rede local" que o navegador mostra ao visitante.
const NEST_API_AVAILABLE =
  Boolean(import.meta.env.VITE_API_URL) ||
  (typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname));

const NEST_API_OFFLINE_MSG = 'O servidor da análise com IA não está ligado';

// ==========================================
// TIPOS DE RESPOSTA DA API NESTJS + GEMINI
// ==========================================

export interface HealthCheckResult {
  status: string;
  service: string;
  gemini: {
    configured: boolean;
    model: string;
  };
  supabase: {
    configured: boolean;
  };
}

export interface QuestionInsight {
  questionId: string;
  isCorrectOrAdequate: boolean;
  suggestedScore: number;
  pedagogicalFeedback: string;
  conceptGap: string;
}

export interface SubmissionInsightResult {
  overallSummary: string;
  suggestedTotalScore: number;
  strengths: string[];
  improvements: string[];
  questionAnalyses: QuestionInsight[];
}

export interface StudentInsightResult {
  overallSummary: string;
  estimatedStudyFocus: string;
  strengths: Array<{
    topic: string;
    description: string;
    evidence: string;
  }>;
  focusAreas: Array<{
    topic: string;
    description: string;
    recommendedAction: string;
  }>;
  studyRecommendations: string[];
}

export interface ClassInsightResult {
  highEngagementTopics: Array<{
    topic: string;
    completionRatePct: number;
    observation: string;
  }>;
  highDifficultyTopics: Array<{
    topic: string;
    averageScoreOn10: number;
    mainErrorPattern: string;
  }>;
  teachingRecommendations: Array<{
    category: string;
    title: string;
    description: string;
  }>;
  studentsAtRisk: Array<{
    studentId: string;
    studentName: string;
    riskLevel: string;
    reason: string;
    suggestedIntervention: string;
  }>;
}

export interface StoredInsightRecord<T = unknown> {
  id: string;
  targetType: 'submission' | 'student' | 'class';
  targetId: string;
  subjectId?: string | null;
  model: string;
  payload: T;
  createdAt: string;
}

// ==========================================
// PAYLOADS SUPORTADOS (DIRETO OU POR ID)
// ==========================================

export type AnalyzeSubmissionPayload =
  | {
      submissionId: string;
      kind: 'activity' | 'exam';
      forceRefresh?: boolean;
    }
  | {
      activityTitle?: string;
      subjectName?: string;
      studentName?: string;
      questions: Question[];
      answers: Record<string, any>;
      forceRefresh?: boolean;
    };

export type StudentInsightsPayload =
  | {
      studentId: string;
      subjectId?: string;
      forceRefresh?: boolean;
    }
  | {
      studentName?: string;
      evaluations: Array<{
        title: string;
        subject?: string;
        questions: Question[];
        answers: Record<string, any>;
      }>;
      forceRefresh?: boolean;
    };

export type ClassInsightsPayload =
  | {
      subjectId: string;
      forceRefresh?: boolean;
    }
  | {
      subjectName?: string;
      evaluations: Array<{
        title: string;
        studentId?: string;
        studentName?: string;
        questions: Question[];
        answers: Record<string, any>;
      }>;
      forceRefresh?: boolean;
    };

export interface InsightsApiResponse<T> {
  data: T | null;
  error: string | null;
}

async function resolveAccessToken(explicitToken?: string): Promise<string | undefined> {
  if (explicitToken) return explicitToken;
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token;
  } catch {
    return undefined;
  }
}

async function requestInsightsApi<T>(
  path: string,
  options: RequestInit = {},
  accessToken?: string,
): Promise<InsightsApiResponse<T>> {
  if (!NEST_API_AVAILABLE) return { data: null, error: NEST_API_OFFLINE_MSG };
  try {
    const token = await resolveAccessToken(accessToken);
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> | undefined),
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });

    const json = await response.json().catch(() => null);

    if (!response.ok) {
      const msg = Array.isArray(json?.message)
        ? json.message.join(', ')
        : json?.message || `Erro ${response.status} na API NestJS`;
      return { data: null, error: msg };
    }

    const unwrapped = (json && 'data' in json ? json.data : json) as T;
    return { data: unwrapped, error: null };
  } catch (err: any) {
    return {
      data: null,
      error:
        err instanceof TypeError || !err?.message
          ? NEST_API_OFFLINE_MSG
          : err.message,
    };
  }
}

export function checkInsightsApiHealth(): Promise<
  InsightsApiResponse<HealthCheckResult>
> {
  return requestInsightsApi<HealthCheckResult>('/health', { method: 'GET' });
}

export function analyzeSubmissionWithAI(
  payload: AnalyzeSubmissionPayload,
  accessToken?: string,
): Promise<InsightsApiResponse<SubmissionInsightResult>> {
  return requestInsightsApi<SubmissionInsightResult>(
    '/insights/submission',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    accessToken,
  );
}

export function getStudentInsightsWithAI(
  payload: StudentInsightsPayload,
  accessToken?: string,
): Promise<InsightsApiResponse<StudentInsightResult>> {
  return requestInsightsApi<StudentInsightResult>(
    '/insights/student',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    accessToken,
  );
}

export function getClassInsightsWithAI(
  payload: ClassInsightsPayload,
  accessToken?: string,
): Promise<InsightsApiResponse<ClassInsightResult>> {
  return requestInsightsApi<ClassInsightResult>(
    '/insights/class',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    accessToken,
  );
}

export function listStoredInsights(
  params?: { targetType?: 'submission' | 'student' | 'class'; targetId?: string },
  accessToken?: string,
): Promise<InsightsApiResponse<StoredInsightRecord[]>> {
  const query = new URLSearchParams();
  if (params?.targetType) query.set('targetType', params.targetType);
  if (params?.targetId) query.set('targetId', params.targetId);
  const qs = query.toString();
  return requestInsightsApi<StoredInsightRecord[]>(
    `/insights${qs ? `?${qs}` : ''}`,
    { method: 'GET' },
    accessToken,
  );
}

export function deleteStoredInsight(
  id: string,
  accessToken?: string,
): Promise<InsightsApiResponse<{ deleted: boolean; id: string }>> {
  return requestInsightsApi<{ deleted: boolean; id: string }>(
    `/insights/${id}`,
    { method: 'DELETE' },
    accessToken,
  );
}

export function submitEvaluationViaBackend(
  evaluationId: string,
  payload: { studentId: string; answers: Record<string, any>; kind?: 'activity' | 'exam' },
  accessToken?: string,
) {
  return requestInsightsApi(
    `/activities/${evaluationId}/submit`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    accessToken,
  );
}

export function gradeSubmissionViaBackend(
  submissionId: string,
  payload: {
    kind: 'activity' | 'exam';
    questionScores?: Record<string, number>;
    questionFeedback?: Record<string, string>;
    teacherFeedback?: string;
  },
  accessToken?: string,
) {
  return requestInsightsApi(
    `/activities/submissions/${submissionId}/grade`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
    accessToken,
  );
}

export function fetchStudentOverviewViaBackend(
  studentId: string,
  accessToken?: string,
) {
  return requestInsightsApi(`/students/${studentId}/overview`, { method: 'GET' }, accessToken);
}

export function fetchTeacherDashboardViaBackend(
  teacherId: string,
  accessToken?: string,
) {
  return requestInsightsApi(`/teachers/${teacherId}/dashboard`, { method: 'GET' }, accessToken);
}

export interface GenerateQuestionsRequest {
  kind: 'activity' | 'exam';
  subjectName: string;
  targetName?: string;
  topics: string[];
  difficulty: string;
  count: number;
  includePad?: boolean;
}

export interface GeneratedQuestionItem {
  type: 'multiple_choice' | 'true_false' | 'essay' | 'pad';
  text: string;
  options?: string[];
  correctAnswer?: string[];
}

export interface GenerateQuestionsResponse {
  questions: GeneratedQuestionItem[];
  model?: string;
}

/**
 * Gera questões usando o Gemini AI.
 * Tenta primeiro a API NestJS (/api/insights/generate-questions) e, se indisponível,
 * tenta a Vercel Serverless Function (/api/generate-questions) no mesmo domínio.
 */
export async function generateQuestionsWithAI(
  payload: GenerateQuestionsRequest,
  accessToken?: string,
): Promise<InsightsApiResponse<GenerateQuestionsResponse>> {
  const nestResult = await requestInsightsApi<GenerateQuestionsResponse>(
    '/insights/generate-questions',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    accessToken,
  );

  if (nestResult.data && Array.isArray(nestResult.data.questions) && nestResult.data.questions.length > 0) {
    return nestResult;
  }

  try {
    const response = await fetch('/api/generate-questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const json = await response.json().catch(() => null);
    if (!response.ok) {
      return {
        data: null,
        error: json?.message || nestResult.error || `Erro ${response.status} ao gerar questões com Gemini.`,
      };
    }

    const unwrapped = (json && 'data' in json ? json.data : json) as GenerateQuestionsResponse;
    if (unwrapped && Array.isArray(unwrapped.questions) && unwrapped.questions.length > 0) {
      return { data: unwrapped, error: null };
    }

    return { data: null, error: 'Nenhuma questão retornada pelo Gemini.' };
  } catch (err: any) {
    return {
      data: null,
      error: nestResult.error || err?.message || 'Não foi possível conectar à API do Gemini.',
    };
  }
}
