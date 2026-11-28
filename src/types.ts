// ==========================================
// TIPOS DE USUÁRIO E AUTENTICAÇÃO
// ==========================================
export type UserRole = 'super_admin' | 'admin' | 'teacher' | 'student';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  institutionId?: string;
  avatar?: string;
  // Específico de Admin
  schoolName?: string;
  schoolType?: 'faculdade' | 'escola' | 'cursinho';
  // Específico de Teacher
  subjectIds?: string[]; // disciplinas que leciona
  // Específico de Student
  enrolledSubjectIds?: string[]; // disciplinas matriculado
  classId?: string;
}

// ==========================================
// TIPOS ACADÊMICOS
// ==========================================
export interface SchoolClass {
  id: string;
  name: string;
  code?: string;
  shift: 'Manhã' | 'Tarde' | 'Noite' | 'Integral';
}

export interface Subject {
  id: string;
  classId?: string;
  name: string;
  code: string;
  teacherId: string;
  teacherName: string;
  studentIds: string[];
  color?: string; // cor de destaque do card
}

export type LessonType = 'youtube' | 'video' | 'pdf';
export type MaterialType = 'youtube' | 'video' | 'pdf' | 'doc' | 'link' | 'folder';

export interface Lesson {
  id: string;
  subjectId: string;
  subjectName: string;
  title: string;
  description: string;
  type: LessonType;
  url: string;
  date: string; // ISO string
  duration?: string; // em minutos
  thumbnail?: string;
  teamId?: string;
  topic?: string;
}

export interface TeamMaterial {
  id: string;
  teamId: string;
  subjectId: string;
  title: string;
  description?: string;
  type: MaterialType;
  url: string;
  topic?: string;
  date: string;
  duration?: string;
}

export interface RoomTeam {
  id: string;
  subjectId: string;
  name: string;
  description?: string;
  topics: string[];
  studentIds: string[];
  folderName?: string;
  folderUrl?: string;
  materials: TeamMaterial[];
  createdAt: string;
}

export interface StudentCall {
  id: string;
  studentId: string;
  teacherName: string;
  subjectName: string;
  title: string;
  description: string;
  date: string;
  negativePoints: number;
  status: 'ativo' | 'resolvido';
  category: 'dever_de_casa' | 'comportamento' | 'desempenho' | 'outro';
}

export interface StudentSubjectDifficulty {
  subjectId?: string;
  subjectName: string;
  subjectCode?: string;
  averageGrade: number;
  pendingActivities: number;
  level: 'Alta Dificuldade' | 'Atenção' | 'Adequado';
}

export interface StudentTopicGap {
  subjectId?: string;
  subjectName: string;
  topic: string;
  level: 'Alta Dificuldade' | 'Atenção' | 'Adequado';
}

export interface RoomChatAttachment {
  id: string;
  name: string;
  type: 'pdf' | 'doc' | 'image' | 'link';
  size?: string;
  url?: string;
}

export interface RoomChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  createdAt: string;
  attachments?: RoomChatAttachment[];
}

export interface SchoolMember {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  subjectIds?: string[];   // teacher: leciona / student: matriculado
  status: 'ativo' | 'inativo';
  joinedAt: string; // ISO string
  avatar?: string;
  classId?: string;
  phone?: string;
  ra?: string;
  guardianName?: string;
  guardianPhone?: string;
  negativePoints?: number;
  activeCallsCount?: number;
  calls?: StudentCall[];
  difficultSubjects?: StudentSubjectDifficulty[];
  topicGaps?: StudentTopicGap[];
}

// ==========================================
// TIPOS DE CALENDÁRIO ACADÊMICO
// ==========================================
export type CalendarEventType = 'exam' | 'holiday' | 'notice';

export interface CalendarEvent {
  id: string;
  date: string; // YYYY-MM-DD
  type: CalendarEventType; // 'exam' = Provas, 'holiday' = Feriado/Sem aula, 'notice' = Avisos e Observações
  tag?: string; // Ex: 'Semana de Provas', 'Feriado Escolar', 'Aula Online', 'Imprevisto'
  observation: string;
  createdBy?: string;
  createdAt: string;
}

// ==========================================
// TIPOS DE QUESTÕES E ATIVIDADES (Ecossistema D.3)
// ==========================================
export type QuestionType = 'multiple_choice' | 'true_false' | 'essay' | 'pad';

export interface Question {
  id: string;
  text: string;
  type: QuestionType;
  options?: string[];
  correctAnswer?: any;
  points: number;
}

export interface Activity {
  id: string;
  title: string;
  subjectId: string;
  teacherId: string;
  subject: string; // nome da disciplina (mantido pra facilidade no front)
  instructions?: string;
  startDate?: string;
  deadlineDate: string; // ISO string for calculation
  status: 'Pendente' | 'Em Aberto' | 'Prazo Crítico' | 'Concluída';
  questions: Question[];
  totalPoints: number;
  score?: number;
  createdAt?: string;
  targetType?: 'room' | 'team' | 'student';
  targetId?: string;
  targetName?: string;
  topics?: string[];
  difficulty?: 'Fácil' | 'Médio' | 'Difícil' | 'Misto';
  image?: string;
  allowConsultation?: boolean;
}

export interface PendingActivityCreation {
  openModal: boolean;
  mode?: 'activity' | 'exam';
  triggeredByAI?: boolean;
  subjectId?: string;
  targetType?: 'room' | 'team' | 'student';
  targetId?: string;
  targetName?: string;
  topics?: string[];
}

export interface ActivitySubmission {
  id: string;
  activityId: string;
  studentId: string;
  answers: Record<string, any>;
  score: number | null;
  status: 'submitted' | 'late' | 'graded';
  submittedAt: string;
}

export interface ExamSubmission {
  id: string;
  examId: string;
  studentId: string;
  answers: Record<string, any>;
  score: number | null;
  status: 'submitted' | 'late' | 'graded';
  submittedAt: string;
  teacherFeedback?: string; // Feedback from teacher
}

export interface Exam {
  id: string;
  title: string;
  subject: string;
  subjectId?: string;
  teacherId?: string;
  instructions?: string;
  duration: string; // in minutes (calculated from startDate → deadlineDate)
  questionsCount: number;
  startDate?: string; // ISO string for sync window start
  deadlineDate: string; // ISO string for sync window end
  weight: string;
  image: string;
  questions: Question[];
  /** Disponível = dentro da janela, Encerrada = prazo expirou sem realização, Concluída = aluno realizou */
  status: 'Disponível' | 'Encerrada' | 'Concluída';
  grade?: string;
  submittedAt?: string; // ISO string da data de entrega da submissão
  allowConsultation?: boolean;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  time: string;
  type: 'activity' | 'exam' | 'system' | 'lesson';
  read: boolean;
}

export interface UserProfile {
  name: string;
  email: string;
  role: string;
  avatar?: string;
}
