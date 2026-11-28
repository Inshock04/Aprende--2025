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
exports.SubmeterDiagnosticoDto = exports.RespostaDiagnosticoItemDto = void 0;
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
class RespostaDiagnosticoItemDto {
    questaoId;
    alternativaEscolhida;
}
exports.RespostaDiagnosticoItemDto = RespostaDiagnosticoItemDto;
__decorate([
    (0, class_validator_1.IsString)({ message: 'questaoId deve ser uma string.' }),
    (0, class_validator_1.IsNotEmpty)({ message: 'questaoId é obrigatório.' }),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], RespostaDiagnosticoItemDto.prototype, "questaoId", void 0);
__decorate([
    (0, class_validator_1.IsString)({ message: 'alternativaEscolhida deve ser uma string.' }),
    (0, class_validator_1.IsNotEmpty)({ message: 'alternativaEscolhida é obrigatória.' }),
    (0, class_validator_1.MaxLength)(40),
    __metadata("design:type", String)
], RespostaDiagnosticoItemDto.prototype, "alternativaEscolhida", void 0);
class SubmeterDiagnosticoDto {
    alunoId;
    atividadeId;
    respostas;
    modoDemonstracaoMvp;
}
exports.SubmeterDiagnosticoDto = SubmeterDiagnosticoDto;
__decorate([
    (0, class_validator_1.IsString)({ message: 'alunoId deve ser uma string.' }),
    (0, class_validator_1.IsNotEmpty)({ message: 'alunoId é obrigatório.' }),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], SubmeterDiagnosticoDto.prototype, "alunoId", void 0);
__decorate([
    (0, class_validator_1.IsString)({ message: 'atividadeId deve ser uma string.' }),
    (0, class_validator_1.IsNotEmpty)({ message: 'atividadeId é obrigatório.' }),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], SubmeterDiagnosticoDto.prototype, "atividadeId", void 0);
__decorate([
    (0, class_validator_1.IsArray)({ message: 'respostas deve ser um array.' }),
    (0, class_validator_1.ArrayMinSize)(1, { message: 'Envie ao menos 1 resposta.' }),
    (0, class_validator_1.ArrayMaxSize)(100, { message: 'Máximo de 100 respostas por submissão.' }),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => RespostaDiagnosticoItemDto),
    __metadata("design:type", Array)
], SubmeterDiagnosticoDto.prototype, "respostas", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)({ message: 'modoDemonstracaoMvp deve ser booleano.' }),
    __metadata("design:type", Boolean)
], SubmeterDiagnosticoDto.prototype, "modoDemonstracaoMvp", void 0);
//# sourceMappingURL=submeter-diagnostico.dto.js.map