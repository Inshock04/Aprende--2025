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
exports.SupabaseAuthGuard = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const supabase_service_1 = require("../../integrations/supabase/supabase.service");
let SupabaseAuthGuard = class SupabaseAuthGuard {
    supabaseService;
    configService;
    constructor(supabaseService, configService) {
        this.supabaseService = supabaseService;
        this.configService = configService;
    }
    async canActivate(context) {
        const authRequired = this.configService.get('app.authRequired') ?? false;
        const request = context
            .switchToHttp()
            .getRequest();
        const authHeader = request.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            if (!authRequired) {
                return true;
            }
            throw new common_1.UnauthorizedException('Token de autenticação ausente. Envie Authorization: Bearer <token>.');
        }
        if (!this.supabaseService.isConfigured()) {
            if (!authRequired) {
                return true;
            }
            throw new common_1.UnauthorizedException('Supabase não configurado no backend para validar o token JWT.');
        }
        const token = authHeader.slice(7).trim();
        const client = this.supabaseService.getClient();
        const { data, error } = await client.auth.getUser(token);
        if (error || !data?.user) {
            throw new common_1.UnauthorizedException('Sessão inválida ou expirada.');
        }
        const { data: profile } = await client
            .from('users')
            .select('id, name, email, role, institution_id, class_id')
            .eq('id', data.user.id)
            .single();
        request.user = {
            id: profile?.id || data.user.id,
            name: profile?.name || data.user.email || 'Usuário',
            email: profile?.email || data.user.email || '',
            role: (profile?.role || 'student'),
            institutionId: profile?.institution_id ?? null,
            classId: profile?.class_id ?? null,
        };
        return true;
    }
};
exports.SupabaseAuthGuard = SupabaseAuthGuard;
exports.SupabaseAuthGuard = SupabaseAuthGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_1.SupabaseService,
        config_1.ConfigService])
], SupabaseAuthGuard);
//# sourceMappingURL=supabase-auth.guard.js.map