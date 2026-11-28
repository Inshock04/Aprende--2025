export declare class GradeSubmissionDto {
    kind: 'activity' | 'exam';
    questionScores?: Record<string, number>;
    questionFeedback?: Record<string, string>;
    teacherFeedback?: string;
}
