import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AppRole } from './roles.decorator';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: AppRole;
  institutionId: string | null;
  classId: string | null;
}

/**
 * Extrai o usuário autenticado (populado pelo SupabaseAuthGuard) nos handlers do controller.
 * Exemplo: getProfile(@CurrentUser() user: AuthenticatedUser)
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser | undefined => {
    const request = ctx
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>();
    return request.user;
  },
);
