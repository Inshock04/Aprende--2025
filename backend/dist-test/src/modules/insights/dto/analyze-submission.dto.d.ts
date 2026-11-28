export declare class QuestionDto {
    id: string;
    text: string;
    type: string;
    options?: string[];
    correctAnswer?: any;
    points: number;
}
export declare class AnalyzeSubmissionDto {
    submissionId?: string;
    kind?: 'activity' | 'exam';
    activityTitle?: string;
    subjectName?: string;
    studentName?: string;
    questions?: QuestionDto[];
    answers?: Record<string, any>;
    forceRefresh?: boolean;
}
