import {
  CalendarEvent,
  CalendarEventType,
  RoomChatMessage,
  RoomTeam,
  SchoolClass,
  SchoolMember,
  StudentCall,
  StudentSubjectDifficulty,
  StudentTopicGap,
  Subject,
  TeamMaterial,
} from '../types';

const CALENDAR_STORAGE_PREFIX = 'aprende_calendar_events_v1_';
const META_STORAGE_PREFIX = 'aprende_academic_meta_v1_';
const ROOM_TEAMS_STORAGE_PREFIX = 'aprende_room_teams_v2_';
const ROOM_CHAT_STORAGE_PREFIX = 'aprende_room_chat_v1_';
const ROOM_MATERIALS_STORAGE_PREFIX = 'aprende_room_materials_v1_';
export const CALENDAR_UPDATED_EVENT = 'aprende-calendar-updated';

interface StoredMetadata {
  classCodes: Record<string, string>;
  members: Record<
    string,
    {
      phone?: string;
      ra?: string;
      guardianName?: string;
      guardianPhone?: string;
      calls?: StudentCall[];
      negativePoints?: number;
    }
  >;
}

function getStorageKey(prefix: string, institutionId?: string): string {
  return `${prefix}${institutionId || 'default_institution'}`;
}

function safeReadJson<T>(key: string): T | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn('[academicDataStore] Erro ao salvar no localStorage:', err);
  }
}

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function formatDateISO(year: number, monthIndex0: number, day: number): string {
  const m = String(monthIndex0 + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function buildSeedCalendarEvents(): CalendarEvent[] {
  const now = new Date();
  const baseYear = Math.min(Math.max(now.getFullYear(), 2026), 2028);
  const baseMonth = now.getFullYear() >= 2026 && now.getFullYear() <= 2028 ? now.getMonth() : 10;

  return [
    {
      id: 'seed-exam-1',
      date: formatDateISO(baseYear, baseMonth, 18),
      type: 'exam',
      tag: 'Semana de Provas',
      observation: 'Início da Semana de Provas Bimestrais — todas as turmas.',
      createdBy: 'Administração',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'seed-exam-2',
      date: formatDateISO(baseYear, baseMonth, 19),
      type: 'exam',
      tag: 'Semana de Provas',
      observation: 'Provas de Ciências Exatas e Linguagens no período regular.',
      createdBy: 'Administração',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'seed-holiday-1',
      date: formatDateISO(baseYear, baseMonth, 20),
      type: 'holiday',
      tag: 'Feriado Escolar',
      observation: 'Feriado — Consciência Negra. Não haverá aulas presenciais nem online.',
      createdBy: 'Administração',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'seed-notice-1',
      date: formatDateISO(baseYear, baseMonth, 25),
      type: 'notice',
      tag: 'Aula Online',
      observation: 'Dia com aula 100% online devido à manutenção elétrica no prédio principal.',
      createdBy: 'Administração',
      createdAt: new Date().toISOString(),
    },
  ];
}

// ==========================================
// CALENDÁRIO ACADÊMICO COMPARTILHADO
// ==========================================

export function getCalendarEvents(institutionId?: string): CalendarEvent[] {
  const key = getStorageKey(CALENDAR_STORAGE_PREFIX, institutionId);
  const stored = safeReadJson<CalendarEvent[]>(key);
  if (stored && Array.isArray(stored)) {
    return stored;
  }
  const seed = buildSeedCalendarEvents();
  safeWriteJson(key, seed);
  return seed;
}

export function saveCalendarEvent(
  eventInput: {
    date: string;
    type: CalendarEventType;
    tag?: string;
    observation: string;
    createdBy?: string;
  },
  institutionId?: string,
): CalendarEvent[] {
  const current = getCalendarEvents(institutionId);
  const newEvent: CalendarEvent = {
    id: `cal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date: eventInput.date,
    type: eventInput.type,
    tag: eventInput.tag?.trim() || undefined,
    observation: eventInput.observation.trim(),
    createdBy: eventInput.createdBy || 'Administração',
    createdAt: new Date().toISOString(),
  };
  const updated = [...current, newEvent];
  safeWriteJson(getStorageKey(CALENDAR_STORAGE_PREFIX, institutionId), updated);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CALENDAR_UPDATED_EVENT));
  }
  return updated;
}

export function deleteCalendarEvent(
  eventId: string,
  institutionId?: string,
): CalendarEvent[] {
  const current = getCalendarEvents(institutionId);
  const updated = current.filter((ev) => ev.id !== eventId);
  safeWriteJson(getStorageKey(CALENDAR_STORAGE_PREFIX, institutionId), updated);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CALENDAR_UPDATED_EVENT));
  }
  return updated;
}

// ==========================================
// METADADOS DE TURMAS E MEMBROS
// ==========================================

function getStoredMetadata(institutionId?: string): StoredMetadata {
  const key = getStorageKey(META_STORAGE_PREFIX, institutionId);
  const stored = safeReadJson<StoredMetadata>(key);
  if (stored && typeof stored === 'object') {
    return {
      classCodes: stored.classCodes || {},
      members: stored.members || {},
    };
  }
  return { classCodes: {}, members: {} };
}

function saveStoredMetadata(meta: StoredMetadata, institutionId?: string): void {
  safeWriteJson(getStorageKey(META_STORAGE_PREFIX, institutionId), meta);
}

export function saveClassCode(
  classId: string,
  code: string,
  institutionId?: string,
): void {
  if (!classId || !code.trim()) return;
  const meta = getStoredMetadata(institutionId);
  meta.classCodes[classId] = code.trim().toUpperCase();
  saveStoredMetadata(meta, institutionId);
}

export function saveMemberMetadata(
  memberId: string,
  memberMeta: StoredMetadata['members'][string],
  institutionId?: string,
): void {
  if (!memberId) return;
  const meta = getStoredMetadata(institutionId);
  meta.members[memberId] = {
    ...(meta.members[memberId] || {}),
    ...memberMeta,
  };
  saveStoredMetadata(meta, institutionId);
}

export function generateDeterministicClassCode(
  cls: Pick<SchoolClass, 'id' | 'name' | 'shift'>,
  index: number,
): string {
  const words = cls.name
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const prefix =
    words.length >= 2
      ? `${words[0].slice(0, 2)}${words[1].slice(0, 1)}`.toUpperCase()
      : (words[0]?.slice(0, 3) || 'TRM').toUpperCase();
  const shiftLetter = cls.shift ? cls.shift.charAt(0).toUpperCase() : 'M';
  const suffixNum = String((hashString(cls.id) % 89) + 10 + index).slice(-2);
  return `${prefix}-${shiftLetter}${suffixNum}`;
}

export function enrichClasses(
  classes: SchoolClass[],
  institutionId?: string,
): SchoolClass[] {
  const meta = getStoredMetadata(institutionId);
  return classes.map((cls, idx) => ({
    ...cls,
    code:
      cls.code ||
      meta.classCodes[cls.id] ||
      generateDeterministicClassCode(cls, idx),
  }));
}

const SAMPLE_TEACHER_PHONES: Record<string, string> = {
  'teacher-1': '(11) 98412-3390',
  'teacher-2': '(11) 97234-8812',
  'teacher-3': '(11) 99651-4021',
};

const SAMPLE_STUDENT_META: Record<
  string,
  {
    ra: string;
    guardianName: string;
    guardianPhone: string;
    calls: StudentCall[];
  }
> = {
  'student-1': {
    ra: 'RA-20260104',
    guardianName: 'Helena Rodrigues',
    guardianPhone: '(11) 99123-4501',
    calls: [
      {
        id: 'call-s1-1',
        studentId: 'student-1',
        teacherName: 'Prof. Ricardo Costa',
        subjectName: 'História das Civilizações',
        title: 'Atraso recorrente na entrega de tarefas',
        description:
          'O aluno deixou de entregar duas listas de exercícios propostas para casa na última semana.',
        date: '2026-11-12',
        negativePoints: 2,
        status: 'ativo',
        category: 'dever_de_casa',
      },
    ],
  },
  'student-2': {
    ra: 'RA-20260118',
    guardianName: 'Marcos Santos',
    guardianPhone: '(11) 98765-1190',
    calls: [],
  },
  'student-3': {
    ra: 'RA-20260129',
    guardianName: 'Patrícia Oliveira',
    guardianPhone: '(11) 99442-7830',
    calls: [
      {
        id: 'call-s3-1',
        studentId: 'student-3',
        teacherName: 'Profa. Ana Lima',
        subjectName: 'Matemática — 1º Ano B',
        title: 'Não cumpriu com os deveres de casa',
        description:
          'O aluno não cumpriu com os deveres de casa pela 3ª vez consecutiva e acumulou atividades pendentes.',
        date: '2026-11-15',
        negativePoints: 4,
        status: 'ativo',
        category: 'dever_de_casa',
      },
      {
        id: 'call-s3-2',
        studentId: 'student-3',
        teacherName: 'Profa. Ana Lima',
        subjectName: 'Ciências — 1º Ano B',
        title: 'Desrespeito em sala de aula',
        description:
          'O aluno desrespeitou o colega durante apresentação de seminário e interrompeu a explicação.',
        date: '2026-11-16',
        negativePoints: 5,
        status: 'ativo',
        category: 'comportamento',
      },
    ],
  },
  'student-4': {
    ra: 'RA-20260142',
    guardianName: 'Cláudia Ferreira',
    guardianPhone: '(11) 98310-6422',
    calls: [
      {
        id: 'call-s4-1',
        studentId: 'student-4',
        teacherName: 'Profa. Ana Lima',
        subjectName: 'Matemática — 1º Ano C',
        title: 'Dificuldade persistente em exercícios práticos',
        description:
          'Apresentou dificuldade na resolução dos exercícios de frações e equações e pediu apoio complementar.',
        date: '2026-11-10',
        negativePoints: 1,
        status: 'ativo',
        category: 'desempenho',
      },
    ],
  },
  'student-5': {
    ra: 'RA-20260155',
    guardianName: 'Roberto Almeida',
    guardianPhone: '(11) 99558-2094',
    calls: [
      {
        id: 'call-s5-1',
        studentId: 'student-5',
        teacherName: 'Profa. Ana Lima',
        subjectName: 'Ciências — 1º Ano B',
        title: 'Não cumpriu deveres de casa e faltou à revisão',
        description:
          'O aluno não cumpriu com os deveres de casa da unidade 2 e não compareceu ao plantão de dúvidas.',
        date: '2026-11-14',
        negativePoints: 3,
        status: 'ativo',
        category: 'dever_de_casa',
      },
    ],
  },
};

function generateDeterministicPhone(id: string): string {
  const h = hashString(id);
  const mid = 91000 + (h % 8999);
  const end = 1000 + ((h >> 4) % 8999);
  return `(11) ${mid}-${end}`;
}

function generateDeterministicRA(id: string): string {
  const h = hashString(id);
  const num = String(1000 + (h % 8999));
  return `RA-2026${num}`;
}

export function normalizeTeacherSubjects(subjects: Subject[]): Subject[] {
  const legacyReplacements: Record<string, { name: string; code: string }> = {
    'cálculo diferencial e integral i': { name: 'Matemática — 1º Ano B', code: 'MAT-1B' },
    'calculo diferencial e integral i': { name: 'Matemática — 1º Ano B', code: 'MAT-1B' },
    'algoritmos e estruturas de dados': { name: 'Matemática — 1º Ano C', code: 'MAT-1C' },
    'história das civilizações': { name: 'Ciências — 1º Ano B', code: 'CIE-1B' },
    'historia das civilizacoes': { name: 'Ciências — 1º Ano B', code: 'CIE-1B' },
    'física geral ii': { name: 'Ciências — 2º Ano A', code: 'CIE-2A' },
    'fisica geral ii': { name: 'Ciências — 2º Ano A', code: 'CIE-2A' },
  };

  return subjects.map((sub) => {
    const key = sub.name.trim().toLowerCase();
    const match = legacyReplacements[key];
    if (!match) return sub;
    return {
      ...sub,
      name: match.name,
      code: match.code,
    };
  });
}

function getTopicsForSubjectName(subjectName: string): string[] {
  const lower = subjectName.toLowerCase();
  if (lower.includes('ciênc') || lower.includes('cienc')) {
    return ['Células e Organelas', 'Cadeias Alimentares', 'Reações Químicas', 'Ciclo da Água'];
  }
  return ['Equações do 1º Grau', 'Frações e Proporções', 'Leitura de Gráficos', 'Expressões Algébricas'];
}

function buildTopicGaps(
  member: SchoolMember,
  subjects: Subject[],
): StudentTopicGap[] {
  const enrolledSubjects = subjects.filter(
    (s) =>
      s.studentIds?.includes(member.id) ||
      member.subjectIds?.includes(s.id),
  );
  const sourceSubjects = enrolledSubjects.length > 0 ? enrolledSubjects : subjects.slice(0, 2);

  const gaps: StudentTopicGap[] = [];
  sourceSubjects.forEach((sub) => {
    const topics = getTopicsForSubjectName(sub.name);
    topics.forEach((topic, idx) => {
      const h = hashString(`${member.id}-${sub.id}-${topic}-${idx}`);
      const mod = h % 10;
      const level: StudentTopicGap['level'] =
        mod <= 3 ? 'Alta Dificuldade' : mod <= 6 ? 'Atenção' : 'Adequado';
      gaps.push({
        subjectId: sub.id,
        subjectName: sub.name,
        topic,
        level,
      });
    });
  });

  return gaps;
}

function buildDifficultSubjects(
  member: SchoolMember,
  subjects: Subject[],
  calls: StudentCall[],
): StudentSubjectDifficulty[] {
  const enrolledSubjects = subjects.filter(
    (s) =>
      s.studentIds?.includes(member.id) ||
      member.subjectIds?.includes(s.id),
  );

  const sourceSubjects =
    enrolledSubjects.length > 0 ? enrolledSubjects : subjects.slice(0, 3);

  return sourceSubjects
    .map((sub, index) => {
      const hasCallInSubject = calls.some(
        (c) =>
          c.status === 'ativo' &&
          c.subjectName.toLowerCase() === sub.name.toLowerCase(),
      );
      const h = hashString(`${member.id}-${sub.id}`);
      const baseGrade = hasCallInSubject
        ? 4.2 + (h % 18) / 10
        : 5.5 + ((h + index * 7) % 40) / 10;
      const clampedGrade = Math.min(9.8, Math.max(3.5, Number(baseGrade.toFixed(1))));
      const pendingActivities = hasCallInSubject ? 2 + (h % 3) : h % 2;

      const level: StudentSubjectDifficulty['level'] =
        clampedGrade < 6 || pendingActivities >= 3
          ? 'Alta Dificuldade'
          : clampedGrade < 7.2 || pendingActivities >= 1
            ? 'Atenção'
            : 'Adequado';

      return {
        subjectId: sub.id,
        subjectName: sub.name,
        subjectCode: sub.code,
        averageGrade: clampedGrade,
        pendingActivities,
        level,
      };
    })
    .sort((a, b) => a.averageGrade - b.averageGrade);
}

export function enrichSchoolMembers(
  members: SchoolMember[],
  subjects: Subject[],
  institutionId?: string,
): SchoolMember[] {
  const stored = getStoredMetadata(institutionId);

  return members.map((member) => {
    const custom = stored.members[member.id];

    if (member.role === 'teacher') {
      const phone =
        member.phone ||
        custom?.phone ||
        SAMPLE_TEACHER_PHONES[member.id] ||
        generateDeterministicPhone(member.id);
      return {
        ...member,
        phone,
      };
    }

    if (member.role === 'student') {
      const sample = SAMPLE_STUDENT_META[member.id];
      const ra =
        member.ra ||
        custom?.ra ||
        sample?.ra ||
        generateDeterministicRA(member.id);
      const guardianName =
        member.guardianName ||
        custom?.guardianName ||
        sample?.guardianName ||
        `Responsável de ${member.name.split(' ')[0]}`;
      const guardianPhone =
        member.guardianPhone ||
        custom?.guardianPhone ||
        sample?.guardianPhone ||
        generateDeterministicPhone(`${member.id}-guardian`);

      const calls: StudentCall[] =
        member.calls ??
        custom?.calls ??
        sample?.calls ??
        [];

      const activeCalls = calls.filter((c) => c.status === 'ativo');
      const computedNegativePoints =
        member.negativePoints ??
        custom?.negativePoints ??
        activeCalls.reduce((acc, c) => acc + (c.negativePoints || 0), 0);

      const difficultSubjects =
        member.difficultSubjects ??
        buildDifficultSubjects(member, subjects, calls);

      const topicGaps =
        member.topicGaps ??
        buildTopicGaps(member, subjects);

      return {
        ...member,
        ra,
        guardianName,
        guardianPhone,
        calls,
        activeCallsCount: activeCalls.length,
        negativePoints: computedNegativePoints,
        difficultSubjects,
        topicGaps,
      };
    }

    return member;
  });
}

// ==========================================
// SALAS, EQUIPES (SUBTURMAS) E PASTA DE MATERIAIS
// ==========================================

function buildSeedRoomTeams(subjects: Subject[]): RoomTeam[] {
  const nowIso = new Date().toISOString();
  const todayStr = new Date().toLocaleDateString('pt-BR');
  const seeded: RoomTeam[] = [];

  subjects.forEach((sub) => {
    const lower = sub.name.toLowerCase();
    const isScience = lower.includes('ciênc') || lower.includes('cienc');

    if (isScience) {
      seeded.push({
        id: `team-seed-celulas-${sub.id}`,
        subjectId: sub.id,
        name: 'Células e Ecossistemas',
        description:
          'Grupo de nivelamento em biologia celular, relações ecológicas e fluxo de energia.',
        topics: ['Células e Organelas', 'Cadeias Alimentares', 'Ciclo da Água'],
        studentIds: sub.studentIds.slice(0, 3),
        folderName: `Ciências — Células (${sub.code})`,
        folderUrl: 'https://drive.google.com',
        createdAt: nowIso,
        materials: [
          {
            id: `mat-cie-1-${sub.id}`,
            teamId: `team-seed-celulas-${sub.id}`,
            subjectId: sub.id,
            title: 'Atlas Visual da Célula Eucarionte (PDF)',
            description: 'Material ilustrado com organelas e funções celulares.',
            type: 'pdf',
            url: 'https://drive.google.com',
            topic: 'Células e Organelas',
            date: todayStr,
          },
          {
            id: `mat-cie-2-${sub.id}`,
            teamId: `team-seed-celulas-${sub.id}`,
            subjectId: sub.id,
            title: 'Guia Prático: Cadeias e Teias Alimentares',
            description: 'Roteiro de estudos e exercícios comentados.',
            type: 'doc',
            url: 'https://docs.google.com',
            topic: 'Cadeias Alimentares',
            date: todayStr,
          },
          {
            id: `mat-cie-3-${sub.id}`,
            teamId: `team-seed-celulas-${sub.id}`,
            subjectId: sub.id,
            title: 'Videoaula — Ciclo da Água e Ecossistemas',
            description: 'Explicação visual sobre equilíbrio ambiental.',
            type: 'youtube',
            url: 'https://www.youtube.com/watch?v=sohXPx_XZ6Y',
            topic: 'Ciclo da Água',
            date: todayStr,
            duration: '28 min',
          },
        ],
      });
    } else {
      seeded.push(
        {
          id: sub.id === 'sub-1' ? 'team-seed-equacoes' : `team-seed-equacoes-${sub.id}`,
          subjectId: sub.id,
          name: 'Nivelamento de Equações',
          description:
            'Subturma focada em resolução de equações do 1º grau, isolamento de incógnitas e interpretação de problemas.',
          topics: ['Equações do 1º Grau', 'Expressões Algébricas', 'Problemas Contextualizados'],
          studentIds: sub.studentIds.slice(0, 3),
          folderName: `Matemática — Equações (${sub.code})`,
          folderUrl: 'https://drive.google.com',
          createdAt: nowIso,
          materials: [
            {
              id: `mat-eq-1-${sub.id}`,
              teamId: sub.id === 'sub-1' ? 'team-seed-equacoes' : `team-seed-equacoes-${sub.id}`,
              subjectId: sub.id,
              title: 'Lista Guiada — Equações do 1º Grau (PDF)',
              description: 'Exercícios progressivos com gabarito comentado.',
              type: 'pdf',
              url: 'https://drive.google.com',
              topic: 'Equações do 1º Grau',
              date: todayStr,
            },
            {
              id: `mat-eq-2-${sub.id}`,
              teamId: sub.id === 'sub-1' ? 'team-seed-equacoes' : `team-seed-equacoes-${sub.id}`,
              subjectId: sub.id,
              title: 'Mapa Mental de Expressões Algébricas',
              description: 'Resumo visual de termos semelhantes e propriedades.',
              type: 'doc',
              url: 'https://docs.google.com',
              topic: 'Expressões Algébricas',
              date: todayStr,
            },
            {
              id: `mat-eq-3-${sub.id}`,
              teamId: sub.id === 'sub-1' ? 'team-seed-equacoes' : `team-seed-equacoes-${sub.id}`,
              subjectId: sub.id,
              title: 'Videoaula — Resolvendo Problemas com X',
              description: 'Passo a passo de interpretação de enunciados.',
              type: 'youtube',
              url: 'https://www.youtube.com/watch?v=riXcZT2ICjA',
              topic: 'Problemas Contextualizados',
              date: todayStr,
              duration: '24 min',
            },
          ],
        },
        {
          id: `team-seed-fracoes-${sub.id}`,
          subjectId: sub.id,
          name: 'Frações e Proporções',
          description:
            'Grupo de reforço para operações com frações, razões, porcentagens e leitura de gráficos.',
          topics: ['Frações e Proporções', 'Leitura de Gráficos', 'Regra de Três'],
          studentIds: sub.studentIds.slice(0, 2),
          folderName: `Matemática — Frações (${sub.code})`,
          folderUrl: 'https://drive.google.com',
          createdAt: nowIso,
          materials: [
            {
              id: `mat-fr-1-${sub.id}`,
              teamId: `team-seed-fracoes-${sub.id}`,
              subjectId: sub.id,
              title: 'Caderno de Frações e Porcentagens (PDF)',
              description: 'Atividades visuais de comparação e equivalência.',
              type: 'pdf',
              url: 'https://drive.google.com',
              topic: 'Frações e Proporções',
              date: todayStr,
            },
          ],
        },
      );
    }
  });

  return seeded;
}

function readStoredRoomTeams(institutionId?: string): RoomTeam[] {
  const key = getStorageKey(ROOM_TEAMS_STORAGE_PREFIX, institutionId);
  const stored = safeReadJson<RoomTeam[]>(key);
  return stored && Array.isArray(stored) ? stored : [];
}

function writeStoredRoomTeams(teams: RoomTeam[], institutionId?: string): RoomTeam[] {
  safeWriteJson(getStorageKey(ROOM_TEAMS_STORAGE_PREFIX, institutionId), teams);
  return teams;
}

export function getRoomTeams(subjects: Subject[], institutionId?: string): RoomTeam[] {
  const key = getStorageKey(ROOM_TEAMS_STORAGE_PREFIX, institutionId);
  const stored = safeReadJson<RoomTeam[]>(key);
  if (stored && Array.isArray(stored)) {
    return stored;
  }
  if (subjects.length === 0) {
    return [];
  }
  const seed = buildSeedRoomTeams(subjects);
  if (seed.length > 0) {
    writeStoredRoomTeams(seed, institutionId);
  }
  return seed;
}

export function getRoomTeamsBySubject(
  subjectId: string,
  subjects: Subject[],
  institutionId?: string,
): RoomTeam[] {
  const all = getRoomTeams(subjects, institutionId);
  return all.filter((t) => t.subjectId === subjectId);
}

// ==========================================
// LAZY LOADING: CHAT GERAL DA SALA & MATERIAIS
// ==========================================

export function getRoomChatMessages(
  roomId: string,
  roomName: string,
  teacherName: string,
  institutionId?: string,
): RoomChatMessage[] {
  const key = `${ROOM_CHAT_STORAGE_PREFIX}${institutionId || 'default'}_${roomId}`;
  const stored = safeReadJson<RoomChatMessage[]>(key);
  if (stored && Array.isArray(stored)) {
    return stored;
  }

  const now = Date.now();
  const seedMessages: RoomChatMessage[] = [
    {
      id: `msg-seed-1-${roomId}`,
      roomId,
      senderId: 'teacher-1',
      senderName: teacherName || 'Profa. Ana Lima',
      senderRole: 'teacher',
      text: `Bem-vindos ao canal geral de ${roomName}! Usem este espaço para dúvidas rápidas, avisos da semana e compartilhamento de arquivos.`,
      createdAt: new Date(now - 1000 * 60 * 140).toISOString(),
    },
    {
      id: `msg-seed-2-${roomId}`,
      roomId,
      senderId: 'student-1',
      senderName: 'Mateus Rodrigues',
      senderRole: 'student',
      text: 'Bom dia, professora! Os exercícios da lista de revisão já estão disponíveis na aba de Subturmas?',
      createdAt: new Date(now - 1000 * 60 * 95).toISOString(),
    },
    {
      id: `msg-seed-3-${roomId}`,
      roomId,
      senderId: 'teacher-1',
      senderName: teacherName || 'Profa. Ana Lima',
      senderRole: 'teacher',
      text: 'Sim, Mateus! Já deixei o roteiro de estudos anexado aqui também para facilitar o acesso.',
      createdAt: new Date(now - 1000 * 60 * 60).toISOString(),
      attachments: [
        {
          id: `att-seed-${roomId}`,
          name: `Roteiro_Semanal_${roomName.replace(/\s+/g, '_')}.pdf`,
          type: 'pdf',
          size: '420 KB',
          url: 'https://drive.google.com',
        },
      ],
    },
  ];

  safeWriteJson(key, seedMessages);
  return seedMessages;
}

export function addRoomChatMessage(
  roomId: string,
  message: Omit<RoomChatMessage, 'id' | 'createdAt'>,
  institutionId?: string,
): RoomChatMessage[] {
  const key = `${ROOM_CHAT_STORAGE_PREFIX}${institutionId || 'default'}_${roomId}`;
  const current = safeReadJson<RoomChatMessage[]>(key) || [];
  const nextMsg: RoomChatMessage = {
    ...message,
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  };
  const updated = [...current, nextMsg];
  safeWriteJson(key, updated);
  return updated;
}

export function getRoomMaterials(
  roomId: string,
  roomName?: string,
  institutionId?: string,
): TeamMaterial[] {
  const key = `${ROOM_MATERIALS_STORAGE_PREFIX}${institutionId || 'default'}_${roomId}`;
  const stored = safeReadJson<TeamMaterial[]>(key);
  if (stored && Array.isArray(stored)) {
    return stored;
  }

  const todayStr = new Date().toLocaleDateString('pt-BR');
  const seed: TeamMaterial[] = [
    {
      id: `rmat-1-${roomId}`,
      teamId: roomId,
      subjectId: roomId,
      title: `Plano de Estudos — ${roomName || 'Sala'}`,
      description: 'Cronograma de conteúdos e metas do bimestre.',
      type: 'pdf',
      url: 'https://drive.google.com',
      topic: 'Planejamento',
      date: todayStr,
    },
    {
      id: `rmat-2-${roomId}`,
      teamId: roomId,
      subjectId: roomId,
      title: 'Pasta Geral da Turma (Google Drive)',
      description: 'Repositório compartilhado com listas e slides das aulas.',
      type: 'folder',
      url: 'https://drive.google.com',
      topic: 'Materiais Gerais',
      date: todayStr,
    },
  ];

  safeWriteJson(key, seed);
  return seed;
}

export function addRoomGeneralMaterial(
  roomId: string,
  material: Omit<TeamMaterial, 'id' | 'teamId' | 'date'>,
  institutionId?: string,
): TeamMaterial[] {
  const key = `${ROOM_MATERIALS_STORAGE_PREFIX}${institutionId || 'default'}_${roomId}`;
  const current = safeReadJson<TeamMaterial[]>(key) || [];
  const newItem: TeamMaterial = {
    ...material,
    id: `rmat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    teamId: roomId,
    date: new Date().toLocaleDateString('pt-BR'),
  };
  const updated = [newItem, ...current];
  safeWriteJson(key, updated);
  return updated;
}

export function saveRoomTeam(
  team: Omit<RoomTeam, 'id' | 'createdAt' | 'materials'> & {
    id?: string;
    materials?: TeamMaterial[];
  },
  institutionId?: string,
): RoomTeam[] {
  const current = readStoredRoomTeams(institutionId);
  const existingIndex = team.id ? current.findIndex((t) => t.id === team.id) : -1;

  if (existingIndex >= 0) {
    const existing = current[existingIndex];
    const updatedTeam: RoomTeam = {
      ...existing,
      subjectId: team.subjectId,
      name: team.name.trim(),
      description: team.description?.trim() || '',
      topics: team.topics,
      studentIds: team.studentIds,
      folderName: team.folderName?.trim() || existing.folderName,
      folderUrl: team.folderUrl?.trim() || '',
      materials: team.materials ?? existing.materials,
    };
    const next = current.map((t, idx) => (idx === existingIndex ? updatedTeam : t));
    return writeStoredRoomTeams(next, institutionId);
  }

  const newTeam: RoomTeam = {
    id: team.id || `team-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    subjectId: team.subjectId,
    name: team.name.trim(),
    description: team.description?.trim() || '',
    topics: team.topics,
    studentIds: team.studentIds,
    folderName: team.folderName?.trim() || `Pasta de Material — ${team.name.trim()}`,
    folderUrl: team.folderUrl?.trim() || '',
    materials: team.materials || [],
    createdAt: new Date().toISOString(),
  };

  return writeStoredRoomTeams([newTeam, ...current], institutionId);
}

export function deleteRoomTeam(teamId: string, institutionId?: string): RoomTeam[] {
  const current = readStoredRoomTeams(institutionId);
  const next = current.filter((t) => t.id !== teamId);
  return writeStoredRoomTeams(next, institutionId);
}

export function updateTeamStudents(
  teamId: string,
  studentIds: string[],
  institutionId?: string,
): RoomTeam[] {
  const current = readStoredRoomTeams(institutionId);
  const next = current.map((t) =>
    t.id === teamId ? { ...t, studentIds: Array.from(new Set(studentIds)) } : t,
  );
  return writeStoredRoomTeams(next, institutionId);
}

export function updateTeamFolder(
  teamId: string,
  folderName: string,
  folderUrl: string,
  institutionId?: string,
): RoomTeam[] {
  const current = readStoredRoomTeams(institutionId);
  const next = current.map((t) =>
    t.id === teamId
      ? {
          ...t,
          folderName: folderName.trim() || `Pasta de Material — ${t.name}`,
          folderUrl: folderUrl.trim(),
        }
      : t,
  );
  return writeStoredRoomTeams(next, institutionId);
}

export function addTeamMaterial(
  teamId: string,
  material: Omit<TeamMaterial, 'id' | 'teamId' | 'date'>,
  institutionId?: string,
): RoomTeam[] {
  const current = readStoredRoomTeams(institutionId);
  const newMaterial: TeamMaterial = {
    ...material,
    id: `mat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    teamId,
    date: new Date().toLocaleDateString('pt-BR'),
  };
  const next = current.map((t) =>
    t.id === teamId ? { ...t, materials: [newMaterial, ...t.materials] } : t,
  );
  return writeStoredRoomTeams(next, institutionId);
}

export function deleteTeamMaterial(
  teamId: string,
  materialId: string,
  institutionId?: string,
): RoomTeam[] {
  const current = readStoredRoomTeams(institutionId);
  const next = current.map((t) =>
    t.id === teamId
      ? { ...t, materials: t.materials.filter((m) => m.id !== materialId) }
      : t,
  );
  return writeStoredRoomTeams(next, institutionId);
}
