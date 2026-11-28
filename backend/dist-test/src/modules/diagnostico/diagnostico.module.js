"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DiagnosticoModule = void 0;
const common_1 = require("@nestjs/common");
const gemini_module_1 = require("../../integrations/gemini/gemini.module");
const diagnostico_controller_1 = require("./diagnostico.controller");
const diagnostico_service_1 = require("./diagnostico.service");
let DiagnosticoModule = class DiagnosticoModule {
};
exports.DiagnosticoModule = DiagnosticoModule;
exports.DiagnosticoModule = DiagnosticoModule = __decorate([
    (0, common_1.Module)({
        imports: [gemini_module_1.GeminiModule],
        controllers: [diagnostico_controller_1.DiagnosticoController],
        providers: [diagnostico_service_1.DiagnosticoService],
        exports: [diagnostico_service_1.DiagnosticoService],
    })
], DiagnosticoModule);
//# sourceMappingURL=diagnostico.module.js.map