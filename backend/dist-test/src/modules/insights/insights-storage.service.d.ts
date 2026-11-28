import { ConfigService } from '@nestjs/config';
import { SupabaseService } from '../../integrations/supabase/supabase.service';
export type InsightTargetType = 'submission' | 'student' | 'class';
export interface StoredInsightRecord<T = unknown> {
    id: string;
    targetType: InsightTargetType;
    targetId: string;
    subjectId?: string | null;
    model: string;
    payload: T;
    createdAt: string;
}
export declare class InsightsStorageService {
    private readonly supabaseService;
    private readonly configService;
    private readonly logger;
    private readonly memoryStore;
    private readonly cacheTtlMs;
    constructor(supabaseService: SupabaseService, configService: ConfigService);
    private isFresh;
    findLatestCached<T>(targetType: InsightTargetType, targetId: string): Promise<StoredInsightRecord<T> | null>;
    saveInsight<T>(input: {
        targetType: InsightTargetType;
        targetId: string;
        subjectId?: string | null;
        model: string;
        payload: T;
    }): Promise<StoredInsightRecord<T>>;
    listInsights(filters?: {
        targetType?: InsightTargetType;
        targetId?: string;
    }): Promise<StoredInsightRecord[]>;
    getById(id: string): Promise<StoredInsightRecord>;
    deleteInsight(id: string): Promise<{
        deleted: boolean;
        id: string;
    }>;
}
