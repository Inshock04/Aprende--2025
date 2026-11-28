import { QuestionDto } from './analyze-submission.dto';
export declare class EvaluationItemDto {
    title: string;
    subject?: string;
    questions: QuestionDto[];
    answers: Record<string, any>;
}
export declare class StudentInsightsDto {
    studentId?: string;
    subjectId?: string;
    studentName?: string;
    evaluations?: EvaluationItemDto[];
    forceRefresh?: boolean;
}
