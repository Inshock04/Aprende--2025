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
var GeminiService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.GeminiService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const genai_1 = require("@google/genai");
let GeminiService = GeminiService_1 = class GeminiService {
    configService;
    logger = new common_1.Logger(GeminiService_1.name);
    config;
    ai;
    constructor(configService) {
        this.configService = configService;
        this.config = this.configService.get('gemini');
        if (this.config.apiKey) {
            this.ai = new genai_1.GoogleGenAI({ apiKey: this.config.apiKey });
            this.logger.log(`GeminiService pronto com modelo "${this.config.model}".`);
        }
        else {
            this.ai = null;
            this.logger.warn('GEMINI_API_KEY não configurada em backend/.env. Endpoints de IA retornarão erro 503 até a chave ser informada.');
        }
    }
    isConfigured() {
        return this.ai !== null && Boolean(this.config.apiKey);
    }
    getModelName() {
        return this.config.model;
    }
    async generateStructuredInsight(prompt, responseSchema, systemInstruction) {
        if (!this.ai) {
            throw new common_1.ServiceUnavailableException('GEMINI_API_KEY não configurada. Adicione sua chave no arquivo backend/.env.');
        }
        try {
            const response = await this.ai.models.generateContent({
                model: this.config.model,
                contents: prompt,
                config: {
                    systemInstruction,
                    temperature: this.config.temperature,
                    maxOutputTokens: this.config.maxOutputTokens,
                    responseMimeType: 'application/json',
                    responseSchema,
                },
            });
            const rawText = response.text;
            if (!rawText) {
                throw new common_1.InternalServerErrorException('O Gemini retornou uma resposta vazia.');
            }
            return JSON.parse(rawText);
        }
        catch (error) {
            if (error instanceof common_1.ServiceUnavailableException ||
                error instanceof common_1.InternalServerErrorException) {
                throw error;
            }
            this.logger.error('Falha ao consultar a API do Gemini', error instanceof Error ? error.stack : String(error));
            throw new common_1.InternalServerErrorException(`Erro ao gerar insights com o Gemini: ${error instanceof Error ? error.message : 'erro desconhecido'}`);
        }
    }
};
exports.GeminiService = GeminiService;
exports.GeminiService = GeminiService = GeminiService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], GeminiService);
//# sourceMappingURL=gemini.service.js.map