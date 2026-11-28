import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { AuthenticatedUser } from '../decorators/current-user.decorator';
import { AppRole, ROLES_KEY } from '../decorators/roles.decorator';

/**
 * Valida se o perfil (`role`) do usuário autenticado tem permissão para acessar a rota.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly configService: ConfigService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<AppRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>();
    const authRequired =
      this.configService.get<boolean>('app.authRequired') ?? false;

    if (!request.user) {
      return !authRequired;
    }

    if (!requiredRoles.includes(request.user.role)) {
      throw new ForbiddenException(
        `Acesso negado para o perfil "${request.user.role}". Perfis permitidos: ${requiredRoles.join(', ')}.`,
      );
    }

    return true;
  }
}
