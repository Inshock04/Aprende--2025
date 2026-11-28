import { ActivitiesService } from './activities.service';
import { CreateActivityDto } from './dto/create-activity.dto';
import { GradeSubmissionDto } from './dto/grade-submission.dto';
import { SubmitActivityDto } from './dto/submit-activity.dto';
export declare class ActivitiesController {
    private readonly activitiesService;
    constructor(activitiesService: ActivitiesService);
    listActivities(institutionId?: string, subjectId?: string, role?: string, studentId?: string): Promise<{
        id: any;
        title: any;
        subjectId: any;
        teacherId: any;
        subject: any;
        instructions: any;
        deadlineDate: any;
        status: any;
        questions: import("../../integrations/supabase/supabase.service").QuestionPayload[];
        totalPoints: any;
        createdAt: any;
    }[]>;
    createActivity(dto: CreateActivityDto): Promise<any>;
    submitEvaluation(activityId: string, dto: SubmitActivityDto): Promise<{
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
