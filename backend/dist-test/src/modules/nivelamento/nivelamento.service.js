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
exports.NivelamentoService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const nivelamento_engine_1 = require("./nivelamento.engine");
const nivelamento_gemini_1 = require("./nivelamento.gemini");
const nivelamento_seed_1 = require("./nivelamento.seed");
let NivelamentoService = class NivelamentoService {
    configService;
    constructor(configService) {
        this.configService = configService;
    }
    obterProva(incluirGabarito = false) {
        const questoes = incluirGabarito
            ? nivelamento_seed_1.PROVA_NIVELAMENTO_MATEMATICA
            : (0, nivelamento_seed_1.obterProvaSemGabarito)();
        return {
            prova_id: nivelamento_seed_1.PROVA_NIVELAMENTO_ID,
            titulo: nivelamento_seed_1.PROVA_NIVELAMENTO_TITULO,
            total_questoes: questoes.length,
            questoes,
        };
    }
    avaliarRespostas(dto) {
        return (0, nivelamento_engine_1.avaliarProvaNivelamento)(dto.respostas);
    }
    async avaliarEGerarTrilha(dto) {
        const diagnostico = (0, nivelamento_engine_1.avaliarProvaNivelamento)(dto.respostas);
        const geminiConfig = this.configService.get('gemini');
        const apiKey = geminiConfig?.apiKey || process.env.GEMINI_API_KEY || '';
        const model = geminiConfig?.model ||
            process.env.GEMINI_MODEL ||
            nivelamento_gemini_1.GEMINI_MODEL_NIVELAMENTO;
        if (!diagnostico.gabaritou && !apiKey) {
            throw new common_1.ServiceUnavailableException('GEMINI_API_KEY não configurada. Adicione sua chave no arquivo backend/.env.');
        }
        try {
            const trilha = await (0, nivelamento_gemini_1.gerarTrilhaPersonalizadaPorGaps)(diagnostico, {
                apiKey,
                model,
                nomeAluno: dto.nomeAluno,
            });
            return {
                diagnostico,
                trilha,
            };
        }
        catch (error) {
            if (error instanceof common_1.ServiceUnavailableException) {
                throw error;
            }
            throw new common_1.InternalServerErrorException(error instanceof Error
                ? error.message
                : 'Erro interno ao gerar trilha personalizada com Gemini.');
        }
    }
};
exports.NivelamentoService = NivelamentoService;
exports.NivelamentoService = NivelamentoService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], NivelamentoService);
//# sourceMappingURL=nivelamento.service.js.map