import { QuestionPayload, SupabaseService } from '../../integrations/supabase/supabase.service';
import { CreateActivityDto } from './dto/create-activity.dto';
import { GradeSubmissionDto } from './dto/grade-submission.dto';
import { SubmitActivityDto } from './dto/submit-activity.dto';
export interface ListActivitiesQuery {
    institutionId?: string;
    subjectId?: string;
    role?: string;
    studentId?: string;
}
export declare class ActivitiesService {
    private readonly supabaseService;
    constructor(supabaseService: SupabaseService);
    listActivities(query: ListActivitiesQuery): Promise<{
        id: any;
        title: any;
        subjectId: any;
        teacherId: any;
        subject: any;
        instructions: any;
        deadlineDate: any;
        status: any;
        questions: QuestionPayload[];
        totalPoints: any;
        createdAt: any;
    }[]>;
    createActivity(dto: CreateActivityDto): Promise<any>;
    submitEvaluation(evaluationId: string, dto: SubmitActivityDto): Promise<{
        submission: any;
        autoScore: number;
        totalPoints: number;
        hasEssayQuestions: boolean;
        questionScores: Record<string, number>;
        status: "submitted" | "late" | "graded";
    }>;
    gradeSubmission(submissionId: string, dto: GradeSubmissionDto): Promise<{
        submission: any;
        finalScore: number;
        questionFeedback: Record<string, {
            feedback: string;
            score: number;
        }>;
    }>;
}
