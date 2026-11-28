import { StudentsService } from './students.service';
export declare class StudentsController {
    private readonly studentsService;
    constructor(studentsService: StudentsService);
    listStudents(institutionId?: string, classId?: string, subjectId?: string): Promise<{
        id: any;
        name: any;
        email: any;
        role: any;
        institution_id: any;
        class_id: any;
        created_at: any;
    }[]>;
    getStudentOverview(studentId: string): Promise<{
        student: {
            id: any;
            name: any;
            email: any;
            classId: any;
        };
        metrics: {
            enrolledSubjectsCount: number;
            totalAssigned: number;
            completedCount: number;
            pendingCount: number;
            lateCount: number;
            averageScoreOn10: number | null;
            atRisk: boolean;
            riskLevel: string;
            riskReasons: string[];
        };
    }>;
    getStudentSubmissions(studentId: string): Promise<{
        activities: {
            id: any;
            activity_id: any;
            auto_score: any;
            manual_score: any;
            final_score: any;
            teacher_feedback: any;
            submitted_at: any;
            graded_at: any;
            status: any;
            activities: {
                id: any;
                title: any;
                subject_id: any;
                total_points: any;
                deadline_date: any;
                subjects: {
                    name: any;
                }[];
            }[];
        }[];
        exams: {
            id: any;
            exam_id: any;
            auto_score: any;
            manual_score: any;
            final_score: any;
            teacher_feedback: any;
            submitted_at: any;
            graded_at: any;
            status: any;
            exams: {
                id: any;
                title: any;
                subject_id: any;
                total_points: any;
                deadline_date: any;
                subjects: {
                    name: any;
                }[];
            }[];
        }[];
    }>;
}
