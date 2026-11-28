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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NivelamentoController = void 0;
const common_1 = require("@nestjs/common");
const avaliar_nivelamento_dto_1 = require("./dto/avaliar-nivelamento.dto");
const nivelamento_service_1 = require("./nivelamento.service");
let NivelamentoController = class NivelamentoController {
    nivelamentoService;
    constructor(nivelamentoService) {
        this.nivelamentoService = nivelamentoService;
    }
    obterProva(incluirGabarito) {
        return this.nivelamentoService.obterProva(incluirGabarito === 'true');
    }
    avaliar(dto) {
        return this.nivelamentoService.avaliarRespostas(dto);
    }
    gerarTrilha(dto) {
        return this.nivelamentoService.avaliarEGerarTrilha(dto);
    }
};
exports.NivelamentoController = NivelamentoController;
__decorate([
    (0, common_1.Get)('prova'),
    __param(0, (0, common_1.Query)('incluirGabarito')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Object)
], NivelamentoController.prototype, "obterProva", null);
__decorate([
    (0, common_1.Post)('avaliar'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [avaliar_nivelamento_dto_1.AvaliarNivelamentoDto]),
    __metadata("design:returntype", Object)
], NivelamentoController.prototype, "avaliar", null);
__decorate([
    (0, common_1.Post)('trilha'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [avaliar_nivelamento_dto_1.AvaliarNivelamentoDto]),
    __metadata("design:returntype", Promise)
], NivelamentoController.prototype, "gerarTrilha", null);
exports.NivelamentoController = NivelamentoController = __decorate([
    (0, common_1.Controller)('nivelamento'),
    __metadata("design:paramtypes", [nivelamento_service_1.NivelamentoService])
], NivelamentoController);
//# sourceMappingURL=nivelamento.controller.js.map