import { GeminiService } from '../../integrations/gemini/gemini.service';
import { SupabaseService } from '../../integrations/supabase/supabase.service';
import { AnalyzeSubmissionDto } from './dto/analyze-submission.dto';
import { ClassInsightsDto } from './dto/class-insights.dto';
import { GenerateQuestionsDto } from './dto/generate-questions.dto';
import { StudentInsightsDto } from './dto/student-insights.dto';
import { InsightsStorageService, InsightTargetType } from './insights-storage.service';
import { ClassInsightResult, StudentInsightResult, SubmissionInsightResult } from './interfaces/insight-result.interface';
export declare class InsightsService {
    private readonly geminiService;
    private readonly supabaseService;
    private readonly storageService;
    constructor(geminiService: GeminiService, supabaseService: SupabaseService, storageService: InsightsStorageService);
    private buildDeterministicTargetId;
    analyzeSubmission(dto: AnalyzeSubmissionDto): Promise<SubmissionInsightResult>;
    getStudentInsights(dto: StudentInsightsDto): Promise<StudentInsightResult>;
    getClassInsights(dto: ClassInsightsDto): Promise<ClassInsightResult>;
    listStoredInsights(targetType?: InsightTargetType, targetId?: string): Promise<import("./insights-storage.service").StoredInsightRecord<unknown>[]>;
    getStoredInsightById(id: string): Promise<import("./insights-storage.service").StoredInsightRecord<unknown>>;
    deleteStoredInsight(id: string): Promise<{
        deleted: boolean;
        id: string;
    }>;
    generateQuestions(dto: GenerateQuestionsDto): Promise<{
        questions: {
            type: "multiple_choice" | "true_false" | "essay" | "pad";
            text: string;
            options?: string[];
            correctAnswer?: string[];
        }[];
        model: string;
    }>;
}
