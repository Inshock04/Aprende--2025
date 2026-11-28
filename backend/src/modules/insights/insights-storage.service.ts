import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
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

@Injectable()
export class InsightsStorageService {
  private readonly logger = new Logger(InsightsStorageService.name);
  private readonly memoryStore = new Map<string, StoredInsightRecord>();
  private readonly cacheTtlMs: number;

  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly configService: ConfigService,
  ) {
    const ttlSeconds =
      this.configService.get<number>('app.cacheTtlSeconds') ?? 3600;
    this.cacheTtlMs = Math.max(ttlSeconds, 0) * 1000;
  }

  private isFresh(createdAtIso: string): boolean {
    if (this.cacheTtlMs <= 0) return false;
    const ageMs = Date.now() - Date.parse(createdAtIso);
    return !Number.isNaN(ageMs) && ageMs <= this.cacheTtlMs;
  }

  async findLatestCached<T>(
    targetType: InsightTargetType,
    targetId: string,
  ): Promise<StoredInsightRecord<T> | null> {
    // 1. Checa cache em memória primeiro
    const memoryMatches = Array.from(this.memoryStore.values())
      .filter(
        (item) =>
          item.targetType === targetType && item.targetId === targetId,
      )
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    if (memoryMatches.length > 0 && this.isFresh(memoryMatches[0].createdAt)) {
      return memoryMatches[0] as StoredInsightRecord<T>;
    }

    // 2. Se Supabase configurado, tenta consultar tabela `ai_insights`
    if (this.supabaseService.isConfigured()) {
      try {
        const client = this.supabaseService.getClient();
        const { data, error } = await client
          .from('ai_insights')
          .select('*')
          .eq('target_type', targetType)
          .eq('target_id', targetId)
          .order('created_at', { ascending: false })
          .limit(1);

        if (!error && data && data.length > 0) {
          const row = data[0];
          const record: StoredInsightRecord<T> = {
            id: row.id,
            targetType: row.target_type,
            targetId: row.target_id,
            subjectId: row.subject_id ?? null,
            model: row.model,
            payload: row.payload as T,
            createdAt: row.created_at,
          };

          if (this.isFresh(record.createdAt)) {
            this.memoryStore.set(record.id, record);
            return record;
          }
        }
      } catch (err) {
        this.logger.debug(
          `Tabela ai_insights indisponível no Supabase, usando cache em memória: ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      }
    }

    return null;
  }

  async saveInsight<T>(input: {
    targetType: InsightTargetType;
    targetId: string;
    subjectId?: string | null;
    model: string;
    payload: T;
  }): Promise<StoredInsightRecord<T>> {
    const fallbackRecord: StoredInsightRecord<T> = {
      id: randomUUID(),
      targetType: input.targetType,
      targetId: input.targetId,
      subjectId: input.subjectId ?? null,
      model: input.model,
      payload: input.payload,
      createdAt: new Date().toISOString(),
    };

    if (this.supabaseService.isConfigured()) {
      try {
        const client = this.supabaseService.getClient();
        const { data, error } = await client
          .from('ai_insights')
          .insert([
            {
              target_type: input.targetType,
              target_id: input.targetId,
              subject_id: input.subjectId ?? null,
              model: input.model,
              payload: input.payload,
            },
          ])
          .select()
          .single();

        if (!error && data) {
          const dbRecord: StoredInsightRecord<T> = {
            id: data.id,
            targetType: data.target_type,
            targetId: data.target_id,
            subjectId: data.subject_id ?? null,
            model: data.model,
            payload: data.payload as T,
            createdAt: data.created_at,
          };
          this.memoryStore.set(dbRecord.id, dbRecord);
          return dbRecord;
        }
      } catch (err) {
        this.logger.debug(
          `Não foi possível persistir na tabela ai_insights (fallback em memória ativo): ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      }
    }

    this.memoryStore.set(fallbackRecord.id, fallbackRecord);
    return fallbackRecord;
  }

  async listInsights(filters?: {
    targetType?: InsightTargetType;
    targetId?: string;
  }): Promise<StoredInsightRecord[]> {
    if (this.supabaseService.isConfigured()) {
      try {
        const client = this.supabaseService.getClient();
        let builder = client
          .from('ai_insights')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(50);

        if (filters?.targetType) {
          builder = builder.eq('target_type', filters.targetType);
        }
        if (filters?.targetId) {
          builder = builder.eq('target_id', filters.targetId);
        }

        const { data, error } = await builder;
        if (!error && data) {
          return data.map((row: any) => ({
            id: row.id,
            targetType: row.target_type,
            targetId: row.target_id,
            subjectId: row.subject_id ?? null,
            model: row.model,
            payload: row.payload,
            createdAt: row.created_at,
          }));
        }
      } catch {
        // Fallback para cache em memória abaixo
      }
    }

    return Array.from(this.memoryStore.values())
      .filter((item) => {
        if (filters?.targetType && item.targetType !== filters.targetType) {
          return false;
        }
        if (filters?.targetId && item.targetId !== filters.targetId) {
          return false;
        }
        return true;
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }

  async getById(id: string): Promise<StoredInsightRecord> {
    const inMemory = this.memoryStore.get(id);
    if (inMemory) return inMemory;

    if (this.supabaseService.isConfigured()) {
      const client = this.supabaseService.getClient();
      const { data, error } = await client
        .from('ai_insights')
        .select('*')
        .eq('id', id)
        .single();

      if (!error && data) {
        return {
          id: data.id,
          targetType: data.target_type,
          targetId: data.target_id,
          subjectId: data.subject_id ?? null,
          model: data.model,
          payload: data.payload,
          createdAt: data.created_at,
        };
      }
    }

    throw new NotFoundException(`Insight ${id} não encontrado.`);
  }

  async deleteInsight(id: string): Promise<{ deleted: boolean; id: string }> {
    const deletedMemory = this.memoryStore.delete(id);

    if (this.supabaseService.isConfigured()) {
      try {
        const client = this.supabaseService.getClient();
        const { error, count } = await client
          .from('ai_insights')
          .delete({ count: 'exact' })
          .eq('id', id);

        if (!error && (count ?? 0) > 0) {
          return { deleted: true, id };
        }
      } catch {
        // Fallback em memória já tratou
      }
    }

    if (!deletedMemory) {
      throw new NotFoundException(`Insight ${id} não encontrado para remoção.`);
    }

    return { deleted: true, id };
  }
}
