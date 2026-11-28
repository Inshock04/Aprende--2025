import { SupabaseService } from '../../integrations/supabase/supabase.service';
export declare class TeachersService {
    private readonly supabaseService;
    constructor(supabaseService: SupabaseService);
    listTeachers(institutionId?: string): Promise<any[]>;
    getTeacherDashboard(teacherId: string): Promise<{
        teacher: {
            id: any;
            name: any;
            email: any;
            institution_id: any;
        };
        summary: {
            subjectsCount: number;
            activitiesCount: number;
            examsCount: number;
            totalSubmissions: number;
            pendingGradingCount: number;
        };
        subjectMetrics: {
            subjectId: any;
            name: any;
            code: any;
            enrolledStudents: number;
            evaluationsCount: number;
            submissionsCount: any;
            completionRatePct: number;
        }[];
        pendingGradingQueue: {
            submissionId: string;
            evaluationId: string;
            title: string;
            kind: "activity" | "exam";
            studentId: string;
            status: string;
            submittedAt: string;
        }[];
    }>;
}
