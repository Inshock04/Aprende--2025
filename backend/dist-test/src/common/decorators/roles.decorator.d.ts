export type AppRole = 'super_admin' | 'admin' | 'teacher' | 'student';
export declare const ROLES_KEY = "roles";
export declare const Roles: (...roles: AppRole[]) => import("@nestjs/common").CustomDecorator<string>;
