import { QuestionPayload } from '../../integrations/supabase/supabase.service';
export interface AutoScoreSummary {
    autoScore: number;
    totalPoints: number;
    hasEssayQuestions: boolean;
    questionScores: Record<string, number>;
}
export declare function stripAnswerKeyForStudent(questions: QuestionPayload[], isCompleted: boolean, allowReview?: boolean): QuestionPayload[];
export declare function calculateObjectiveQuestionScore(question: QuestionPayload, userAnswer: any): number;
export declare function calculateSubmissionAutoScore(questions: QuestionPayload[], answers?: Record<string, any>): AutoScoreSummary;
export declare function resolveSubmissionStatus(deadlineDate?: string | null, hasEssayQuestions?: boolean, now?: Date): 'submitted' | 'late' | 'graded';
