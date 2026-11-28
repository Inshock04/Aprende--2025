import {
  LayoutDashboard,
  FileText,
  Users,
  Settings,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  DoorOpen,
  X,
  CalendarDays,
  BarChart3,
  ClipboardCheck,
  Moon,
  Sun,
  GraduationCap,
  BookOpen,
  ShieldCheck,
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { UserRole } from '../../types';
import { roleTone } from '../../lib/roleTheme';
import LogoBrainIcon from '../ui/LogoBrainIcon';
import BrandMark from '../ui/BrandMark';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface SidebarProps {
  activeSection: string;
  setActiveSection: (section: string) => void;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  onCloseMobile?: () => void;
  onLogout?: () => void;
  onToggleTheme?: () => void;
  userRole: UserRole;
  userName: string;
  userEmail: string;
  isDarkMode: boolean;
  /** Só no modo demo: troca de perfil sem sair, mantendo os dados da demonstração. */
  onSwitchDemoRole?: (role: UserRole) => void;
}

const DEMO_ROLES: { role: UserRole; label: string; icon: typeof GraduationCap }[] = [
  { role: 'student', label: 'Aluno', icon: GraduationCap },
  { role: 'teacher', label: 'Professor', icon: BookOpen },
  { role: 'admin', label: 'Admin', icon: ShieldCheck },
];

const ROLE_LABEL: Record<string, string> = {
  admin: 'Administrador',
  super_admin: 'Administrador',
  teacher: 'Professor',
  student: 'Aluno',
};

export default function Sidebar({
  activeSection,
  setActiveSection,
  isCollapsed,
  setIsCollapsed,
  onCloseMobile,
  onLogout,
  onToggleTheme,
  userRole,
  userName,
  isDarkMode,
  onSwitchDemoRole,
}: SidebarProps) {
  const allMenuItems = [
    { id: 'dashboard', label: 'Central', icon: LayoutDashboard, group: 'main' },
    { id: 'lessons', label: userRole === 'teacher' ? 'Salas' : 'Aulas', icon: DoorOpen, group: 'main' },
    { id: 'diario', label: 'Diário de Classe', icon: ClipboardCheck, group: 'main' },
    { id: 'activities', label: 'Atividades', icon: FileText, group: 'main' },
    { id: 'calendar', label: 'Calendário', icon: CalendarDays, group: 'main' },
    { id: 'insights', label: 'Insights', icon: BarChart3, group: 'main' },
    { id: 'nivelamento', label: 'Nivelamento IA', icon: LogoBrainIcon, group: 'main' },
    { id: 'members', label: 'Membros', icon: Users, group: 'system' },
    { id: 'settings', label: 'Configurações', icon: Settings, group: 'system' },
  ];

  const tone = roleTone(userRole);

  const menuItems = allMenuItems.filter((item) => {
    // Alunos não acessam Membros nem o Diário de Classe docente
    if (userRole === 'student' && ['members', 'diario'].includes(item.id)) return false;
    // Admin gerencia a instituição; Aulas e Atividades são do dia a dia de professor e aluno
    if ((userRole === 'admin' || userRole === 'super_admin') && ['lessons', 'activities'].includes(item.id)) return false;
    return true;
  });

  const itemClass = (isActive: boolean) =>
    cn(
      'w-full flex items-center gap-3 rounded-lg text-sm transition-colors min-h-11',
      isCollapsed ? 'justify-center px-0' : 'px-3',
      isActive
        ? 'bg-surface-2 text-fg font-semibold'
        : 'text-muted hover:bg-surface-2 hover:text-fg',
    );

  const renderGroup = (group: string) => (
    <ul className="flex flex-col gap-0.5">
      {menuItems
        .filter((item) => item.group === group)
        .map((item) => {
          const isActive = activeSection === item.id;
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  setActiveSection(item.id);
                  onCloseMobile?.();
                }}
                aria-current={isActive ? 'page' : undefined}
                title={isCollapsed ? item.label : undefined}
                className={itemClass(isActive)}
              >
                <item.icon size={18} className={cn('shrink-0', isActive && tone.text)} />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            </li>
          );
        })}
    </ul>
  );

  return (
    <aside
      className={cn(
        'h-screen sticky top-0 flex flex-col bg-sidebar border-r border-line-soft px-3 py-5 transition-[width] duration-200',
        isCollapsed ? 'w-[76px]' : 'w-64',
      )}
    >
      <div className={cn('flex items-center mb-8 px-2', isCollapsed ? 'justify-center' : 'justify-between')}>
        <BrandMark compact={isCollapsed} />
        <button
          type="button"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className={cn(
            'hidden md:flex w-8 h-8 items-center justify-center rounded-md text-muted hover:text-fg hover:bg-surface-2',
            isCollapsed && 'absolute -right-4 top-5 bg-surface border border-line',
          )}
          aria-label={isCollapsed ? 'Expandir menu' : 'Recolher menu'}
          title={isCollapsed ? 'Expandir menu' : 'Recolher menu'}
        >
          {isCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="md:hidden p-2 text-muted hover:text-fg"
          aria-label="Fechar menu"
        >
          <X size={20} />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col gap-4" aria-label="Menu principal">
        {renderGroup('main')}
        <div className="h-px bg-line-soft mx-2" />
        {renderGroup('system')}
      </nav>

      <div className="mt-4 pt-4 border-t border-line-soft flex flex-col gap-0.5">
        {onSwitchDemoRole && (
          <div className="pb-3">
            {!isCollapsed && <p className="px-3 pb-2 text-xs text-muted">Ver a demonstração como</p>}
            <div
              role="radiogroup"
              aria-label="Trocar de perfil na demonstração"
              className={cn('grid gap-1', isCollapsed ? 'grid-cols-1' : 'grid-cols-3')}
            >
              {DEMO_ROLES.map((item) => {
                const itemTone = roleTone(item.role);
                const isActive = userRole === item.role || (item.role === 'admin' && userRole === 'super_admin');
                return (
                  <button
                    key={item.role}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    onClick={() => onSwitchDemoRole(item.role)}
                    title={isActive ? `Você está como ${item.label}` : `Trocar para ${item.label}`}
                    className={cn(
                      'flex flex-col items-center justify-center gap-1 rounded-lg py-2 text-xs transition-colors',
                      isActive
                        ? cn(itemTone.soft, itemTone.text, 'font-semibold')
                        : 'text-muted hover:bg-surface-2 hover:text-fg',
                    )}
                  >
                    <item.icon size={16} className="shrink-0" />
                    {!isCollapsed && <span>{item.label}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {!isCollapsed && (
          <div className="px-3 pb-3 leading-tight">
            <p className="text-sm font-semibold text-fg truncate">{userName}</p>
            <p className="text-xs mt-1 flex items-center gap-1.5 text-muted">
              <span className={cn('w-1.5 h-1.5 rounded-full bg-current', tone.text)} aria-hidden />
              <span className={tone.text}>{ROLE_LABEL[userRole] ?? 'Usuário'}</span>
            </p>
          </div>
        )}
        {onToggleTheme && (
          <button
            type="button"
            onClick={onToggleTheme}
            className={itemClass(false)}
            title={isCollapsed ? (isDarkMode ? 'Modo claro' : 'Modo escuro') : undefined}
          >
            {isDarkMode ? <Sun size={18} className="shrink-0" /> : <Moon size={18} className="shrink-0" />}
            {!isCollapsed && <span>{isDarkMode ? 'Modo claro' : 'Modo escuro'}</span>}
          </button>
        )}
        <button
          type="button"
          onClick={onLogout}
          className={cn(itemClass(false), 'hover:text-bad')}
          title={isCollapsed ? 'Sair' : undefined}
        >
          <LogOut size={18} className="shrink-0" />
          {!isCollapsed && <span>Sair</span>}
        </button>
      </div>
    </aside>
  );
}
