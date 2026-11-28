import { AppRole } from './roles.decorator';
export interface AuthenticatedUser {
    id: string;
    name: string;
    email: string;
    role: AppRole;
    institutionId: string | null;
    classId: string | null;
}
export declare const CurrentUser: (...dataOrPipes: unknown[]) => ParameterDecorator;
