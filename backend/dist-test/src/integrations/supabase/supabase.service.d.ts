import { ConfigService } from '@nestjs/config';
import { SupabaseClient } from '@supabase/supabase-js';
export interface QuestionPayload {
    id: string;
    text: string;
    type: 'multiple_choice' | 'true_false' | 'essay' | string;
    options?: string[];
    correctAnswer?: any;
    points: number;
}
export interface EvaluationDataset {
    evaluationId: string;
    kind: 'activity' | 'exam';
    title: string;
    subjectName: string;
    studentId?: string;
    studentName?: string;
    questions: QuestionPayload[];
    answers: Record<string, any>;
    score?: number | null;
    submittedAt?: string;
}
export declare class SupabaseService {
    private readonly configService;
    private readonly logger;
    private client;
    constructor(configService: ConfigService);
    isConfigured(): boolean;
    getClient(): SupabaseClient;
    getSubmissionWithQuestions(submissionId: string, kind: 'activity' | 'exam'): Promise<EvaluationDataset>;
    getStudentSubmissionsHistory(studentId: string, subjectId?: string): Promise<{
        studentName: string;
        evaluations: EvaluationDataset[];
    }>;
    getClassSubmissionsSummary(subjectId: string): Promise<{
        subjectName: string;
        evaluations: EvaluationDataset[];
    }>;
}
