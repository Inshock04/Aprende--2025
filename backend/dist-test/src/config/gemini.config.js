"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.geminiConfig = void 0;
const config_1 = require("@nestjs/config");
exports.geminiConfig = (0, config_1.registerAs)('gemini', () => ({
    apiKey: process.env.GEMINI_API_KEY || '',
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    temperature: Number(process.env.GEMINI_TEMPERATURE ?? 0.2),
    maxOutputTokens: Number(process.env.GEMINI_MAX_OUTPUT_TOKENS ?? 4096),
}));
//# sourceMappingURL=gemini.config.js.map