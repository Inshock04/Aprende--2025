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
exports.InsightsController = void 0;
const common_1 = require("@nestjs/common");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const roles_guard_1 = require("../../common/guards/roles.guard");
const supabase_auth_guard_1 = require("../../common/guards/supabase-auth.guard");
const analyze_submission_dto_1 = require("./dto/analyze-submission.dto");
const class_insights_dto_1 = require("./dto/class-insights.dto");
const generate_questions_dto_1 = require("./dto/generate-questions.dto");
const student_insights_dto_1 = require("./dto/student-insights.dto");
const insights_service_1 = require("./insights.service");
let InsightsController = class InsightsController {
    insightsService;
    constructor(insightsService) {
        this.insightsService = insightsService;
    }
    analyzeSubmission(dto) {
        return this.insightsService.analyzeSubmission(dto);
    }
    getStudentInsights(dto) {
        return this.insightsService.getStudentInsights(dto);
    }
    getClassInsights(dto) {
        return this.insightsService.getClassInsights(dto);
    }
    generateQuestions(dto) {
        return this.insightsService.generateQuestions(dto);
    }
    listStoredInsights(targetType, targetId) {
        return this.insightsService.listStoredInsights(targetType, targetId);
    }
    getStoredInsightById(id) {
        return this.insightsService.getStoredInsightById(id);
    }
    deleteStoredInsight(id) {
        return this.insightsService.deleteStoredInsight(id);
    }
};
exports.InsightsController = InsightsController;
__decorate([
    (0, common_1.Post)('submission'),
    (0, roles_decorator_1.Roles)('teacher', 'admin', 'super_admin', 'student'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [analyze_submission_dto_1.AnalyzeSubmissionDto]),
    __metadata("design:returntype", Promise)
], InsightsController.prototype, "analyzeSubmission", null);
__decorate([
    (0, common_1.Post)('student'),
    (0, roles_decorator_1.Roles)('student', 'teacher', 'admin', 'super_admin'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [student_insights_dto_1.StudentInsightsDto]),
    __metadata("design:returntype", Promise)
], InsightsController.prototype, "getStudentInsights", null);
__decorate([
    (0, common_1.Post)('class'),
    (0, roles_decorator_1.Roles)('teacher', 'admin', 'super_admin'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [class_insights_dto_1.ClassInsightsDto]),
    __metadata("design:returntype", Promise)
], InsightsController.prototype, "getClassInsights", null);
__decorate([
    (0, common_1.Post)('generate-questions'),
    (0, roles_decorator_1.Roles)('teacher', 'admin', 'super_admin'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [generate_questions_dto_1.GenerateQuestionsDto]),
    __metadata("design:returntype", void 0)
], InsightsController.prototype, "generateQuestions", null);
__decorate([
    (0, common_1.Get)(),
    (0, roles_decorator_1.Roles)('student', 'teacher', 'admin', 'super_admin'),
    __param(0, (0, common_1.Query)('targetType')),
    __param(1, (0, common_1.Query)('targetId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], InsightsController.prototype, "listStoredInsights", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, roles_decorator_1.Roles)('student', 'teacher', 'admin', 'super_admin'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], InsightsController.prototype, "getStoredInsightById", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, roles_decorator_1.Roles)('teacher', 'admin', 'super_admin'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], InsightsController.prototype, "deleteStoredInsight", null);
exports.InsightsController = InsightsController = __decorate([
    (0, common_1.Controller)('insights'),
    (0, common_1.UseGuards)(supabase_auth_guard_1.SupabaseAuthGuard, roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [insights_service_1.InsightsService])
], InsightsController);
//# sourceMappingURL=insights.controller.js.map