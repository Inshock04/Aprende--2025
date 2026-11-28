import { QuestionDto } from '../../insights/dto/analyze-submission.dto';
export declare class CreateActivityDto {
    subjectId: string;
    teacherId: string;
    title: string;
    instructions?: string;
    questions: QuestionDto[];
    deadlineDate?: string;
    status?: 'draft' | 'published';
}
