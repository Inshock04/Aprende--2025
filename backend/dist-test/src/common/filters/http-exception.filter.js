"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var HttpExceptionFilter_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.HttpExceptionFilter = void 0;
const common_1 = require("@nestjs/common");
let HttpExceptionFilter = HttpExceptionFilter_1 = class HttpExceptionFilter {
    logger = new common_1.Logger(HttpExceptionFilter_1.name);
    catch(exception, host) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse();
        const request = ctx.getRequest();
        const statusCode = exception instanceof common_1.HttpException
            ? exception.getStatus()
            : common_1.HttpStatus.INTERNAL_SERVER_ERROR;
        const rawResponse = exception instanceof common_1.HttpException ? exception.getResponse() : null;
        let message = 'Erro interno no servidor';
        let error = 'Internal Server Error';
        if (typeof rawResponse === 'string') {
            message = rawResponse;
            error = common_1.HttpStatus[statusCode] || error;
        }
        else if (rawResponse && typeof rawResponse === 'object') {
            const resObj = rawResponse;
            message = resObj.message || message;
            error = resObj.error || common_1.HttpStatus[statusCode] || error;
        }
        else if (exception instanceof Error) {
            message = exception.message;
        }
        if (statusCode >= 500) {
            this.logger.error(`[${request.method}] ${request.url} -> ${statusCode}: ${JSON.stringify(message)}`, exception instanceof Error ? exception.stack : undefined);
        }
        response.status(statusCode).json({
            statusCode,
            message,
            error,
            timestamp: new Date().toISOString(),
            path: request.url,
        });
    }
};
exports.HttpExceptionFilter = HttpExceptionFilter;
exports.HttpExceptionFilter = HttpExceptionFilter = HttpExceptionFilter_1 = __decorate([
    (0, common_1.Catch)()
], HttpExceptionFilter);
//# sourceMappingURL=http-exception.filter.js.map