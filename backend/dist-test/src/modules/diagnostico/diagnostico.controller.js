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
exports.DiagnosticoController = void 0;
const common_1 = require("@nestjs/common");
const diagnostico_service_1 = require("./diagnostico.service");
const consultar_plano_params_dto_1 = require("./dto/consultar-plano-params.dto");
const submeter_diagnostico_dto_1 = require("./dto/submeter-diagnostico.dto");
let DiagnosticoController = class DiagnosticoController {
    diagnosticoService;
    constructor(diagnosticoService) {
        this.diagnosticoService = diagnosticoService;
    }
    submeterDiagnostico(dto) {
        return this.diagnosticoService.submeterDiagnostico(dto);
    }
    buscarPlano(params) {
        return this.diagnosticoService.buscarPlanoPorAlunoEAtividade(params.alunoId, params.atividadeId);
    }
};
exports.DiagnosticoController = DiagnosticoController;
__decorate([
    (0, common_1.Post)('submeter'),
    (0, common_1.HttpCode)(common_1.HttpStatus.ACCEPTED),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [submeter_diagnostico_dto_1.SubmeterDiagnosticoDto]),
    __metadata("design:returntype", Promise)
], DiagnosticoController.prototype, "submeterDiagnostico", null);
__decorate([
    (0, common_1.Get)('plano/:alunoId/:atividadeId'),
    __param(0, (0, common_1.Param)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [consultar_plano_params_dto_1.ConsultarPlanoParamsDto]),
    __metadata("design:returntype", Promise)
], DiagnosticoController.prototype, "buscarPlano", null);
exports.DiagnosticoController = DiagnosticoController = __decorate([
    (0, common_1.Controller)('diagnostico'),
    __metadata("design:paramtypes", [diagnostico_service_1.DiagnosticoService])
], DiagnosticoController);
//# sourceMappingURL=diagnostico.controller.js.map