"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NivelamentoModule = void 0;
const common_1 = require("@nestjs/common");
const nivelamento_controller_1 = require("./nivelamento.controller");
const nivelamento_service_1 = require("./nivelamento.service");
let NivelamentoModule = class NivelamentoModule {
};
exports.NivelamentoModule = NivelamentoModule;
exports.NivelamentoModule = NivelamentoModule = __decorate([
    (0, common_1.Module)({
        controllers: [nivelamento_controller_1.NivelamentoController],
        providers: [nivelamento_service_1.NivelamentoService],
        exports: [nivelamento_service_1.NivelamentoService],
    })
], NivelamentoModule);
//# sourceMappingURL=nivelamento.module.js.map