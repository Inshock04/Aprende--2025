export declare class GenerateQuestionsDto {
    kind?: 'activity' | 'exam';
    subjectName: string;
    targetName?: string;
    topics?: string[];
    difficulty?: string;
    count?: number;
    includePad?: boolean;
}
