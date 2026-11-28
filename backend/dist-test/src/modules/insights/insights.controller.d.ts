import { AnalyzeSubmissionDto } from './dto/analyze-submission.dto';
import { ClassInsightsDto } from './dto/class-insights.dto';
import { GenerateQuestionsDto } from './dto/generate-questions.dto';
import { StudentInsightsDto } from './dto/student-insights.dto';
import { InsightTargetType } from './insights-storage.service';
import { InsightsService } from './insights.service';
import { ClassInsightResult, StudentInsightResult, SubmissionInsightResult } from './interfaces/insight-result.interface';
export declare class InsightsController {
    private readonly insightsService;
    constructor(insightsService: InsightsService);
    analyzeSubmission(dto: AnalyzeSubmissionDto): Promise<SubmissionInsightResult>;
    getStudentInsights(dto: StudentInsightsDto): Promise<StudentInsightResult>;
    getClassInsights(dto: ClassInsightsDto): Promise<ClassInsightResult>;
    generateQuestions(dto: GenerateQuestionsDto): Promise<{
        questions: {
            type: "multiple_choice" | "true_false" | "essay" | "pad";
            text: string;
            options?: string[];
            correctAnswer?: string[];
        }[];
        model: string;
    }>;
    listStoredInsights(targetType?: InsightTargetType, targetId?: string): Promise<import("./insights-storage.service").StoredInsightRecord<unknown>[]>;
    getStoredInsightById(id: string): Promise<import("./insights-storage.service").StoredInsightRecord<unknown>>;
    deleteStoredInsight(id: string): Promise<{
        deleted: boolean;
        id: string;
    }>;
}
