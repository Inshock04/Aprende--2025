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
Object.defineProperty(exports, "__esModule", { value: true });
exports.InsightsService = void 0;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
const gemini_service_1 = require("../../integrations/gemini/gemini.service");
const insight_prompts_1 = require("../../integrations/gemini/prompts/insight.prompts");
const insight_schemas_1 = require("../../integrations/gemini/schemas/insight.schemas");
const supabase_service_1 = require("../../integrations/supabase/supabase.service");
const insights_storage_service_1 = require("./insights-storage.service");
let InsightsService = class InsightsService {
    geminiService;
    supabaseService;
    storageService;
    constructor(geminiService, supabaseService, storageService) {
        this.geminiService = geminiService;
        this.supabaseService = supabaseService;
        this.storageService = storageService;
    }
    buildDeterministicTargetId(prefix, payload) {
        const hash = (0, crypto_1.createHash)('sha256')
            .update(JSON.stringify(payload))
            .digest('hex')
            .slice(0, 16);
        return `${prefix}:${hash}`;
    }
    async analyzeSubmission(dto) {
        let input;
        let targetId;
        if (dto.questions && dto.answers) {
            input = {
                title: dto.activityTitle || 'Avaliação',
                subjectName: dto.subjectName,
                studentName: dto.studentName || 'Aluno',
                questions: dto.questions,
                answers: dto.answers,
            };
            targetId =
                dto.submissionId ||
                    this.buildDeterministicTargetId('submission', {
                        title: input.title,
                        studentName: input.studentName,
                        questions: input.questions,
                        answers: input.answers,
                    });
        }
        else if (dto.submissionId && dto.kind) {
            const dataset = await this.supabaseService.getSubmissionWithQuestions(dto.submissionId, dto.kind);
            input = {
                title: dataset.title,
                subjectName: dataset.subjectName,
                studentName: dataset.studentName,
                questions: dataset.questions,
                answers: dataset.answers,
            };
            targetId = `${dto.kind}:${dto.submissionId}`;
        }
        else {
            throw new common_1.BadRequestException('Envie "questions" + "answers" (Modo Payload Direto) ou "submissionId" + "kind" (Modo Banco).');
        }
        if (!input.questions || input.questions.length === 0) {
            throw new common_1.BadRequestException('A avaliação informada não possui questões para análise.');
        }
        if (!dto.forceRefresh) {
            const cached = await this.storageService.findLatestCached('submission', targetId);
            if (cached)
                return cached.payload;
        }
        const prompt = (0, insight_prompts_1.buildSubmissionInsightPrompt)(input);
        const result = await this.geminiService.generateStructuredInsight(prompt, insight_schemas_1.SUBMISSION_INSIGHT_SCHEMA, insight_prompts_1.PEDAGOGICAL_SYSTEM_INSTRUCTION);
        await this.storageService.saveInsight({
            targetType: 'submission',
            targetId,
            model: this.geminiService.getModelName(),
            payload: result,
        });
        return result;
    }
    async getStudentInsights(dto) {
        let studentName = dto.studentName || 'Aluno';
        let evaluations = [];
        let targetId;
        if (dto.evaluations && dto.evaluations.length > 0) {
            evaluations = dto.evaluations.map((ev) => ({
                title: ev.title,
                subjectName: ev.subject,
                questions: ev.questions,
                answers: ev.answers,
            }));
            targetId =
                dto.studentId ||
                    this.buildDeterministicTargetId('student', {
                        studentName,
                        evaluations,
                    });
        }
        else if (dto.studentId) {
            const history = await this.supabaseService.getStudentSubmissionsHistory(dto.studentId, dto.subjectId);
            studentName = history.studentName;
            evaluations = history.evaluations.map((ev) => ({
                title: ev.title,
                subjectName: ev.subjectName,
                questions: ev.questions,
                answers: ev.answers,
            }));
            targetId = dto.subjectId
                ? `${dto.studentId}:${dto.subjectId}`
                : dto.studentId;
        }
        else {
            throw new common_1.BadRequestException('Envie "evaluations" (Modo Payload Direto) ou "studentId" (Modo Banco).');
        }
        if (!dto.forceRefresh) {
            const cached = await this.storageService.findLatestCached('student', targetId);
            if (cached)
                return cached.payload;
        }
        const prompt = (0, insight_prompts_1.buildStudentInsightPrompt)({ studentName, evaluations });
        const result = await this.geminiService.generateStructuredInsight(prompt, insight_schemas_1.STUDENT_INSIGHT_SCHEMA, insight_prompts_1.PEDAGOGICAL_SYSTEM_INSTRUCTION);
        await this.storageService.saveInsight({
            targetType: 'student',
            targetId,
            subjectId: dto.subjectId ?? null,
            model: this.geminiService.getModelName(),
            payload: result,
        });
        return result;
    }
    async getClassInsights(dto) {
        let subjectName = dto.subjectName || 'Disciplina';
        let evaluations = [];
        let targetId;
        if (dto.evaluations && dto.evaluations.length > 0) {
            evaluations = dto.evaluations.map((ev) => ({
                title: ev.title,
                subjectName,
                studentId: ev.studentId,
                studentName: ev.studentName,
                questions: ev.questions,
                answers: ev.answers,
            }));
            targetId =
                dto.subjectId ||
                    this.buildDeterministicTargetId('class', {
                        subjectName,
                        evaluations,
                    });
        }
        else if (dto.subjectId) {
            const summary = await this.supabaseService.getClassSubmissionsSummary(dto.subjectId);
            subjectName = summary.subjectName;
            evaluations = summary.evaluations.map((ev) => ({
                title: ev.title,
                subjectName: ev.subjectName,
                studentId: ev.studentId,
                studentName: ev.studentName,
                questions: ev.questions,
                answers: ev.answers,
            }));
            targetId = dto.subjectId;
        }
        else {
            throw new common_1.BadRequestException('Envie "evaluations" (Modo Payload Direto) ou "subjectId" (Modo Banco).');
        }
        if (!dto.forceRefresh) {
            const cached = await this.storageService.findLatestCached('class', targetId);
            if (cached)
                return cached.payload;
        }
        const prompt = (0, insight_prompts_1.buildClassInsightPrompt)({ subjectName, evaluations });
        const result = await this.geminiService.generateStructuredInsight(prompt, insight_schemas_1.CLASS_INSIGHT_SCHEMA, insight_prompts_1.PEDAGOGICAL_SYSTEM_INSTRUCTION);
        await this.storageService.saveInsight({
            targetType: 'class',
            targetId,
            subjectId: dto.subjectId ?? null,
            model: this.geminiService.getModelName(),
            payload: result,
        });
        return result;
    }
    listStoredInsights(targetType, targetId) {
        return this.storageService.listInsights({ targetType, targetId });
    }
    getStoredInsightById(id) {
        return this.storageService.getById(id);
    }
    deleteStoredInsight(id) {
        return this.storageService.deleteInsight(id);
    }
    async generateQuestions(dto) {
        const safeCount = Math.min(Math.max(dto.count ?? 4, 1), 15);
        const includePad = dto.includePad ?? true;
        const prompt = (0, insight_prompts_1.buildGenerateQuestionsPrompt)({
            kind: dto.kind ?? 'activity',
            subjectName: dto.subjectName,
            targetName: dto.targetName || 'Sala Toda',
            topics: dto.topics ?? [],
            difficulty: dto.difficulty || 'Médio',
            count: safeCount,
            includePad,
        });
        const result = await this.geminiService.generateStructuredInsight(prompt, insight_schemas_1.GENERATED_QUESTIONS_SCHEMA, insight_prompts_1.PEDAGOGICAL_SYSTEM_INSTRUCTION);
        return {
            questions: result.questions ?? [],
            model: this.geminiService.getModelName(),
        };
    }
};
exports.InsightsService = InsightsService;
exports.InsightsService = InsightsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [gemini_service_1.GeminiService,
        supabase_service_1.SupabaseService,
        insights_storage_service_1.InsightsStorageService])
], InsightsService);
//# sourceMappingURL=insights.service.js.map