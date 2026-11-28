import { Activity, Exam, AuthUser, Subject, Lesson, SchoolMember, SchoolClass } from './types';

// ==========================================
// DADOS MOCK DE USUÁRIOS (para simular login)
// ==========================================
export const MOCK_USERS: AuthUser[] = [
  {
    id: 'admin-1',
    name: 'Carlos Mendes',
    email: 'carlos.mendes@escola.edu.br',
    role: 'admin',
    schoolName: 'Colégio Aprende+',
    schoolType: 'escola',
  },
  {
    id: 'teacher-1',
    name: 'Profa. Ana Lima',
    email: 'ana.lima@escola.edu.br',
    role: 'teacher',
    subjectIds: ['sub-1', 'sub-2', 'sub-3'],
  },
  {
    id: 'student-1',
    name: 'Mateus Rodrigues',
    email: 'mateus.rodrigues@aluno.escola.edu.br',
    role: 'student',
    enrolledSubjectIds: ['sub-1', 'sub-3'],
  },
];

// ==========================================
// DADOS MOCK DE TURMAS
// ==========================================
export const MOCK_CLASSES: SchoolClass[] = [
  { id: 'class-1', name: '1º Ano B', code: '1B-M', shift: 'Manhã' },
  { id: 'class-2', name: '1º Ano C', code: '1C-M', shift: 'Manhã' },
  { id: 'class-3', name: '2º Ano A', code: '2A-T', shift: 'Tarde' },
];

// ==========================================
// DADOS MOCK DE DISCIPLINAS
// ==========================================
export const MOCK_SUBJECTS: Subject[] = [
  {
    id: 'sub-1',
    classId: 'class-1',
    name: 'Matemática — 1º Ano B',
    code: 'MAT-1B',
    teacherId: 'teacher-1',
    teacherName: 'Profa. Ana Lima',
    studentIds: ['student-1', 'student-2', 'student-3', 'student-4'],
    color: 'orange',
  },
  {
    id: 'sub-2',
    classId: 'class-2',
    name: 'Matemática — 1º Ano C',
    code: 'MAT-1C',
    teacherId: 'teacher-1',
    teacherName: 'Profa. Ana Lima',
    studentIds: ['student-2', 'student-4', 'student-5'],
    color: 'blue',
  },
  {
    id: 'sub-3',
    classId: 'class-1',
    name: 'Ciências — 1º Ano B',
    code: 'CIE-1B',
    teacherId: 'teacher-1',
    teacherName: 'Profa. Ana Lima',
    studentIds: ['student-1', 'student-3', 'student-5'],
    color: 'emerald',
  },
  {
    id: 'sub-4',
    classId: 'class-3',
    name: 'Ciências — 2º Ano A',
    code: 'CIE-2A',
    teacherId: 'teacher-2',
    teacherName: 'Prof. Ricardo Costa',
    studentIds: ['student-4', 'student-5'],
    color: 'purple',
  },
];

// ==========================================
// DADOS MOCK DE AULAS
// ==========================================
export const MOCK_LESSONS: Lesson[] = [
  {
    id: 'lesson-1',
    subjectId: 'sub-1',
    subjectName: 'Matemática — 1º Ano B',
    title: 'Equações do 1º Grau e Resolução Passo a Passo',
    description: 'Nesta aula, revisamos o isolamento da incógnita, operações inversas e resolução de problemas contextualizados.',
    type: 'youtube',
    url: 'https://www.youtube.com/watch?v=riXcZT2ICjA',
    date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    duration: '38',
    thumbnail: 'https://img.youtube.com/vi/riXcZT2ICjA/maxresdefault.jpg',
  },
  {
    id: 'lesson-2',
    subjectId: 'sub-2',
    subjectName: 'Matemática — 1º Ano C',
    title: 'Frações, Razões e Proporções no Dia a Dia',
    description: 'Operações com frações, simplificação e regra de três simples aplicada a situações reais.',
    type: 'youtube',
    url: 'https://www.youtube.com/watch?v=5yfh5cf4-0U',
    date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    duration: '45',
    thumbnail: 'https://img.youtube.com/vi/5yfh5cf4-0U/maxresdefault.jpg',
  },
  {
    id: 'lesson-3',
    subjectId: 'sub-3',
    subjectName: 'Ciências — 1º Ano B',
    title: 'Células, Organelas e Fluxo de Energia',
    description: 'Exploraremos as diferenças entre células procariontes e eucariontes e o funcionamento das principais organelas.',
    type: 'youtube',
    url: 'https://www.youtube.com/watch?v=sohXPx_XZ6Y',
    date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    duration: '35',
    thumbnail: 'https://img.youtube.com/vi/sohXPx_XZ6Y/maxresdefault.jpg',
  },
];

// ==========================================
// DADOS MOCK DE MEMBROS DA ESCOLA
// ==========================================
export const MOCK_SCHOOL_MEMBERS: SchoolMember[] = [
  {
    id: 'teacher-1',
    name: 'Profa. Ana Lima',
    email: 'ana.lima@escola.edu.br',
    role: 'teacher',
    subjectIds: ['sub-1', 'sub-2', 'sub-3'],
    status: 'ativo',
    joinedAt: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'teacher-2',
    name: 'Prof. Ricardo Costa',
    email: 'ricardo.costa@escola.edu.br',
    role: 'teacher',
    subjectIds: ['sub-4'],
    status: 'ativo',
    joinedAt: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'student-1',
    name: 'Mateus Rodrigues',
    email: 'mateus.rodrigues@aluno.escola.edu.br',
    role: 'student',
    classId: 'class-1',
    subjectIds: ['sub-1', 'sub-3'],
    status: 'ativo',
    joinedAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'student-2',
    name: 'Beatriz Santos',
    email: 'beatriz.santos@aluno.escola.edu.br',
    role: 'student',
    classId: 'class-1',
    subjectIds: ['sub-1', 'sub-2'],
    status: 'ativo',
    joinedAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'student-3',
    name: 'Lucas Oliveira',
    email: 'lucas.oliveira@aluno.escola.edu.br',
    role: 'student',
    classId: 'class-1',
    subjectIds: ['sub-1', 'sub-3'],
    status: 'ativo',
    joinedAt: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'student-4',
    name: 'Marina Ferreira',
    email: 'marina.ferreira@aluno.escola.edu.br',
    role: 'student',
    classId: 'class-2',
    subjectIds: ['sub-1', 'sub-2', 'sub-4'],
    status: 'ativo',
    joinedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'student-5',
    name: 'Pedro Almeida',
    email: 'pedro.almeida@aluno.escola.edu.br',
    role: 'student',
    classId: 'class-2',
    subjectIds: ['sub-2', 'sub-3', 'sub-4'],
    status: 'ativo',
    joinedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

// ==========================================
// DADOS MOCK DE ATIVIDADES (existentes, expandidos)
// ==========================================
export const INITIAL_ACTIVITIES: Activity[] = [
  {
    id: '1',
    title: 'Nivelamento de Equações do 1º Grau',
    subject: 'Matemática — 1º Ano B',
    subjectId: 'sub-1',
    teacherId: 'teacher-1',
    targetType: 'team',
    targetId: 'team-seed-equacoes',
    targetName: 'Nivelamento de Equações',
    deadlineDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    status: 'Pendente',
    totalPoints: 10,
    questions: [
      {
        id: 'q1',
        type: 'multiple_choice',
        text: 'Qual é o valor de x na equação 3x - 6 = 9?',
        options: ['3', '5', '15', '1'],
        correctAnswer: ['5'],
        points: 5,
      },
      {
        id: 'q2',
        type: 'true_false',
        text: 'Em uma equação do 1º grau, somar o mesmo valor aos dois lados mantém a igualdade.',
        correctAnswer: true,
        points: 5,
      },
    ],
  },
  {
    id: '2',
    title: 'Células e Ecossistemas — Revisão',
    subject: 'Ciências — 1º Ano B',
    subjectId: 'sub-3',
    teacherId: 'teacher-1',
    targetType: 'team',
    targetId: 'team-seed-celulas',
    targetName: 'Células e Ecossistemas',
    deadlineDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    status: 'Pendente',
    totalPoints: 10,
    questions: [
      {
        id: 'h1',
        type: 'true_false',
        text: 'As mitocôndrias são responsáveis pela respiração celular e produção de ATP.',
        correctAnswer: true,
        points: 10,
      },
    ],
  },
];

// ==========================================
// DADOS MOCK DE PROVAS (existentes)
// ==========================================
export const INITIAL_EXAMS: Exam[] = [
  {
    id: 'e1',
    title: 'Avaliação Diagnóstica de Matemática',
    subject: 'Matemática — 1º Ano B',
    subjectId: 'sub-1',
    teacherId: 'teacher-1',
    duration: '90',
    questionsCount: 10,
    deadlineDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    weight: '3.0',
    image: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=800&auto=format&fit=crop&q=60',
    status: 'Disponível',
    questions: [
      {
        id: 'eq1',
        type: 'multiple_choice',
        text: 'Se 2x + 4 = 12, qual o valor de x?',
        options: ['2', '4', '6', '8'],
        correctAnswer: ['4'],
        points: 5,
      },
    ],
  },
  {
    id: 'e2-hist',
    title: 'Avaliação Mensal — Frações e Proporções',
    subject: 'Matemática — 1º Ano B',
    subjectId: 'sub-1',
    teacherId: 'teacher-1',
    duration: '60',
    questionsCount: 8,
    deadlineDate: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(),
    weight: '2.0',
    image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=60',
    status: 'Encerrada',
    grade: '7.8',
    submittedAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(),
    questions: [
      {
        id: 'eq2',
        type: 'multiple_choice',
        text: 'Qual fração é equivalente a 2/3?',
        options: ['4/6', '3/2', '2/6', '6/4'],
        correctAnswer: ['4/6'],
        points: 10,
      },
    ],
  },
  {
    id: 'e3-hist',
    title: 'Simulado de Biologia Celular',
    subject: 'Ciências — 1º Ano B',
    subjectId: 'sub-3',
    teacherId: 'teacher-1',
    duration: '60',
    questionsCount: 6,
    deadlineDate: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
    weight: '2.0',
    image: 'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?w=800&auto=format&fit=crop&q=60',
    status: 'Encerrada',
    grade: '8.4',
    submittedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
    questions: [
      {
        id: 'eq3',
        type: 'true_false',
        text: 'As células eucariontes possuem núcleo delimitado por envoltório nuclear.',
        correctAnswer: 'true',
        points: 10,
      },
    ],
  },
];
