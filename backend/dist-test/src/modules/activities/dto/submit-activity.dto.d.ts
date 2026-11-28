export declare class SubmitActivityDto {
    studentId: string;
    answers: Record<string, any>;
    kind?: 'activity' | 'exam';
}
