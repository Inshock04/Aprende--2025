import { SetMetadata } from '@nestjs/common';

export type AppRole = 'super_admin' | 'admin' | 'teacher' | 'student';

export const ROLES_KEY = 'roles';

/**
 * Define quais perfis de usuário podem acessar um controller ou rota específica.
 * Exemplo: @Roles('admin', 'teacher')
 */
export const Roles = (...roles: AppRole[]) => SetMetadata(ROLES_KEY, roles);
