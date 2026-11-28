import { QuestionPayload } from '../../supabase/supabase.service';
export declare const PEDAGOGICAL_SYSTEM_INSTRUCTION: string;
export interface EvaluationPromptInput {
    title: string;
    subjectName?: string;
    studentId?: string;
    studentName?: string;
    questions: QuestionPayload[];
    answers: Record<string, any>;
}
export declare function buildSubmissionInsightPrompt(input: EvaluationPromptInput): string;
export declare function buildStudentInsightPrompt(input: {
    studentName: string;
    evaluations: EvaluationPromptInput[];
}): string;
export declare function buildClassInsightPrompt(input: {
    subjectName: string;
    evaluations: EvaluationPromptInput[];
}): string;
export declare function buildGenerateQuestionsPrompt(input: {
    kind: 'activity' | 'exam';
    subjectName: string;
    targetName: string;
    topics: string[];
    difficulty: string;
    count: number;
    includePad: boolean;
}): string;
