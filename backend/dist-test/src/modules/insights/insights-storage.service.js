"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var InsightsStorageService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.InsightsStorageService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const crypto_1 = require("crypto");
const supabase_service_1 = require("../../integrations/supabase/supabase.service");
let InsightsStorageService = InsightsStorageService_1 = class InsightsStorageService {
    supabaseService;
    configService;
    logger = new common_1.Logger(InsightsStorageService_1.name);
    memoryStore = new Map();
    cacheTtlMs;
    constructor(supabaseService, configService) {
        this.supabaseService = supabaseService;
        this.configService = configService;
        const ttlSeconds = this.configService.get('app.cacheTtlSeconds') ?? 3600;
        this.cacheTtlMs = Math.max(ttlSeconds, 0) * 1000;
    }
    isFresh(createdAtIso) {
        if (this.cacheTtlMs <= 0)
            return false;
        const ageMs = Date.now() - Date.parse(createdAtIso);
        return !Number.isNaN(ageMs) && ageMs <= this.cacheTtlMs;
    }
    async findLatestCached(targetType, targetId) {
        const memoryMatches = Array.from(this.memoryStore.values())
            .filter((item) => item.targetType === targetType && item.targetId === targetId)
            .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
        if (memoryMatches.length > 0 && this.isFresh(memoryMatches[0].createdAt)) {
            return memoryMatches[0];
        }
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
                    const record = {
                        id: row.id,
                        targetType: row.target_type,
                        targetId: row.target_id,
                        subjectId: row.subject_id ?? null,
                        model: row.model,
                        payload: row.payload,
                        createdAt: row.created_at,
                    };
                    if (this.isFresh(record.createdAt)) {
                        this.memoryStore.set(record.id, record);
                        return record;
                    }
                }
            }
            catch (err) {
                this.logger.debug(`Tabela ai_insights indisponível no Supabase, usando cache em memória: ${err instanceof Error ? err.message : String(err)}`);
            }
        }
        return null;
    }
    async saveInsight(input) {
        const fallbackRecord = {
            id: (0, crypto_1.randomUUID)(),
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
                    const dbRecord = {
                        id: data.id,
                        targetType: data.target_type,
                        targetId: data.target_id,
                        subjectId: data.subject_id ?? null,
                        model: data.model,
                        payload: data.payload,
                        createdAt: data.created_at,
                    };
                    this.memoryStore.set(dbRecord.id, dbRecord);
                    return dbRecord;
                }
            }
            catch (err) {
                this.logger.debug(`Não foi possível persistir na tabela ai_insights (fallback em memória ativo): ${err instanceof Error ? err.message : String(err)}`);
            }
        }
        this.memoryStore.set(fallbackRecord.id, fallbackRecord);
        return fallbackRecord;
    }
    async listInsights(filters) {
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
                    return data.map((row) => ({
                        id: row.id,
                        targetType: row.target_type,
                        targetId: row.target_id,
                        subjectId: row.subject_id ?? null,
                        model: row.model,
                        payload: row.payload,
                        createdAt: row.created_at,
                    }));
                }
            }
            catch {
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
    async getById(id) {
        const inMemory = this.memoryStore.get(id);
        if (inMemory)
            return inMemory;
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
        throw new common_1.NotFoundException(`Insight ${id} não encontrado.`);
    }
    async deleteInsight(id) {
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
            }
            catch {
            }
        }
        if (!deletedMemory) {
            throw new common_1.NotFoundException(`Insight ${id} não encontrado para remoção.`);
        }
        return { deleted: true, id };
    }
};
exports.InsightsStorageService = InsightsStorageService;
exports.InsightsStorageService = InsightsStorageService = InsightsStorageService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_1.SupabaseService,
        config_1.ConfigService])
], InsightsStorageService);
//# sourceMappingURL=insights-storage.service.js.map