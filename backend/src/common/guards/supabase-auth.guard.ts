import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { AuthenticatedUser } from '../decorators/current-user.decorator';
import { AppRole } from '../decorators/roles.decorator';
import { SupabaseService } from '../../integrations/supabase/supabase.service';

/**
 * 📌 ONDE MEXER (Autenticação nas rotas da API):
 * - Em desenvolvimento (`AUTH_REQUIRED=false`), requisições sem header Authorization passam
 *   para facilitar testes locais; se um Bearer token for enviado, ele é validado normalmente.
 * - Em produção (`AUTH_REQUIRED=true` no backend/.env), o token JWT do Supabase Auth é obrigatório.
 */
@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly configService: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const authRequired =
      this.configService.get<boolean>('app.authRequired') ?? false;
    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthenticatedUser }>();
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      if (!authRequired) {
        return true;
      }
      throw new UnauthorizedException(
        'Token de autenticação ausente. Envie Authorization: Bearer <token>.',
      );
    }

    if (!this.supabaseService.isConfigured()) {
      if (!authRequired) {
        return true;
      }
      throw new UnauthorizedException(
        'Supabase não configurado no backend para validar o token JWT.',
      );
    }

    const token = authHeader.slice(7).trim();
    const client = this.supabaseService.getClient();
    const { data, error } = await client.auth.getUser(token);

    if (error || !data?.user) {
      throw new UnauthorizedException('Sessão inválida ou expirada.');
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
      role: (profile?.role || 'student') as AppRole,
      institutionId: profile?.institution_id ?? null,
      classId: profile?.class_id ?? null,
    };

    return true;
  }
}
