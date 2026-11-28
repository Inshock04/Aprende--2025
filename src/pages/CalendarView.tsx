import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
  Trash2,
  CalendarDays,
  BookOpen,
  Sun,
  Bell,
  Lock,
} from 'lucide-react';
import Header from '../components/layout/Header';
import { CalendarEvent, CalendarEventType, Notification, UserRole } from '../types';
import {
  CALENDAR_UPDATED_EVENT,
  deleteCalendarEvent,
  formatDateISO,
  getCalendarEvents,
  saveCalendarEvent,
} from '../lib/academicDataStore';

interface CalendarViewProps {
  userName: string;
  userRole?: UserRole;
  institutionId?: string;
  notifications: Notification[];
  onRemoveNotification: (id: string) => void;
  onMarkAsRead: (id: string) => void;
  onProfileClick: () => void;
  isDarkMode: boolean;
}

const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];
const DAYS_OF_WEEK = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const EVENT_TYPE_CONFIG: Record<
  CalendarEventType,
  {
    label: string;
    description: string;
    dotClass: string;
    badgeClass: string;
    quickTags: string[];
    icon: typeof BookOpen;
  }
> = {
  exam: {
    label: 'Provas',
    description: 'Semana de provas, simulados e avaliações',
    dotClass: 'bg-teal-300 ring-1 ring-teal-400/50',
    badgeClass: 'bg-teal-400/15 text-teal-400 border-teal-400/30',
    quickTags: ['Semana de Provas', 'Prova Bimestral', 'Simulado Geral'],
    icon: BookOpen,
  },
  holiday: {
    label: 'Feriado',
    description: 'Feriados escolares, férias e dias sem aulas',
    dotClass: 'bg-white border border-zinc-400',
    badgeClass: 'bg-white/15 text-zinc-200 border-white/25',
    quickTags: ['Feriado Escolar', 'Férias', 'Dia Sem Aula', 'Recesso'],
    icon: Sun,
  },
  notice: {
    label: 'Avisos e Observações',
    description: 'Aulas online, imprevistos, avisos e comunicados',
    dotClass: 'bg-orange-500',
    badgeClass: 'bg-orange-500/15 text-orange-500 border-orange-500/30',
    quickTags: ['Aula Online', 'Imprevisto', 'Aviso Importante', 'Reunião Pedagógica'],
    icon: Bell,
  },
};

function getInitialCalendarDate(): Date {
  const now = new Date();
  if (now.getFullYear() < 2026) return new Date(2026, 0, 1);
  if (now.getFullYear() > 2028) return new Date(2028, 0, 1);
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

function formatReadableDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return `${String(d).padStart(2, '0')} de ${MONTHS[m - 1]} de ${y}`;
}

export default function CalendarView({
  userName,
  userRole = 'student',
  institutionId,
  notifications,
  onRemoveNotification,
  onMarkAsRead,
  onProfileClick,
  isDarkMode,
}: CalendarViewProps) {
  const isAdmin = userRole === 'admin' || userRole === 'super_admin';

  // ==========================================
  // ESTADOS DO CALENDÁRIO
  // ==========================================
  const [currentDate, setCurrentDate] = useState<Date>(getInitialCalendarDate);
  const [events, setEvents] = useState<CalendarEvent[]>(() =>
    getCalendarEvents(institutionId),
  );
  const [selectedDateISO, setSelectedDateISO] = useState<string | null>(null);

  // Modal form states (apenas Admin)
  const [eventType, setEventType] = useState<CalendarEventType>('notice');
  const [eventTag, setEventTag] = useState<string>('');
  const [observation, setObservation] = useState<string>('');

  useEffect(() => {
    const syncEvents = () => setEvents(getCalendarEvents(institutionId));
    syncEvents();
    window.addEventListener(CALENDAR_UPDATED_EVENT, syncEvents);
    window.addEventListener('storage', syncEvents);
    return () => {
      window.removeEventListener(CALENDAR_UPDATED_EVENT, syncEvents);
      window.removeEventListener('storage', syncEvents);
    };
  }, [institutionId]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // ==========================================
  // NAVEGAÇÃO DE MESES
  // ==========================================
  const handlePrevMonth = () => {
    if (year === 2026 && month === 0) return;
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    if (year === 2028 && month === 0) return;
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // ==========================================
  // LÓGICA DE GERAÇÃO DE DIAS
  // ==========================================
  const getDaysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
  const getFirstDayOfMonth = (y: number, m: number) => new Date(y, m, 1).getDay();

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  const days: Array<number | null> = [];
  for (let i = 0; i < firstDay; i++) {
    days.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(i);
  }

  const eventsByDate = events.reduce<Record<string, CalendarEvent[]>>((acc, ev) => {
    if (!acc[ev.date]) acc[ev.date] = [];
    acc[ev.date].push(ev);
    return acc;
  }, {});

  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const currentMonthEvents = events
    .filter((ev) => ev.date.startsWith(monthPrefix))
    .sort((a, b) => a.date.localeCompare(b.date));

  const selectedDateEvents = selectedDateISO ? eventsByDate[selectedDateISO] || [] : [];

  const openDateByISO = (iso: string) => {
    setSelectedDateISO(iso);
    setEventType('notice');
    setEventTag('');
    setObservation('');
  };

  const handleOpenDateModal = (day: number) => {
    openDateByISO(formatDateISO(year, month, day));
  };

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !selectedDateISO || !observation.trim()) return;
    const updated = saveCalendarEvent(
      {
        date: selectedDateISO,
        type: eventType,
        tag: eventTag || EVENT_TYPE_CONFIG[eventType].label,
        observation,
        createdBy: userName || 'Administração',
      },
      institutionId,
    );
    setEvents(updated);
    setObservation('');
    setEventTag('');
  };

  const handleDeleteEvent = (eventId: string) => {
    if (!isAdmin) return;
    const updated = deleteCalendarEvent(eventId, institutionId);
    setEvents(updated);
  };

  // ==========================================
  // RENDERIZAÇÃO DO COMPONENTE
  // ==========================================
  return (
    <div className="animate-fade-in max-w-6xl mx-auto space-y-10 pb-12">
      {/* Cabeçalho */}
      <Header
        title="Calendário Acadêmico"
        subtitle={
          isAdmin
            ? 'Clique em qualquer data para marcar provas, feriados, aulas online e observações.'
            : 'Calendário oficial da instituição atualizado pela administração.'
        }
        userName={userName}
        userRole={userRole}
        onProfileClick={onProfileClick}
        notifications={notifications}
        onRemoveNotification={onRemoveNotification}
        onMarkAsRead={onMarkAsRead}
      />

      {/* Legenda dos Pingos */}
      <div
        className={`border rounded-2xl p-4 md:p-5 flex flex-wrap items-center gap-6 transition-all ${
          isDarkMode
            ? 'glass border-[var(--border)]'
            : 'bg-white border-zinc-200 shadow-sm'
        }`}
      >
        <span className="text-xs font-extrabold text-[var(--text-muted)]">
          Legenda do Calendário:
        </span>
        <div className="flex items-center gap-2.5">
          <span className={`w-3 h-3 rounded-full shrink-0 ${EVENT_TYPE_CONFIG.exam.dotClass}`} />
          <span className="text-xs font-bold text-[var(--text-main)]">
            Provas / Semana de Provas
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <span className={`w-3 h-3 rounded-full shrink-0 ${EVENT_TYPE_CONFIG.notice.dotClass}`} />
          <span className="text-xs font-bold text-[var(--text-main)]">
            Avisos, Imprevistos e Aula Online
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <span className={`w-3 h-3 rounded-full shrink-0 ${EVENT_TYPE_CONFIG.holiday.dotClass}`} />
          <span className="text-xs font-bold text-[var(--text-main)]">
            Feriados, Férias ou Dias sem Aula
          </span>
        </div>
      </div>

      {/* Grade do Calendário */}
      <div
        className={`border rounded-3xl p-6 md:p-10 shadow-2xl transition-all duration-300 ${
          isDarkMode
            ? 'glass border-[var(--border)]'
            : 'bg-white border-zinc-200/80 shadow-md'
        }`}
      >
        {/* Controles do Mês */}
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold text-orange-500 font-display">
            {MONTHS[month]} {year}
          </h2>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrevMonth}
              disabled={year === 2026 && month === 0}
              className={`p-3 border rounded-xl disabled:opacity-50 transition-all cursor-pointer ${
                isDarkMode
                  ? 'glass border-[var(--border)] hover:bg-white/5'
                  : 'bg-slate-50 border-zinc-200 hover:bg-zinc-100 text-zinc-700'
              }`}
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={handleNextMonth}
              disabled={year === 2028 && month === 0}
              className={`p-3 border rounded-xl disabled:opacity-50 transition-all cursor-pointer ${
                isDarkMode
                  ? 'glass border-[var(--border)] hover:bg-white/5'
                  : 'bg-slate-50 border-zinc-200 hover:bg-zinc-100 text-zinc-700'
              }`}
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>

        {/* Dias da Semana */}
        <div className="grid grid-cols-7 gap-2 md:gap-4 mb-4">
          {DAYS_OF_WEEK.map((day) => (
            <div
              key={day}
              className="text-center text-xs font-extrabold text-[var(--text-muted)] py-2"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Dias do Mês */}
        <div className="grid grid-cols-7 gap-2 md:gap-4">
          {days.map((day, idx) => {
            if (!day) {
              return <div key={idx} className="aspect-square border border-transparent" />;
            }

            const dateISO = formatDateISO(year, month, day);
            const dayEvents = eventsByDate[dateISO] || [];
            const hasEvents = dayEvents.length > 0;

            return (
              <button
                key={dateISO}
                type="button"
                onClick={() => handleOpenDateModal(day)}
                title={
                  hasEvents
                    ? dayEvents.map((e) => `${e.tag || EVENT_TYPE_CONFIG[e.type].label}: ${e.observation}`).join(' | ')
                    : isAdmin
                      ? 'Clique para marcar esta data'
                      : 'Clique para ver detalhes da data'
                }
                className={`aspect-square rounded-2xl border flex flex-col items-center justify-center p-1.5 md:p-2 relative transition-all cursor-pointer group ${
                  hasEvents
                    ? isDarkMode
                      ? 'border-orange-500/25 bg-white/[0.07] hover:border-orange-500/60'
                      : 'border-orange-500/30 bg-orange-50/40 hover:border-orange-500/60 hover:bg-white shadow-sm'
                    : isDarkMode
                      ? 'border-[var(--border)] bg-white/5 hover:border-orange-500/30'
                      : 'border-zinc-200 bg-slate-50/50 hover:border-orange-500/35 hover:bg-white shadow-sm'
                }`}
              >
                {isAdmin && (
                  <span className="hidden sm:flex absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity w-5 h-5 rounded-md bg-orange-500/15 text-orange-500 items-center justify-center">
                    <Plus size={12} />
                  </span>
                )}

                <span className="text-base md:text-lg font-bold group-hover:text-orange-500 transition-colors text-[var(--text-main)]">
                  {day}
                </span>

                {/* Pingos coloridos das marcações */}
                {hasEvents && (
                  <div className="flex items-center justify-center gap-1 mt-1.5 flex-wrap max-w-full">
                    {dayEvents.slice(0, 4).map((ev) => (
                      <span
                        key={ev.id}
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${EVENT_TYPE_CONFIG[ev.type].dotClass}`}
                      />
                    ))}
                    {dayEvents.length > 4 && (
                      <span className="text-xs font-extrabold text-[var(--text-muted)]">
                        +{dayEvents.length - 4}
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Resumo dos Eventos do Mês */}
      <div
        className={`border rounded-3xl p-6 md:p-8 space-y-5 transition-all ${
          isDarkMode
            ? 'glass border-[var(--border)]'
            : 'bg-white border-zinc-200 shadow-sm'
        }`}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold font-display flex items-center gap-2 text-[var(--text-main)]">
            <CalendarDays size={20} className="text-orange-500" />
            Agenda de {MONTHS[month]} {year}
          </h3>
          <span className="text-xs font-bold text-[var(--text-muted)]">
            {currentMonthEvents.length}{' '}
            {currentMonthEvents.length === 1 ? 'marcação' : 'marcações'}
          </span>
        </div>

        {currentMonthEvents.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)] font-medium py-4">
            Nenhuma data marcada para {MONTHS[month]}.{' '}
            {isAdmin && 'Clique em qualquer dia acima para adicionar uma observação, prova ou feriado.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {currentMonthEvents.map((ev) => {
              const cfg = EVENT_TYPE_CONFIG[ev.type];
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => openDateByISO(ev.date)}
                  className={`text-left p-4 rounded-2xl border flex items-start gap-3.5 transition-all cursor-pointer ${
                    isDarkMode
                      ? 'bg-white/5 border-white/5 hover:border-orange-500/30'
                      : 'bg-slate-50 border-zinc-200/70 hover:border-orange-500/30 hover:bg-white'
                  }`}
                >
                  <span className={`w-3 h-3 rounded-full mt-1.5 shrink-0 ${cfg.dotClass}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-xs font-extrabold text-orange-500">
                        {formatReadableDate(ev.date)}
                      </span>
                      <span
                        className={`text-xs font-extrabold px-2 py-0.5 rounded-full border ${
                          ev.type === 'holiday' && !isDarkMode
                            ? 'bg-zinc-200 text-zinc-700 border-zinc-300'
                            : cfg.badgeClass
                        }`}
                      >
                        {ev.tag || cfg.label}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-muted)] font-medium line-clamp-2">
                      {ev.observation}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* MODAL DE DATA (+ MARCAR DATA PARA ADMIN / VISUALIZAÇÃO PARA PROFESSOR E ALUNO) */}
      <AnimatePresence>
        {selectedDateISO && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`w-full max-w-lg max-h-[90vh] overflow-y-auto custom-scrollbar rounded-2xl p-7 md:p-8 relative border transition-all duration-300 ${
                isDarkMode
                  ? 'glass border-white/10 bg-zinc-900/95 backdrop-blur-xl'
                  : 'bg-white border-zinc-200 shadow-2xl'
              }`}
            >
              <button
                onClick={() => setSelectedDateISO(null)}
                className={`absolute top-6 right-6 transition-colors cursor-pointer ${
                  isDarkMode ? 'text-zinc-400 hover:text-white' : 'text-zinc-550 hover:text-zinc-950'
                }`}
              >
                <X size={20} />
              </button>

              <div className="mb-6 pr-8">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-500/10 text-orange-500 text-xs font-extrabold mb-2">
                  {isAdmin ? (
                    <>
                      <Plus size={12} /> + Marcar Data
                    </>
                  ) : (
                    <>
                      <Lock size={12} /> Visualização do Calendário
                    </>
                  )}
                </div>
                <h2 className="text-2xl font-bold font-display text-[var(--text-main)]">
                  {formatReadableDate(selectedDateISO)}
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-1 font-medium">
                  {isAdmin
                    ? 'Defina provas, feriados, aulas online ou observações visíveis para toda a escola.'
                    : 'Comunicados e datas oficiais definidas pela administração.'}
                </p>
              </div>

              {/* Marcações existentes na data */}
              <div className="space-y-3 mb-6">
                <h3 className="text-xs font-extrabold text-[var(--text-muted)]">
                  Marcações desta data ({selectedDateEvents.length})
                </h3>

                {selectedDateEvents.length === 0 ? (
                  <div
                    className={`p-4 rounded-2xl border border-dashed text-center text-xs font-medium text-[var(--text-muted)] ${
                      isDarkMode ? 'border-white/10 bg-white/[0.02]' : 'border-zinc-200 bg-slate-50'
                    }`}
                  >
                    Nenhuma marcação registrada nesta data ainda.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {selectedDateEvents.map((ev) => {
                      const cfg = EVENT_TYPE_CONFIG[ev.type];
                      return (
                        <div
                          key={ev.id}
                          className={`p-4 rounded-2xl border flex items-start justify-between gap-3 ${
                            isDarkMode
                              ? 'bg-white/5 border-white/10'
                              : 'bg-slate-50 border-zinc-200'
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <span className={`w-3 h-3 rounded-full mt-1 shrink-0 ${cfg.dotClass}`} />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-extrabold text-[var(--text-main)]">
                                  {cfg.label}
                                </span>
                                {ev.tag && ev.tag !== cfg.label && (
                                  <span
                                    className={`text-xs font-bold px-2 py-0.5 rounded-full border ${
                                      ev.type === 'holiday' && !isDarkMode
                                        ? 'bg-zinc-200 text-zinc-700 border-zinc-300'
                                        : cfg.badgeClass
                                    }`}
                                  >
                                    {ev.tag}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                                {ev.observation}
                              </p>
                            </div>
                          </div>

                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => handleDeleteEvent(ev.id)}
                              title="Remover marcação"
                              className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-colors shrink-0 cursor-pointer"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Formulário exclusivo do Administrador */}
              {isAdmin && (
                <form
                  onSubmit={handleAddEvent}
                  className={`pt-5 border-t space-y-4 ${
                    isDarkMode ? 'border-white/10' : 'border-zinc-200'
                  }`}
                >
                  <div className="space-y-2">
                    <label className="text-xs font-extrabold text-[var(--text-muted)]">
                      Escolher Opção
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {(['exam', 'holiday', 'notice'] as CalendarEventType[]).map((typeKey) => {
                        const cfg = EVENT_TYPE_CONFIG[typeKey];
                        const isSelected = eventType === typeKey;
                        return (
                          <button
                            key={typeKey}
                            type="button"
                            onClick={() => {
                              setEventType(typeKey);
                              setEventTag('');
                            }}
                            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                              isSelected
                                ? 'border-orange-500 bg-orange-500/10 ring-1 ring-orange-500/40'
                                : isDarkMode
                                  ? 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
                                  : 'border-zinc-200 bg-slate-50 hover:bg-white'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className={`w-3 h-3 rounded-full shrink-0 ${cfg.dotClass}`} />
                              <span className="text-xs font-extrabold text-[var(--text-main)]">
                                {cfg.label}
                              </span>
                            </div>
                            <span className="text-xs text-[var(--text-muted)] leading-tight">
                              {cfg.description}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Atalhos rápidos */}
                  <div className="space-y-2">
                    <label className="text-xs font-extrabold text-[var(--text-muted)]">
                      Etiqueta (Opcional)
                    </label>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {EVENT_TYPE_CONFIG[eventType].quickTags.map((tagOption) => (
                        <button
                          key={tagOption}
                          type="button"
                          onClick={() => setEventTag(tagOption)}
                          className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                            eventTag === tagOption
                              ? 'bg-orange-500 text-white border-orange-500'
                              : isDarkMode
                                ? 'bg-white/5 border-white/10 text-zinc-300 hover:border-orange-500/40'
                                : 'bg-slate-100 border-zinc-200 text-zinc-700 hover:border-orange-500/40'
                          }`}
                        >
                          {tagOption}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={eventTag}
                      onChange={(e) => setEventTag(e.target.value)}
                      placeholder="Ex: Aula Online, Feriado Escolar, Semana de Provas..."
                      className={`w-full border rounded-2xl py-2.5 px-4 text-sm transition-all focus:outline-none focus:border-orange-500/50 ${
                        isDarkMode
                          ? 'bg-black/40 border-white/10 text-white placeholder:text-zinc-600'
                          : 'bg-slate-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400'
                      }`}
                    />
                  </div>

                  {/* Observação */}
                  <div className="space-y-2">
                    <label className="text-xs font-extrabold text-[var(--text-muted)]">
                      Colocar Observação
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={observation}
                      onChange={(e) => setObservation(e.target.value)}
                      placeholder="Descreva os detalhes: horário de aula online, feriado, instruções da semana de provas ou aviso..."
                      className={`w-full border rounded-2xl py-3 px-4 text-sm transition-all focus:outline-none focus:border-orange-500/50 resize-none ${
                        isDarkMode
                          ? 'bg-black/40 border-white/10 text-white placeholder:text-zinc-600'
                          : 'bg-slate-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400'
                      }`}
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 bg-orange-600 hover:bg-orange-500 text-white font-extrabold rounded-2xl text-sm transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Plus size={18} />
                    Salvar Marcação na Data
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
