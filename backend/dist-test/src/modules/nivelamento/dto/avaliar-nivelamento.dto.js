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
exports.AvaliarNivelamentoDto = exports.RespostasNivelamentoConstraint = void 0;
const class_validator_1 = require("class-validator");
function isPlainObject(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
let RespostasNivelamentoConstraint = class RespostasNivelamentoConstraint {
    validate(value) {
        if (Array.isArray(value)) {
            return value.every((item) => isPlainObject(item) &&
                typeof item.questao_id === 'string' &&
                item.questao_id.trim().length > 0 &&
                (item.alternativa_selecionada === null ||
                    typeof item.alternativa_selecionada === 'string'));
        }
        if (isPlainObject(value)) {
            return Object.entries(value).every(([chave, resposta]) => chave.trim().length > 0 &&
                (resposta === null ||
                    resposta === undefined ||
                    typeof resposta === 'string'));
        }
        return false;
    }
    defaultMessage(_args) {
        return 'O campo "respostas" deve ser um mapa { questaoId: "a"|"b"|"c"|"d" } ou um array de { questao_id, alternativa_selecionada }.';
    }
};
exports.RespostasNivelamentoConstraint = RespostasNivelamentoConstraint;
exports.RespostasNivelamentoConstraint = RespostasNivelamentoConstraint = __decorate([
    (0, class_validator_1.ValidatorConstraint)({ name: 'respostasNivelamento', async: false })
], RespostasNivelamentoConstraint);
class AvaliarNivelamentoDto {
    respostas;
    nomeAluno;
}
exports.AvaliarNivelamentoDto = AvaliarNivelamentoDto;
__decorate([
    (0, class_validator_1.IsDefined)({ message: 'Informe as respostas da prova de nivelamento.' }),
    (0, class_validator_1.Validate)(RespostasNivelamentoConstraint),
    __metadata("design:type", Object)
], AvaliarNivelamentoDto.prototype, "respostas", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AvaliarNivelamentoDto.prototype, "nomeAluno", void 0);
//# sourceMappingURL=avaliar-nivelamento.dto.js.map