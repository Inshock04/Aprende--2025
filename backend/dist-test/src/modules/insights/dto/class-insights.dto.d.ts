import { QuestionDto } from './analyze-submission.dto';
export declare class ClassEvaluationItemDto {
    title: string;
    studentId?: string;
    studentName?: string;
    questions: QuestionDto[];
    answers: Record<string, any>;
}
export declare class ClassInsightsDto {
    subjectId?: string;
    subjectName?: string;
    evaluations?: ClassEvaluationItemDto[];
    forceRefresh?: boolean;
}
