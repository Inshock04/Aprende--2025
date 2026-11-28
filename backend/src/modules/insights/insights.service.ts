import { BadRequestException, Injectable } from '@nestjs/common';
import { createHash } from 'crypto';
import { GeminiService } from '../../integrations/gemini/gemini.service';
import {
  buildClassInsightPrompt,
  buildGenerateQuestionsPrompt,
  buildStudentInsightPrompt,
  buildSubmissionInsightPrompt,
  EvaluationPromptInput,
  PEDAGOGICAL_SYSTEM_INSTRUCTION,
} from '../../integrations/gemini/prompts/insight.prompts';
import {
  CLASS_INSIGHT_SCHEMA,
  GENERATED_QUESTIONS_SCHEMA,
  STUDENT_INSIGHT_SCHEMA,
  SUBMISSION_INSIGHT_SCHEMA,
} from '../../integrations/gemini/schemas/insight.schemas';
import { SupabaseService } from '../../integrations/supabase/supabase.service';
import { AnalyzeSubmissionDto } from './dto/analyze-submission.dto';
import { ClassInsightsDto } from './dto/class-insights.dto';
import { GenerateQuestionsDto } from './dto/generate-questions.dto';
import { StudentInsightsDto } from './dto/student-insights.dto';
import {
  InsightsStorageService,
  InsightTargetType,
} from './insights-storage.service';
import {
  ClassInsightResult,
  StudentInsightResult,
  SubmissionInsightResult,
} from './interfaces/insight-result.interface';

@Injectable()
export class InsightsService {
  constructor(
    private readonly geminiService: GeminiService,
    private readonly supabaseService: SupabaseService,
    private readonly storageService: InsightsStorageService,
  ) {}

  private buildDeterministicTargetId(prefix: string, payload: unknown): string {
    const hash = createHash('sha256')
      .update(JSON.stringify(payload))
      .digest('hex')
      .slice(0, 16);
    return `${prefix}:${hash}`;
  }

  async analyzeSubmission(
    dto: AnalyzeSubmissionDto,
  ): Promise<SubmissionInsightResult> {
    let input: EvaluationPromptInput;
    let targetId: string;

    if (dto.questions && dto.answers) {
      input = {
        title: dto.activityTitle || 'Avaliação',
        subjectName: dto.subjectName,
        studentName: dto.studentName || 'Aluno',
        questions: dto.questions,
        answers: dto.answers,
      };
      targetId =
        dto.submissionId ||
        this.buildDeterministicTargetId('submission', {
          title: input.title,
          studentName: input.studentName,
          questions: input.questions,
          answers: input.answers,
        });
    } else if (dto.submissionId && dto.kind) {
      const dataset = await this.supabaseService.getSubmissionWithQuestions(
        dto.submissionId,
        dto.kind,
      );
      input = {
        title: dataset.title,
        subjectName: dataset.subjectName,
        studentName: dataset.studentName,
        questions: dataset.questions,
        answers: dataset.answers,
      };
      targetId = `${dto.kind}:${dto.submissionId}`;
    } else {
      throw new BadRequestException(
        'Envie "questions" + "answers" (Modo Payload Direto) ou "submissionId" + "kind" (Modo Banco).',
      );
    }

    if (!input.questions || input.questions.length === 0) {
      throw new BadRequestException(
        'A avaliação informada não possui questões para análise.',
      );
    }

    if (!dto.forceRefresh) {
      const cached =
        await this.storageService.findLatestCached<SubmissionInsightResult>(
          'submission',
          targetId,
        );
      if (cached) return cached.payload;
    }

    const prompt = buildSubmissionInsightPrompt(input);
    const result =
      await this.geminiService.generateStructuredInsight<SubmissionInsightResult>(
        prompt,
        SUBMISSION_INSIGHT_SCHEMA,
        PEDAGOGICAL_SYSTEM_INSTRUCTION,
      );

    await this.storageService.saveInsight({
      targetType: 'submission',
      targetId,
      model: this.geminiService.getModelName(),
      payload: result,
    });

    return result;
  }

  async getStudentInsights(
    dto: StudentInsightsDto,
  ): Promise<StudentInsightResult> {
    let studentName = dto.studentName || 'Aluno';
    let evaluations: EvaluationPromptInput[] = [];
    let targetId: string;

    if (dto.evaluations && dto.evaluations.length > 0) {
      evaluations = dto.evaluations.map((ev) => ({
        title: ev.title,
        subjectName: ev.subject,
        questions: ev.questions,
        answers: ev.answers,
      }));
      targetId =
        dto.studentId ||
        this.buildDeterministicTargetId('student', {
          studentName,
          evaluations,
        });
    } else if (dto.studentId) {
      const history = await this.supabaseService.getStudentSubmissionsHistory(
        dto.studentId,
        dto.subjectId,
      );
      studentName = history.studentName;
      evaluations = history.evaluations.map((ev) => ({
        title: ev.title,
        subjectName: ev.subjectName,
        questions: ev.questions,
        answers: ev.answers,
      }));
      targetId = dto.subjectId
        ? `${dto.studentId}:${dto.subjectId}`
        : dto.studentId;
    } else {
      throw new BadRequestException(
        'Envie "evaluations" (Modo Payload Direto) ou "studentId" (Modo Banco).',
      );
    }

    if (!dto.forceRefresh) {
      const cached =
        await this.storageService.findLatestCached<StudentInsightResult>(
          'student',
          targetId,
        );
      if (cached) return cached.payload;
    }

    const prompt = buildStudentInsightPrompt({ studentName, evaluations });
    const result =
      await this.geminiService.generateStructuredInsight<StudentInsightResult>(
        prompt,
        STUDENT_INSIGHT_SCHEMA,
        PEDAGOGICAL_SYSTEM_INSTRUCTION,
      );

    await this.storageService.saveInsight({
      targetType: 'student',
      targetId,
      subjectId: dto.subjectId ?? null,
      model: this.geminiService.getModelName(),
      payload: result,
    });

    return result;
  }

  async getClassInsights(dto: ClassInsightsDto): Promise<ClassInsightResult> {
    let subjectName = dto.subjectName || 'Disciplina';
    let evaluations: EvaluationPromptInput[] = [];
    let targetId: string;

    if (dto.evaluations && dto.evaluations.length > 0) {
      evaluations = dto.evaluations.map((ev) => ({
        title: ev.title,
        subjectName,
        studentId: ev.studentId,
        studentName: ev.studentName,
        questions: ev.questions,
        answers: ev.answers,
      }));
      targetId =
        dto.subjectId ||
        this.buildDeterministicTargetId('class', {
          subjectName,
          evaluations,
        });
    } else if (dto.subjectId) {
      const summary = await this.supabaseService.getClassSubmissionsSummary(
        dto.subjectId,
      );
      subjectName = summary.subjectName;
      evaluations = summary.evaluations.map((ev) => ({
        title: ev.title,
        subjectName: ev.subjectName,
        studentId: ev.studentId,
        studentName: ev.studentName,
        questions: ev.questions,
        answers: ev.answers,
      }));
      targetId = dto.subjectId;
    } else {
      throw new BadRequestException(
        'Envie "evaluations" (Modo Payload Direto) ou "subjectId" (Modo Banco).',
      );
    }

    if (!dto.forceRefresh) {
      const cached =
        await this.storageService.findLatestCached<ClassInsightResult>(
          'class',
          targetId,
        );
      if (cached) return cached.payload;
    }

    const prompt = buildClassInsightPrompt({ subjectName, evaluations });
    const result =
      await this.geminiService.generateStructuredInsight<ClassInsightResult>(
        prompt,
        CLASS_INSIGHT_SCHEMA,
        PEDAGOGICAL_SYSTEM_INSTRUCTION,
      );

    await this.storageService.saveInsight({
      targetType: 'class',
      targetId,
      subjectId: dto.subjectId ?? null,
      model: this.geminiService.getModelName(),
      payload: result,
    });

    return result;
  }

  listStoredInsights(targetType?: InsightTargetType, targetId?: string) {
    return this.storageService.listInsights({ targetType, targetId });
  }

  getStoredInsightById(id: string) {
    return this.storageService.getById(id);
  }

  deleteStoredInsight(id: string) {
    return this.storageService.deleteInsight(id);
  }

  async generateQuestions(dto: GenerateQuestionsDto) {
    const safeCount = Math.min(Math.max(dto.count ?? 4, 1), 15);
    const includePad = dto.includePad ?? true;
    const prompt = buildGenerateQuestionsPrompt({
      kind: dto.kind ?? 'activity',
      subjectName: dto.subjectName,
      targetName: dto.targetName || 'Sala Toda',
      topics: dto.topics ?? [],
      difficulty: dto.difficulty || 'Médio',
      count: safeCount,
      includePad,
    });

    const result = await this.geminiService.generateStructuredInsight<{
      questions: Array<{
        type: 'multiple_choice' | 'true_false' | 'essay' | 'pad';
        text: string;
        options?: string[];
        correctAnswer?: string[];
      }>;
    }>(prompt, GENERATED_QUESTIONS_SCHEMA, PEDAGOGICAL_SYSTEM_INSTRUCTION);

    return {
      questions: result.questions ?? [],
      model: this.geminiService.getModelName(),
    };
  }
}
