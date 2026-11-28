import type { UserRole } from '../types';

/**
 * Cor de identidade de cada perfil: aluno = laranja da marca, professor =
 * amarelo, administração = azul. Serve só para mostrar "quem é quem"
 * (seletor de perfil, avatar, item ativo do menu). Botões de ação continuam
 * no laranja da marca.
 *
 * As classes ficam escritas por extenso para o Tailwind encontrá-las.
 */
export interface RoleTone {
  label: string;
  text: string;
  soft: string;
  border: string;
}

const TONES: Record<'student' | 'teacher' | 'admin', RoleTone> = {
  student: {
    label: 'Aluno',
    text: 'text-role-student',
    soft: 'bg-role-student-soft',
    border: 'border-role-student',
  },
  teacher: {
    label: 'Professor',
    text: 'text-role-teacher',
    soft: 'bg-role-teacher-soft',
    border: 'border-role-teacher',
  },
  admin: {
    label: 'Administrador',
    text: 'text-role-admin',
    soft: 'bg-role-admin-soft',
    border: 'border-role-admin',
  },
};

export function roleTone(role?: UserRole | string | null): RoleTone {
  if (role === 'teacher') return TONES.teacher;
  if (role === 'admin' || role === 'super_admin') return TONES.admin;
  return TONES.student;
}
