import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BookOpen,
  Clock,
  Calendar,
  Plus,
  X,
  ExternalLink,
  AlertTriangle,
  PlayCircle,
  FileText,
  ChevronRight,
  Trash2,
  ArrowLeft,
  Users,
  FolderOpen,
  FolderPlus,
  Link as LinkIcon,
  Layers,
  Tag,
  Edit3,
  UserPlus,
  Check,
  Search,
  Video,
  FileSpreadsheet,
  MessageSquare,
  Paperclip,
  Send,
  Cloud,
  ChevronDown,
  Loader2,
  Eye,
} from 'lucide-react';
import Header from '../components/layout/Header';
import ConfirmationModal from '../components/ui/ConfirmationModal';
import {
  AuthUser,
  Lesson,
  MaterialType,
  Notification,
  RoomChatAttachment,
  RoomChatMessage,
  RoomTeam,
  SchoolMember,
  Subject,
  TeamMaterial,
} from '../types';
import {
  addRoomChatMessage,
  addRoomGeneralMaterial,
  addTeamMaterial,
  deleteRoomTeam,
  deleteTeamMaterial,
  getRoomChatMessages,
  getRoomMaterials,
  getRoomTeamsBySubject,
  saveRoomTeam,
  updateTeamFolder,
  updateTeamStudents,
} from '../lib/academicDataStore';

interface LessonsProps {
  lessons: Lesson[];
  subjects: Subject[];
  schoolMembers?: SchoolMember[];
  currentUser?: AuthUser | null;
  canCreate: boolean;
  onAddLesson: (lesson: Lesson) => void;
  onDeleteLesson: (lessonId: string) => void;
  userName: string;
  userRole?: string;
  notifications: Notification[];
  onRemoveNotification: (id: string) => void;
  onMarkAsRead: (id: string) => void;
  onProfileClick: () => void;
  selectedAdminSubjectId?: string | null;
  setSelectedAdminSubjectId?: (id: string | null) => void;
  onTriggerAIActivity?: (room: Subject, team: RoomTeam) => void;
  isDarkMode: boolean;
}

function getYoutubeId(url: string) {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return match && match[2].length === 11 ? match[2] : null;
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function getMaterialBadge(type: MaterialType) {
  switch (type) {
    case 'youtube':
      return { label: 'Videoaula', icon: PlayCircle, color: 'text-orange-500 bg-orange-500/10 border-orange-500/20' };
    case 'video':
      return { label: 'Vídeo', icon: Video, color: 'text-amber-500 bg-amber-500/10 border-amber-500/20' };
    case 'pdf':
      return { label: 'PDF / Slides', icon: FileText, color: 'text-rose-500 bg-rose-500/10 border-rose-500/20' };
    case 'doc':
      return { label: 'Documento', icon: FileSpreadsheet, color: 'text-blue-500 bg-blue-500/10 border-blue-500/20' };
    case 'folder':
      return { label: 'Pasta Drive', icon: FolderOpen, color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' };
    case 'link':
    default:
      return { label: 'Link Nuvem', icon: LinkIcon, color: 'text-purple-500 bg-purple-500/10 border-purple-500/20' };
  }
}

function BrainSynapseSparkIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9.5 4.5a3 3 0 0 0-3 3v.5a2.5 2.5 0 0 0-2 2.5 2.5 2.5 0 0 0 1 2 2.5 2.5 0 0 0 .5 4 3 3 0 0 0 3 2.5h.5V4.5Z" />
      <path d="M14.5 4.5a3 3 0 0 1 3 3v.5a2.5 2.5 0 0 1 2 2.5 2.5 2.5 0 0 1-1 2 2.5 2.5 0 0 1-.5 4 3 3 0 0 1-3 2.5H14V4.5Z" />
      <path d="M9.5 9.5h-2M9.5 13.5H8M14.5 10.5h2" />
      <circle cx="9.5" cy="9.5" r="0.8" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="13.5" r="0.8" fill="currentColor" stroke="none" />
      <path
        d="M19.2 1.8l.7 1.7 1.7.7-1.7.7-.7 1.7-.7-1.7-1.7-.7 1.7-.7.7-1.7Z"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  );
}

export default function Lessons({
  lessons,
  subjects,
  schoolMembers = [],
  currentUser,
  canCreate,
  userName,
  userRole,
  notifications,
  onRemoveNotification,
  onMarkAsRead,
  onProfileClick,
  selectedAdminSubjectId,
  setSelectedAdminSubjectId,
  onTriggerAIActivity,
  isDarkMode,
}: LessonsProps) {
  const institutionId = currentUser?.institutionId;
  const effectiveRole = currentUser?.role || userRole;
  const isTeacher = effectiveRole === 'teacher';
  const isStudent = effectiveRole === 'student';

  // Filtro por Professor: professor vê exclusivamente as matérias e turmas vinculadas a ele
  const teacherBoundSubjects = isTeacher
    ? subjects.filter(
        (s) =>
          s.teacherId === currentUser?.id ||
          (currentUser?.subjectIds ?? []).includes(s.id),
      )
    : subjects;

  // Navegação: Sala selecionada & Subturma selecionada
  const [localSelectedRoomId, setLocalSelectedRoomId] = useState<string | null>(null);
  const selectedRoomId =
    setSelectedAdminSubjectId !== undefined ? (selectedAdminSubjectId ?? null) : localSelectedRoomId;

  const [roomTab, setRoomTab] = useState<'chat' | 'participants' | 'materials' | 'subturmas'>('chat');
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [roomSearch, setRoomSearch] = useState('');

  // Estados com Lazy Loading: carregados SOMENTE ao clicar no card da sala
  const [isLoadingRoomData, setIsLoadingRoomData] = useState(false);
  const [loadedRoomId, setLoadedRoomId] = useState<string | null>(null);
  const [roomTeams, setRoomTeams] = useState<RoomTeam[]>([]);
  const [roomChatMessages, setRoomChatMessages] = useState<RoomChatMessage[]>([]);
  const [roomMaterials, setRoomMaterials] = useState<TeamMaterial[]>([]);

  // Chat Geral da Sala (estilo Teams)
  const [chatInput, setChatInput] = useState('');
  const [chatAttachments, setChatAttachments] = useState<RoomChatAttachment[]>([]);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Player YouTube & Confirmações de exclusão
  const [activePlayback, setActivePlayback] = useState<{ title: string; description: string; url: string } | null>(null);
  const [teamToDelete, setTeamToDelete] = useState<RoomTeam | null>(null);
  const [materialToDelete, setMaterialToDelete] = useState<TeamMaterial | null>(null);

  // Modal Criar / Editar Subturma
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<RoomTeam | null>(null);
  const [teamName, setTeamName] = useState('');
  const [teamDescription, setTeamDescription] = useState('');
  const [teamTopics, setTeamTopics] = useState<string[]>([]);
  const [topicInput, setTopicInput] = useState('');
  const [teamFolderName, setTeamFolderName] = useState('');
  const [teamFolderUrl, setTeamFolderUrl] = useState('');

  // Modais e estados de colapso dentro da Subturma
  const [isInsertStudentsOpen, setIsInsertStudentsOpen] = useState(false);
  const [allocateDraftIds, setAllocateDraftIds] = useState<string[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [isViewParticipantsOpen, setIsViewParticipantsOpen] = useState(false);
  const [isMaterialsCardOpen, setIsMaterialsCardOpen] = useState(false);
  const [isStudentsCardOpen, setIsStudentsCardOpen] = useState(false);
  const [expandedStudentIds, setExpandedStudentIds] = useState<string[]>([]);
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [folderNameDraft, setFolderNameDraft] = useState('');
  const [folderUrlDraft, setFolderUrlDraft] = useState('');

  // Modal Anexar Arquivos (Nuvem / Desacoplado do banco)
  const [isAttachModalOpen, setIsAttachModalOpen] = useState(false);
  const [attachTargetScope, setAttachTargetScope] = useState<'team' | 'room'>('team');
  const [matTitle, setMatTitle] = useState('');
  const [matType, setMatType] = useState<MaterialType>('pdf');
  const [matUrl, setMatUrl] = useState('');
  const [matTopic, setMatTopic] = useState('');

  const selectRoom = (roomId: string | null) => {
    setSelectedTeamId(null);
    setRoomTab('chat');
    setIsMaterialsCardOpen(false);
    setIsStudentsCardOpen(false);
    setExpandedStudentIds([]);
    if (setSelectedAdminSubjectId) {
      setSelectedAdminSubjectId(roomId);
    } else {
      setLocalSelectedRoomId(roomId);
    }
  };

  const activeRoom = teacherBoundSubjects.find((s) => s.id === selectedRoomId) || null;
  const activeTeam = roomTeams.find((t) => t.id === selectedTeamId && t.subjectId === activeRoom?.id) || null;

  // LAZY LOADING: só requisita mensagens, arquivos e subturmas quando uma sala é efetivamente aberta
  useEffect(() => {
    if (!activeRoom) {
      setLoadedRoomId(null);
      setRoomTeams([]);
      setRoomChatMessages([]);
      setRoomMaterials([]);
      return;
    }

    if (loadedRoomId === activeRoom.id) return;

    setIsLoadingRoomData(true);
    const timer = setTimeout(() => {
      const teamsData = getRoomTeamsBySubject(activeRoom.id, teacherBoundSubjects, institutionId);
      const visibleTeams =
        isStudent && currentUser?.id
          ? teamsData.filter((t) => t.studentIds.includes(currentUser.id))
          : teamsData;

      const chatData = getRoomChatMessages(
        activeRoom.id,
        activeRoom.name,
        activeRoom.teacherName,
        institutionId,
      );
      const materialsData = getRoomMaterials(activeRoom.id, activeRoom.name, institutionId);

      setRoomTeams(visibleTeams);
      setRoomChatMessages(chatData);
      setRoomMaterials(materialsData);
      setLoadedRoomId(activeRoom.id);
      setIsLoadingRoomData(false);
    }, 120);

    return () => clearTimeout(timer);
  }, [activeRoom?.id, institutionId]);

  useEffect(() => {
    if (selectedRoomId && teacherBoundSubjects.length > 0 && !teacherBoundSubjects.some((s) => s.id === selectedRoomId)) {
      selectRoom(null);
    }
  }, [selectedRoomId, teacherBoundSubjects]);

  useEffect(() => {
    if (roomTab === 'chat' && activeRoom) {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [roomChatMessages.length, roomTab, activeRoom?.id]);

  // Alunos matriculados em uma sala específica
  const getRoomStudents = (room: Subject): SchoolMember[] => {
    const memberMap = new Map<string, SchoolMember>();
    schoolMembers
      .filter(
        (m) =>
          m.role === 'student' &&
          (room.studentIds.includes(m.id) || (m.subjectIds ?? []).includes(room.id)),
      )
      .forEach((m) => memberMap.set(m.id, m));

    room.studentIds.forEach((sid) => {
      if (!memberMap.has(sid)) {
        const found = schoolMembers.find((m) => m.id === sid);
        if (found) memberMap.set(sid, found);
      }
    });

    return Array.from(memberMap.values());
  };

  // ==========================================
  // HANDLERS CHAT GERAL DA SALA (TEAMS)
  // ==========================================
  const handlePickChatFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const next: RoomChatAttachment[] = Array.from(files).map((f) => ({
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: f.name,
      type: f.name.endsWith('.pdf') ? 'pdf' : f.type.startsWith('image/') ? 'image' : 'doc',
      size: `${Math.max(1, Math.round(f.size / 1024))} KB`,
      url: 'https://drive.google.com',
    }));
    setChatAttachments((prev) => [...prev, ...next]);
    e.target.value = '';
  };

  const handleSendChatMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom || (!chatInput.trim() && chatAttachments.length === 0)) return;

    const updated = addRoomChatMessage(
      activeRoom.id,
      {
        roomId: activeRoom.id,
        senderId: currentUser?.id || 'teacher-1',
        senderName: userName || activeRoom.teacherName,
        senderRole: (effectiveRole as any) || 'teacher',
        text: chatInput.trim() || 'Anexo compartilhado no canal.',
        attachments: chatAttachments.length > 0 ? chatAttachments : undefined,
      },
      institutionId,
    );
    setRoomChatMessages(updated);
    setChatInput('');
    setChatAttachments([]);
  };

  // ==========================================
  // HANDLERS DE SUBTURMAS (NIVELAMENTO)
  // ==========================================
  const syncSubjectTeams = (allUpdated: RoomTeam[]) => {
    if (!activeRoom) return;
    const filtered = allUpdated.filter((t) => t.subjectId === activeRoom.id);
    setRoomTeams(
      isStudent && currentUser?.id
        ? filtered.filter((t) => t.studentIds.includes(currentUser.id))
        : filtered,
    );
  };

  const openCreateTeamModal = () => {
    setEditingTeam(null);
    setTeamName('');
    setTeamDescription('');
    setTeamTopics([]);
    setTopicInput('');
    setTeamFolderName('');
    setTeamFolderUrl('');
    setIsTeamModalOpen(true);
  };

  const openEditTeamModal = (team: RoomTeam) => {
    setEditingTeam(team);
    setTeamName(team.name);
    setTeamDescription(team.description || '');
    setTeamTopics(team.topics || []);
    setTopicInput('');
    setTeamFolderName(team.folderName || '');
    setTeamFolderUrl(team.folderUrl || '');
    setIsTeamModalOpen(true);
  };

  const handleAddTopicChip = () => {
    const rawParts = topicInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (rawParts.length === 0) return;
    setTeamTopics((prev) => Array.from(new Set([...prev, ...rawParts])));
    setTopicInput('');
  };

  const handleSaveTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom || !teamName.trim()) return;

    const pendingTopics = topicInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const finalTopics = Array.from(new Set([...teamTopics, ...pendingTopics]));

    const allUpdated = saveRoomTeam(
      {
        id: editingTeam?.id,
        subjectId: activeRoom.id,
        name: teamName.trim(),
        description: teamDescription.trim(),
        topics: finalTopics,
        studentIds: editingTeam?.studentIds || [],
        folderName: teamFolderName.trim() || `Drive — ${teamName.trim()}`,
        folderUrl: teamFolderUrl ? normalizeUrl(teamFolderUrl) : '',
      },
      institutionId,
    );

    syncSubjectTeams(allUpdated);
    setIsTeamModalOpen(false);
    setEditingTeam(null);
  };

  const handleConfirmDeleteTeam = () => {
    if (!teamToDelete) return;
    const allUpdated = deleteRoomTeam(teamToDelete.id, institutionId);
    syncSubjectTeams(allUpdated);
    if (selectedTeamId === teamToDelete.id) {
      setSelectedTeamId(null);
    }
    setTeamToDelete(null);
  };

  const openInsertStudentsModal = (team: RoomTeam) => {
    setAllocateDraftIds(team.studentIds || []);
    setStudentSearch('');
    setIsInsertStudentsOpen(true);
  };

  const handleSaveStudentAllocation = () => {
    if (!activeTeam) return;
    const allUpdated = updateTeamStudents(activeTeam.id, allocateDraftIds, institutionId);
    syncSubjectTeams(allUpdated);
    setIsInsertStudentsOpen(false);
  };

  const openFolderModal = (team: RoomTeam) => {
    setFolderNameDraft(team.folderName || `Drive — ${team.name}`);
    setFolderUrlDraft(team.folderUrl || '');
    setIsFolderModalOpen(true);
  };

  const handleSaveFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTeam) return;
    const allUpdated = updateTeamFolder(
      activeTeam.id,
      folderNameDraft,
      folderUrlDraft ? normalizeUrl(folderUrlDraft) : '',
      institutionId,
    );
    syncSubjectTeams(allUpdated);
    setIsFolderModalOpen(false);
  };

  const openAttachModal = (scope: 'team' | 'room', team?: RoomTeam) => {
    setAttachTargetScope(scope);
    setMatTitle('');
    setMatType('pdf');
    setMatUrl('');
    setMatTopic(team?.topics[0] || '');
    setIsAttachModalOpen(true);
  };

  const handleAddMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom || !matTitle.trim() || !matUrl.trim()) return;

    if (attachTargetScope === 'team' && activeTeam) {
      const allUpdated = addTeamMaterial(
        activeTeam.id,
        {
          subjectId: activeRoom.id,
          title: matTitle.trim(),
          type: matType,
          url: normalizeUrl(matUrl),
          topic: matTopic.trim() || undefined,
        },
        institutionId,
      );
      syncSubjectTeams(allUpdated);
    } else {
      const updatedRoomMats = addRoomGeneralMaterial(
        activeRoom.id,
        {
          subjectId: activeRoom.id,
          title: matTitle.trim(),
          type: matType,
          url: normalizeUrl(matUrl),
          topic: matTopic.trim() || 'Material Geral',
        },
        institutionId,
      );
      setRoomMaterials(updatedRoomMats);
    }

    setIsAttachModalOpen(false);
  };

  const handleConfirmDeleteMaterial = () => {
    if (!activeTeam || !materialToDelete) return;
    const allUpdated = deleteTeamMaterial(activeTeam.id, materialToDelete.id, institutionId);
    syncSubjectTeams(allUpdated);
    setMaterialToDelete(null);
  };

  const inputStyle = isDarkMode
    ? 'bg-zinc-900/90 border-white/10 text-white placeholder:text-zinc-500'
    : 'bg-slate-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400';

  const activeYoutubeId = activePlayback ? getYoutubeId(activePlayback.url) : null;

  const toggleStudentCardExpand = (studentId: string) => {
    setExpandedStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId],
    );
  };

  // ==========================================
  // NÍVEL 3: INTERIOR DA SUBTURMA
  // ==========================================
  const renderSubturmaDetailView = (room: Subject, team: RoomTeam) => {
    const roomStudents = getRoomStudents(room);
    const allocatedStudents = roomStudents.filter((st) => team.studentIds.includes(st.id));

    return (
      <div className="space-y-6 pb-8">
        {/* Cabeçalho da Subturma: Voltar em cima do título, Nome + Assuntos à esquerda, Editar + IA à direita */}
        <div
          className={`border rounded-3xl p-5 sm:p-6 space-y-4 ${
            isDarkMode ? 'glass border-[var(--border)]' : 'bg-white border-zinc-200 shadow-sm'
          }`}
        >
          {/* Botão Voltar para Subturmas acima do título */}
          <div>
            <button
              onClick={() => {
                setSelectedTeamId(null);
                setIsMaterialsCardOpen(false);
                setIsStudentsCardOpen(false);
                setExpandedStudentIds([]);
              }}
              className={`h-8 px-3 rounded-xl border font-bold text-xs inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                isDarkMode
                  ? 'bg-white/5 border-white/10 text-zinc-200 hover:bg-white/10'
                  : 'bg-slate-50 border-zinc-200 text-zinc-700 hover:bg-slate-100'
              }`}
            >
              <ArrowLeft size={13} />
              Voltar para Subturmas
            </button>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
            {/* Lado Esquerdo: Nome da Subturma, Descrição e Assuntos */}
            <div className="space-y-3 flex-1 min-w-0">
              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-extrabold font-display text-[var(--text-main)] leading-tight">
                  {team.name}
                </h2>
                {team.description && (
                  <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed max-w-2xl">
                    {team.description}
                  </p>
                )}
              </div>

              {team.topics.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-xs font-extrabold text-[var(--text-muted)] mr-1 flex items-center gap-1">
                    <Tag size={11} className="text-orange-500" />
                    Assuntos:
                  </span>
                  {team.topics.map((topic) => (
                    <span
                      key={topic}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                        isDarkMode ? 'bg-white/5 border-white/10 text-zinc-200' : 'bg-slate-50 border-zinc-200 text-zinc-700'
                      }`}
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Lado Direito: Editar Subturma + Gerar Atividades por IA */}
            {canCreate && (
              <div className="flex flex-wrap items-center gap-2.5 shrink-0 lg:justify-end">
                <button
                  onClick={() => openEditTeamModal(team)}
                  className={`h-9 px-3.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    isDarkMode
                      ? 'bg-white/5 border-white/10 text-zinc-200 hover:bg-white/10'
                      : 'bg-slate-50 border-zinc-200 text-zinc-700 hover:bg-slate-100'
                  }`}
                >
                  <Edit3 size={13} className="text-orange-500" />
                  Editar Subturma
                </button>

                <motion.button


                  onClick={() => onTriggerAIActivity?.(room, team)}
                  className="relative h-9 px-4 rounded-xl bg-orange-500 text-white font-extrabold text-xs flex items-center gap-2 shadow-lg cursor-pointer overflow-hidden"
                >
                  <span className="relative flex items-center justify-center">
                    <span className="absolute inset-0 rounded-full bg-white/40 animate-ping opacity-40" />
                    <BrainSynapseSparkIcon className="w-4 h-4 relative z-10" />
                  </span>
                  <span>Gerar atividades com base nas dificuldades dos alunos</span>
                </motion.button>
              </div>
            )}
          </div>
        </div>

        {/* Layout 2 Colunas: Esquerda (Material de Aula) | Direita (Alunos da Subturma) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LADO ESQUERDO — CARD DE MATERIAIS (Abrir e Fechar) */}
          <div
            className={`lg:col-span-5 border rounded-3xl overflow-hidden transition-all ${
              isDarkMode ? 'bg-black/25 border-white/10' : 'bg-white border-zinc-200 shadow-sm'
            }`}
          >
            {/* Cabeçalho clicável para abrir/fechar */}
            <div
              onClick={() => setIsMaterialsCardOpen((prev) => !prev)}
              className="p-5 flex items-center justify-between gap-3 cursor-pointer select-none hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center border border-emerald-500/20 shrink-0">
                  <FolderOpen size={18} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-emerald-500">
                      GOOGLE DRIVE
                    </span>
                  </div>
                  <h4 className="text-sm font-extrabold text-[var(--text-main)] truncate">
                    MATERIAL DE AULA ({team.materials.length})
                  </h4>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {canCreate && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openFolderModal(team);
                    }}
                    className="text-xs font-extrabold text-orange-500 hover:underline px-2 py-1 cursor-pointer"
                  >
                    Gerenciar
                  </button>
                )}
                <span
                  className={`w-8 h-8 rounded-xl border flex items-center justify-center text-[var(--text-muted)] transition-transform duration-200 ${
                    isDarkMode ? 'border-white/10 bg-white/5' : 'border-zinc-200 bg-slate-50'
                  } ${isMaterialsCardOpen ? 'rotate-180' : ''}`}
                >
                  <ChevronDown size={15} />
                </span>
              </div>
            </div>

            <AnimatePresence initial={false}>
              {isMaterialsCardOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden border-t border-[var(--border)]"
                >
                  <div className="p-5 space-y-4">
                    {/* Selo GOOGLE DRIVE + NOME DA PASTA */}
                    <div
                      className={`rounded-2xl p-3 border flex items-center justify-between gap-2 ${
                        isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-zinc-200'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                          <Cloud size={15} />
                        </div>
                        <div className="min-w-0">
                          <span className="inline-flex items-center gap-1 text-xs font-extrabold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500">
                            GOOGLE DRIVE
                          </span>
                          <p className="text-xs font-bold text-[var(--text-main)] truncate mt-0.5">
                            {team.folderName || `Pasta — ${team.name}`}
                          </p>
                        </div>
                      </div>
                      {team.folderUrl && (
                        <a
                          href={team.folderUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 rounded-lg text-orange-500 hover:bg-orange-500/10 shrink-0"
                          title="Abrir pasta no Google Drive"
                        >
                          <ExternalLink size={14} />
                        </a>
                      )}
                    </div>

                    {/* Lista Compacta de Materiais */}
                    {team.materials.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)] text-center py-4">
                        Nenhum arquivo vinculado na nuvem ainda.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar pr-1">
                        {team.materials.map((mat) => {
                          const badge = getMaterialBadge(mat.type);
                          const BadgeIcon = badge.icon;
                          const ytId = mat.type === 'youtube' ? getYoutubeId(mat.url) : null;

                          return (
                            <div
                              key={mat.id}
                              className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border ${
                                isDarkMode ? 'bg-white/5 border-white/5' : 'bg-slate-50 border-zinc-200/80'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${badge.color}`}>
                                  <BadgeIcon size={14} />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-bold text-[var(--text-main)] truncate">{mat.title}</p>
                                  <p className="text-xs text-[var(--text-muted)] truncate">
                                    {mat.topic || badge.label}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                {mat.type === 'youtube' && ytId ? (
                                  <button
                                    onClick={() =>
                                      setActivePlayback({
                                        title: mat.title,
                                        description: mat.description || '',
                                        url: mat.url,
                                      })
                                    }
                                    className="p-1.5 rounded-lg text-orange-500 hover:bg-orange-500/10 cursor-pointer"
                                    title="Assistir"
                                  >
                                    <PlayCircle size={15} />
                                  </button>
                                ) : (
                                  <a
                                    href={mat.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="p-1.5 rounded-lg text-orange-500 hover:bg-orange-500/10"
                                    title="Abrir na nuvem"
                                  >
                                    <ExternalLink size={14} />
                                  </a>
                                )}
                                {canCreate && (
                                  <button
                                    onClick={() => setMaterialToDelete(mat)}
                                    className="p-1.5 rounded-lg text-zinc-400 hover:text-red-500 hover:bg-red-500/10 cursor-pointer"
                                    title="Remover"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Botão ANEXAR ARQUIVOS */}
                    {canCreate && (
                      <button
                        onClick={() => openAttachModal('team', team)}
                        className="w-full h-10 rounded-xl sidebar-grad text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                      >
                        <Cloud size={15} />
                        ANEXAR ARQUIVOS
                      </button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* LADO DIREITO — CARD DE ALUNOS (Minimizado e Expandido ao Clicar) */}
          <div
            className={`lg:col-span-7 border rounded-3xl overflow-hidden transition-all ${
              isDarkMode ? 'glass border-[var(--border)]' : 'bg-white border-zinc-200 shadow-sm'
            }`}
          >
            {/* Cabeçalho clicável do Card de Participantes */}
            <div
              onClick={() => setIsStudentsCardOpen((prev) => !prev)}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer select-none hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-orange-500/15 text-orange-500 flex items-center justify-center border border-orange-500/20 shrink-0">
                  <Users size={18} />
                </div>
                <div>
                  <span className="text-xs font-extrabold text-orange-500">
                    Gestão de Participantes
                  </span>
                  <h3 className="text-base font-extrabold font-display text-[var(--text-main)]">
                    Alunos da Subturma ({allocatedStudents.length})
                  </h3>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2" onClick={(e) => e.stopPropagation()}>
                {canCreate && (
                  <button
                    onClick={() => openInsertStudentsModal(team)}
                    className="h-9 px-3.5 rounded-xl sidebar-grad text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <UserPlus size={14} />
                    Inserir Alunos
                  </button>
                )}
                <button
                  onClick={() => setIsStudentsCardOpen((prev) => !prev)}
                  className={`h-9 px-3.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    isDarkMode
                      ? 'bg-white/5 border-white/10 text-zinc-200 hover:bg-white/10'
                      : 'bg-slate-50 border-zinc-200 text-zinc-800 hover:bg-slate-100'
                  }`}
                >
                  <Eye size={14} className="text-orange-500" />
                  Ver Participantes
                  <ChevronDown
                    size={14}
                    className={`transition-transform duration-200 ${isStudentsCardOpen ? 'rotate-180' : ''}`}
                  />
                </button>
              </div>
            </div>

            <AnimatePresence initial={false}>
              {isStudentsCardOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden border-t border-[var(--border)]"
                >
                  <div className="p-5">
                    {allocatedStudents.length === 0 ? (
                      <div className="py-8 text-center space-y-2">
                        <p className="text-sm font-bold text-[var(--text-main)]">
                          Nenhum participante alocado nesta subturma
                        </p>
                        <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                          Clique em &ldquo;Inserir Alunos&rdquo; para visualizar os gaps por assunto e selecionar os estudantes.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {allocatedStudents.map((st) => {
                          const isStudentExpanded = expandedStudentIds.includes(st.id);
                          const relevantGaps = (st.topicGaps || []).filter(
                            (g) => g.subjectId === room.id && g.level !== 'Adequado',
                          );

                          return (
                            <div
                              key={st.id}
                              onClick={() => toggleStudentCardExpand(st.id)}
                              className={`rounded-2xl border transition-all cursor-pointer overflow-hidden ${
                                isDarkMode
                                  ? 'bg-white/[0.03] border-white/10 hover:border-orange-500/30'
                                  : 'bg-slate-50 border-zinc-200 hover:border-orange-500/40'
                              }`}
                            >
                              {/* Linha Minimizada do Aluno */}
                              <div className="px-4 py-3 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="w-8 h-8 rounded-lg bg-orange-500/15 text-orange-500 flex items-center justify-center font-extrabold text-xs shrink-0">
                                    {st.name.charAt(0).toUpperCase()}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-sm font-bold text-[var(--text-main)] truncate">{st.name}</p>
                                    {!isStudentExpanded && (
                                      <p className="text-xs text-[var(--text-muted)] truncate">
                                        {relevantGaps.length > 0
                                          ? `${relevantGaps.length} assunto(s) com atenção • Clique para ver detalhes`
                                          : 'Clique para expandir informações'}
                                      </p>
                                    )}
                                  </div>
                                </div>
                                <ChevronDown
                                  size={15}
                                  className={`text-[var(--text-muted)] shrink-0 transition-transform duration-200 ${
                                    isStudentExpanded ? 'rotate-180 text-orange-500' : ''
                                  }`}
                                />
                              </div>

                              {/* Área Expandida ao Clicar no Aluno */}
                              <AnimatePresence initial={false}>
                                {isStudentExpanded && (
                                  <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ duration: 0.18 }}
                                    className="overflow-hidden border-t border-[var(--border)]"
                                  >
                                    <div className="px-4 py-3 space-y-2.5 bg-black/[0.02] dark:bg-black/20">
                                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)] font-semibold">
                                        <span>{st.ra || 'Sem RA'}</span>
                                        <span>{st.email}</span>
                                      </div>

                                      {relevantGaps.length > 0 ? (
                                        <div className="flex flex-wrap gap-1.5">
                                          {relevantGaps.map((gap) => (
                                            <span
                                              key={gap.topic}
                                              className={`text-xs font-bold px-2.5 py-0.5 rounded-md border ${
                                                gap.level === 'Alta Dificuldade'
                                                  ? 'bg-red-500/10 border-red-500/25 text-red-500'
                                                  : 'bg-amber-500/10 border-amber-500/25 text-amber-500'
                                              }`}
                                            >
                                              {gap.topic}
                                            </span>
                                          ))}
                                        </div>
                                      ) : (
                                        <p className="text-xs text-emerald-500 font-bold">
                                          Sem dificuldades críticas registradas nesta disciplina.
                                        </p>
                                      )}
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* MODAL "INSERIR ALUNOS" (Nome + Resumo visual dos Gaps por assunto) */}
        <AnimatePresence>
          {isInsertStudentsOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsInsertStudentsOpen(false)}
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              />
              <motion.div
                initial={{ scale: 0.95, opacity: 0, y: 10 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 10 }}
                className="bg-[var(--bg-card)] border border-[var(--border)] w-full max-w-2xl rounded-3xl p-6 relative z-10 shadow-2xl flex flex-col gap-4 max-h-[88vh]"
              >
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-lg font-extrabold font-display text-[var(--text-main)]">
                      Inserir Alunos na Subturma
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      Analise os gaps por assunto para decidir a alocação em &ldquo;{team.name}&rdquo;.
                    </p>
                  </div>
                  <button
                    onClick={() => setIsInsertStudentsOpen(false)}
                    className="p-2 text-[var(--text-muted)] hover:text-[var(--text-main)] rounded-lg cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="relative">
                  <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Buscar aluno por nome..."
                    className={`w-full border rounded-xl py-2 pl-9 pr-4 text-xs font-medium focus:outline-none focus:border-orange-500/50 ${inputStyle}`}
                  />
                </div>

                <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 custom-scrollbar">
                  {roomStudents
                    .filter((st) => st.name.toLowerCase().includes(studentSearch.trim().toLowerCase()))
                    .map((st) => {
                      const checked = allocateDraftIds.includes(st.id);
                      const gaps = (st.topicGaps || []).filter((g) => g.subjectId === room.id);

                      return (
                        <div
                          key={st.id}
                          onClick={() =>
                            setAllocateDraftIds((prev) =>
                              prev.includes(st.id) ? prev.filter((id) => id !== st.id) : [...prev, st.id],
                            )
                          }
                          className={`p-3.5 rounded-2xl border cursor-pointer transition-all space-y-2 ${
                            checked
                              ? 'border-orange-500/50 bg-orange-500/10'
                              : isDarkMode
                                ? 'border-white/10 bg-white/[0.03] hover:border-white/20'
                                : 'border-zinc-200 bg-slate-50 hover:border-zinc-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-8 h-8 rounded-lg bg-orange-500/15 text-orange-500 flex items-center justify-center font-extrabold text-xs shrink-0">
                                {st.name.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <p className="text-sm font-bold text-[var(--text-main)]">{st.name}</p>
                                <p className="text-xs text-[var(--text-muted)]">{st.ra || st.email}</p>
                              </div>
                            </div>
                            <div
                              className={`w-6 h-6 rounded-lg flex items-center justify-center border shrink-0 ${
                                checked
                                  ? 'bg-orange-500 border-orange-500 text-white'
                                  : 'border-[var(--border)] text-transparent'
                              }`}
                            >
                              <Check size={14} />
                            </div>
                          </div>

                          {/* Resumo visual simples dos Gaps separados por assunto */}
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <span className="text-xs font-extrabold text-[var(--text-muted)] mr-1">
                              Gaps:
                            </span>
                            {gaps.length === 0 ? (
                              <span className="text-xs text-[var(--text-muted)]">Sem gaps críticos mapeados</span>
                            ) : (
                              gaps.map((g) => (
                                <span
                                  key={`${st.id}-${g.topic}`}
                                  className={`text-xs font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 ${
                                    g.level === 'Alta Dificuldade'
                                      ? 'bg-red-500/10 border-red-500/25 text-red-500'
                                      : g.level === 'Atenção'
                                        ? 'bg-amber-500/10 border-amber-500/25 text-amber-500'
                                        : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-500'
                                  }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${
                                      g.level === 'Alta Dificuldade'
                                        ? 'bg-red-500'
                                        : g.level === 'Atenção'
                                          ? 'bg-amber-500'
                                          : 'bg-emerald-500'
                                    }`}
                                  />
                                  {g.topic}: {g.level === 'Alta Dificuldade' ? 'Crítico' : g.level}
                                </span>
                              ))
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>

                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsInsertStudentsOpen(false)}
                    className="flex-1 h-10 border border-[var(--border)] rounded-xl text-xs font-bold text-[var(--text-muted)] cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveStudentAllocation}
                    className="flex-1 h-10 sidebar-grad text-white rounded-xl text-xs font-extrabold shadow-lg cursor-pointer"
                  >
                    Confirmar Alocação ({allocateDraftIds.length})
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* MODAL VER PARTICIPANTES */}
        <AnimatePresence>
          {isViewParticipantsOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsViewParticipantsOpen(false)}
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              />
              <motion.div
                initial={{ scale: 0.95, opacity: 0, y: 10 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 10 }}
                className="bg-[var(--bg-card)] border border-[var(--border)] w-full max-w-lg rounded-3xl p-6 relative z-10 shadow-2xl space-y-4 max-h-[82vh] flex flex-col"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-extrabold font-display text-[var(--text-main)]">
                      Participantes — {team.name}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      {allocatedStudents.length} estudante(s) nesta subturma
                    </p>
                  </div>
                  <button
                    onClick={() => setIsViewParticipantsOpen(false)}
                    className="p-2 text-[var(--text-muted)] hover:text-[var(--text-main)] rounded-lg cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar pr-1">
                  {allocatedStudents.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] text-center py-8">
                      Nenhum participante inserido ainda.
                    </p>
                  ) : (
                    allocatedStudents.map((st) => (
                      <div
                        key={st.id}
                        className={`flex items-center justify-between p-3 rounded-xl border ${
                          isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-zinc-200'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-orange-500/15 text-orange-500 flex items-center justify-center font-bold text-xs">
                            {st.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-[var(--text-main)]">{st.name}</p>
                            <p className="text-xs text-[var(--text-muted)]">{st.email}</p>
                          </div>
                        </div>
                        <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-md">
                          Ativo
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Modal Gerenciar Pasta Drive */}
        <AnimatePresence>
          {isFolderModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsFolderModalOpen(false)}
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              />
              <motion.div
                initial={{ scale: 0.95, opacity: 0, y: 10 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 10 }}
                className="bg-[var(--bg-card)] border border-[var(--border)] w-full max-w-md rounded-3xl p-6 relative z-10 shadow-2xl space-y-4"
              >
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-extrabold font-display text-[var(--text-main)]">
                    Gerenciar Pasta Google Drive
                  </h3>
                  <button
                    onClick={() => setIsFolderModalOpen(false)}
                    className="p-2 text-[var(--text-muted)] rounded-lg cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>
                <form onSubmit={handleSaveFolder} className="space-y-3">
                  <div>
                    <label className="text-xs font-extrabold text-[var(--text-muted)] block mb-1">
                      Nome da Pasta
                    </label>
                    <input
                      type="text"
                      required
                      value={folderNameDraft}
                      onChange={(e) => setFolderNameDraft(e.target.value)}
                      className={`w-full border rounded-xl h-9 px-3 text-sm ${inputStyle}`}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-extrabold text-[var(--text-muted)] block mb-1">
                      Link da Pasta (Google Drive / Nuvem)
                    </label>
                    <input
                      type="text"
                      value={folderUrlDraft}
                      onChange={(e) => setFolderUrlDraft(e.target.value)}
                      placeholder="https://drive.google.com/..."
                      className={`w-full border rounded-xl h-9 px-3 text-sm ${inputStyle}`}
                    />
                  </div>
                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsFolderModalOpen(false)}
                      className="flex-1 h-9 border border-[var(--border)] rounded-xl text-xs font-bold text-[var(--text-muted)] cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="flex-1 h-9 sidebar-grad text-white rounded-xl text-xs font-extrabold cursor-pointer"
                    >
                      Salvar Pasta
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  // ==========================================
  // NÍVEL 2: INTERIOR DA SALA (LAYOUT MINIMALISTA ESTILO TEAMS)
  // ==========================================
  const renderRoomDetailView = (room: Subject) => {
    const roomStudents = getRoomStudents(room);
    const roomLessons = lessons.filter((l) => l.subjectId === room.id);

    return (
      <div className="flex flex-col h-[calc(100vh-5.5rem)] min-h-[540px] gap-4">
        {/* TOP BAR ENXUTA ESTILO TEAMS */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl border shrink-0 ${
            isDarkMode ? 'glass border-white/10' : 'bg-white border-zinc-200 shadow-sm'
          }`}
        >
          {/* Esquerda: Botão discreto de voltar + Nome da Sala e Turma */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => selectRoom(null)}
              className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-all cursor-pointer shrink-0 ${
                isDarkMode
                  ? 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10 hover:text-white'
                  : 'bg-slate-50 border-zinc-200 text-zinc-700 hover:bg-slate-100'
              }`}
              title="Voltar para Salas"
            >
              <ArrowLeft size={15} />
            </button>
            <h1 className="text-sm sm:text-base font-extrabold font-display text-[var(--text-main)] truncate">
              {room.name}
            </h1>
          </div>

          {/* Direita / Centro: Abas e Ações diretas */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => {
                setSelectedTeamId(null);
                setRoomTab('chat');
              }}
              className={`h-8 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                roomTab === 'chat'
                  ? 'sidebar-grad text-white shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              <MessageSquare size={13} />
              Chat Geral
            </button>
            <button
              onClick={() => {
                setSelectedTeamId(null);
                setRoomTab('participants');
              }}
              className={`h-8 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                roomTab === 'participants'
                  ? 'sidebar-grad text-white shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              <Users size={13} />
              Participantes
            </button>
            <button
              onClick={() => {
                setSelectedTeamId(null);
                setRoomTab('materials');
              }}
              className={`h-8 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                roomTab === 'materials'
                  ? 'sidebar-grad text-white shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              <FolderOpen size={13} />
              Materiais de Aula
            </button>
            <button
              onClick={() => {
                setSelectedTeamId(null);
                setRoomTab('subturmas');
              }}
              className={`h-8 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                roomTab === 'subturmas'
                  ? 'sidebar-grad text-white shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              <Layers size={13} />
              Subturmas
            </button>
          </div>
        </div>

        {/* Estado de Lazy Loading */}
        {isLoadingRoomData ? (
          <div
            className={`flex-1 rounded-3xl border flex flex-col items-center justify-center gap-3 ${
              isDarkMode ? 'glass border-white/10' : 'bg-white border-zinc-200'
            }`}
          >
            <Loader2 size={28} className="text-orange-500 animate-spin" />
            <p className="text-xs font-bold text-[var(--text-muted)]">
              Carregando mensagens, materiais e subturmas sob demanda...
            </p>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col">
            {/* ABA: CHAT GERAL DA SALA (ESTILO TEAMS) */}
            {roomTab === 'chat' && (
              <div
                className={`flex-1 min-h-0 border rounded-3xl flex flex-col overflow-hidden ${
                  isDarkMode ? 'glass border-white/10' : 'bg-white border-zinc-200 shadow-sm'
                }`}
              >
                {/* Mensagens */}
                <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">
                  {roomChatMessages.map((msg) => {
                    const isMine = msg.senderId === currentUser?.id || msg.senderRole === 'teacher';
                    const timeStr = new Date(msg.createdAt).toLocaleTimeString('pt-BR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    });

                    return (
                      <div key={msg.id} className="flex items-start gap-3 group">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-xs shrink-0 ${
                            msg.senderRole === 'teacher'
                              ? 'bg-orange-500 text-white'
                              : isDarkMode
                                ? 'bg-white/10 text-zinc-200'
                                : 'bg-slate-200 text-zinc-800'
                          }`}
                        >
                          {msg.senderName.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-extrabold text-[var(--text-main)]">
                              {msg.senderName}
                            </span>
                            {msg.senderRole === 'teacher' && (
                              <span className="text-xs font-extrabold px-1.5 py-0.5 rounded bg-orange-500/15 text-orange-500">
                                Docente
                              </span>
                            )}
                            <span className="text-xs text-[var(--text-muted)]">{timeStr}</span>
                          </div>
                          <div
                            className={`inline-block rounded-2xl px-4 py-2.5 text-[13px] leading-relaxed border max-w-3xl ${
                              isMine && msg.senderRole === 'teacher'
                                ? isDarkMode
                                  ? 'bg-orange-500/10 border-orange-500/20 text-zinc-100'
                                  : 'bg-orange-50/70 border-orange-200 text-zinc-800'
                                : isDarkMode
                                  ? 'bg-white/5 border-white/10 text-zinc-200'
                                  : 'bg-slate-50 border-zinc-200 text-zinc-800'
                            }`}
                          >
                            {msg.text}
                            {msg.attachments && msg.attachments.length > 0 && (
                              <div className="flex flex-wrap gap-2 mt-2 pt-2 border-t border-[var(--border)]">
                                {msg.attachments.map((att) => (
                                  <a
                                    key={att.id}
                                    href={att.url || 'https://drive.google.com'}
                                    target="_blank"
                                    rel="noreferrer"
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold ${
                                      isDarkMode
                                        ? 'bg-black/30 border-white/10 text-orange-400 hover:border-orange-500/40'
                                        : 'bg-white border-zinc-200 text-orange-600 hover:border-orange-400'
                                    }`}
                                  >
                                    <Paperclip size={11} />
                                    {att.name}
                                    {att.size && <span className="opacity-60">({att.size})</span>}
                                  </a>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={chatBottomRef} />
                </div>

                {/* Barra Inferior de Envio + Anexos Rápidos */}
                <form
                  onSubmit={handleSendChatMessage}
                  className={`p-3 border-t border-[var(--border)] space-y-2 ${
                    isDarkMode ? 'bg-black/30' : 'bg-slate-50/80'
                  }`}
                >
                  {chatAttachments.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 px-1">
                      {chatAttachments.map((att) => (
                        <span
                          key={att.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-500/15 text-orange-500 text-xs font-bold"
                        >
                          <Paperclip size={11} />
                          {att.name}
                          <button
                            type="button"
                            onClick={() =>
                              setChatAttachments((prev) => prev.filter((item) => item.id !== att.id))
                            }
                            className="hover:text-red-500 cursor-pointer"
                          >
                            <X size={11} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      onChange={handlePickChatFile}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        isDarkMode
                          ? 'bg-white/5 border-white/10 text-zinc-300 hover:text-orange-500'
                          : 'bg-white border-zinc-200 text-zinc-600 hover:text-orange-500'
                      }`}
                      title="Anexar arquivo rápido"
                    >
                      <Paperclip size={16} />
                    </button>
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder={`Enviar mensagem em ${room.name}...`}
                      className={`flex-1 h-10 rounded-xl border px-4 text-[13px] font-medium focus:outline-none focus:border-orange-500/50 ${
                        isDarkMode
                          ? 'bg-black/40 border-white/10 text-white placeholder:text-zinc-500'
                          : 'bg-white border-zinc-200 text-zinc-900 placeholder:text-zinc-400'
                      }`}
                    />
                    <button
                      type="submit"
                      className="h-10 px-4 rounded-xl sidebar-grad text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md cursor-pointer shrink-0"
                    >
                      <Send size={14} />
                      Enviar
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* ABA: PARTICIPANTES DA SALA */}
            {roomTab === 'participants' && (
              <div
                className={`flex-1 overflow-y-auto border rounded-3xl p-5 ${
                  isDarkMode ? 'glass border-white/10' : 'bg-white border-zinc-200 shadow-sm'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-extrabold text-[var(--text-main)]">
                    Participantes da Turma ({roomStudents.length})
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {roomStudents.map((st) => {
                    const studentTeams = roomTeams.filter((t) => t.studentIds.includes(st.id));
                    return (
                      <div
                        key={st.id}
                        className={`p-4 rounded-2xl border space-y-2.5 ${
                          isDarkMode ? 'bg-white/[0.03] border-white/10' : 'bg-slate-50 border-zinc-200'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-orange-500/15 text-orange-500 flex items-center justify-center font-extrabold text-xs">
                            {st.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[var(--text-main)] truncate">{st.name}</p>
                            <p className="text-xs text-[var(--text-muted)] truncate">{st.email}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {studentTeams.length === 0 ? (
                            <span className="text-xs text-[var(--text-muted)] italic">Sem subturma vinculada</span>
                          ) : (
                            studentTeams.map((t) => (
                              <button
                                key={t.id}
                                onClick={() => {
                                  setRoomTab('subturmas');
                                  setSelectedTeamId(t.id);
                                }}
                                className="text-xs font-bold px-2 py-0.5 rounded-md bg-orange-500/10 text-orange-500 border border-orange-500/20 cursor-pointer"
                              >
                                {t.name}
                              </button>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ABA: MATERIAIS DE AULA */}
            {roomTab === 'materials' && (
              <div className="flex-1 overflow-y-auto space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-500">
                      <Cloud size={12} />
                      GOOGLE DRIVE / NUVEM
                    </span>
                    <span className="text-xs font-bold text-[var(--text-muted)]">
                      {roomMaterials.length + roomLessons.length} recurso(s)
                    </span>
                  </div>
                  {canCreate && (
                    <button
                      onClick={() => openAttachModal('room')}
                      className="h-9 px-4 rounded-xl sidebar-grad text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md cursor-pointer"
                    >
                      <Plus size={14} />
                      Anexar Arquivo (Nuvem)
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {roomMaterials.map((mat) => {
                    const badge = getMaterialBadge(mat.type);
                    const BadgeIcon = badge.icon;
                    return (
                      <div
                        key={mat.id}
                        className={`border rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                          isDarkMode ? 'glass border-white/10' : 'bg-white border-zinc-200 shadow-sm'
                        }`}
                      >
                        <div className="space-y-2">
                          <span className={`text-xs font-extrabold px-2 py-0.5 rounded-md border inline-flex items-center gap-1 ${badge.color}`}>
                            <BadgeIcon size={11} />
                            {badge.label}
                          </span>
                          <h4 className="text-sm font-bold text-[var(--text-main)]">{mat.title}</h4>
                          {mat.description && (
                            <p className="text-xs text-[var(--text-muted)] line-clamp-2">{mat.description}</p>
                          )}
                        </div>
                        <a
                          href={mat.url}
                          target="_blank"
                          rel="noreferrer"
                          className={`h-9 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${
                            isDarkMode
                              ? 'bg-white/5 border-white/10 text-zinc-200 hover:bg-white/10'
                              : 'bg-slate-50 border-zinc-200 text-zinc-800 hover:bg-slate-100'
                          }`}
                        >
                          <ExternalLink size={13} className="text-orange-500" />
                          Abrir na Nuvem
                        </a>
                      </div>
                    );
                  })}

                  {roomLessons.map((lesson) => {
                    const ytId = getYoutubeId(lesson.url);
                    return (
                      <div
                        key={lesson.id}
                        className={`border rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                          isDarkMode ? 'glass border-white/10' : 'bg-white border-zinc-200 shadow-sm'
                        }`}
                      >
                        <div className="space-y-2">
                          <span className="text-xs font-extrabold px-2 py-0.5 rounded-md bg-orange-500/10 text-orange-500 border border-orange-500/20 inline-flex items-center gap-1">
                            <PlayCircle size={11} />
                            Videoaula
                          </span>
                          <h4 className="text-sm font-bold text-[var(--text-main)]">{lesson.title}</h4>
                          <p className="text-xs text-[var(--text-muted)] line-clamp-2">{lesson.description}</p>
                        </div>
                        {ytId ? (
                          <button
                            onClick={() =>
                              setActivePlayback({
                                title: lesson.title,
                                description: lesson.description,
                                url: lesson.url,
                              })
                            }
                            className="h-9 rounded-xl sidebar-grad text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <PlayCircle size={14} />
                            Assistir
                          </button>
                        ) : (
                          <a
                            href={lesson.url}
                            target="_blank"
                            rel="noreferrer"
                            className="h-9 rounded-xl border border-[var(--border)] text-xs font-bold flex items-center justify-center gap-1.5"
                          >
                            <ExternalLink size={13} />
                            Acessar
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ABA: SUBTURMAS (NIVELAMENTO E GRUPOS — Início direto em Cards + Botão Criar Subturma) */}
            {roomTab === 'subturmas' && (
              <div className="flex-1 overflow-y-auto space-y-5 pr-1 custom-scrollbar">
                {activeTeam ? (
                  renderSubturmaDetailView(room, activeTeam)
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-xs font-bold text-[var(--text-muted)]">
                        {roomTeams.length} subturma(s) de nivelamento
                      </div>
                      {canCreate && (
                        <button
                          onClick={openCreateTeamModal}
                          className="h-9 px-4 rounded-xl sidebar-grad text-white font-extrabold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer"
                        >
                          <Plus size={15} />
                          Criar Subturma
                        </button>
                      )}
                    </div>

                    {roomTeams.length === 0 ? (
                      <div
                        className={`text-center py-14 border rounded-3xl max-w-md mx-auto ${
                          isDarkMode ? 'glass border-white/10' : 'bg-white border-zinc-200'
                        }`}
                      >
                        <Layers size={28} className="mx-auto text-orange-500 mb-3" />
                        <p className="text-sm font-extrabold text-[var(--text-main)]">
                          Nenhuma subturma cadastrada
                        </p>
                        <p className="text-xs text-[var(--text-muted)] mt-1 mb-4">
                          Crie grupos de nivelamento por assunto para direcionar materiais e atividades personalizadas.
                        </p>
                        {canCreate && (
                          <button
                            onClick={openCreateTeamModal}
                            className="h-9 px-4 rounded-xl sidebar-grad text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Plus size={14} />
                            Criar Subturma
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {roomTeams.map((team) => (
                            <motion.div
                            key={team.id}
                            whileHover={{ y: -2 }}
                            onClick={() => {
                              setSelectedTeamId(team.id);
                              setIsMaterialsCardOpen(false);
                              setIsStudentsCardOpen(false);
                              setExpandedStudentIds([]);
                            }}
                            className={`border rounded-3xl p-6 transition-all cursor-pointer group flex flex-col justify-between gap-4 ${
                              isDarkMode
                                ? 'glass border-[var(--border)] hover:border-orange-500/35'
                                : 'bg-white border-zinc-200 hover:border-orange-500/40 shadow-sm'
                            }`}
                          >
                            <div className="space-y-3">
                              <div className="flex items-start justify-between gap-2">
                                <h3 className="text-lg font-extrabold text-[var(--text-main)] group-hover:text-orange-500 transition-colors leading-snug">
                                  {team.name}
                                </h3>
                                {canCreate && (
                                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                                    <button
                                      onClick={() => openEditTeamModal(team)}
                                      className="p-1.5 text-[var(--text-muted)] hover:text-orange-500 rounded-lg hover:bg-orange-500/10 cursor-pointer"
                                      title="Editar subturma"
                                    >
                                      <Edit3 size={13} />
                                    </button>
                                    <button
                                      onClick={() => setTeamToDelete(team)}
                                      className="p-1.5 text-[var(--text-muted)] hover:text-red-500 rounded-lg hover:bg-red-500/10 cursor-pointer"
                                      title="Excluir subturma"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                )}
                              </div>

                              <p className="text-xs text-[var(--text-muted)] line-clamp-2 leading-relaxed">
                                {team.description || 'Grupo de nivelamento organizado por tópicos.'}
                              </p>

                              {/* Tópicos / Assuntos Abordados */}
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {team.topics.map((topic) => (
                                  <span
                                    key={topic}
                                    className={`text-xs font-bold px-2.5 py-0.5 rounded-lg border ${
                                      isDarkMode
                                        ? 'bg-white/5 border-white/10 text-zinc-300'
                                        : 'bg-slate-50 border-zinc-200 text-zinc-700'
                                    }`}
                                  >
                                    {topic}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs font-bold text-[var(--text-muted)]">
                              <span className="flex items-center gap-1">
                                <Users size={12} className="text-orange-500" />
                                {team.studentIds.length} aluno(s)
                              </span>
                              <span className="text-orange-500 font-extrabold text-xs flex items-center gap-1">
                                Abrir <ChevronRight size={13} />
                              </span>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* MODAL CRIAR / EDITAR SUBTURMA */}
        <AnimatePresence>
          {isTeamModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsTeamModalOpen(false)}
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              />
              <motion.div
                initial={{ scale: 0.95, opacity: 0, y: 10 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 10 }}
                className="bg-[var(--bg-card)] border border-[var(--border)] w-full max-w-xl rounded-3xl p-6 relative z-10 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto custom-scrollbar"
              >
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-lg font-extrabold font-display text-[var(--text-main)]">
                      {editingTeam ? 'Editar Subturma' : 'Criar Subturma'}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">{room.name}</p>
                  </div>
                  <button
                    onClick={() => setIsTeamModalOpen(false)}
                    className="p-2 text-[var(--text-muted)] rounded-lg cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>

                <form onSubmit={handleSaveTeam} className="space-y-3.5">
                  <div>
                    <label className="text-xs font-extrabold text-[var(--text-muted)] block mb-1">
                      Nome da Subturma
                    </label>
                    <input
                      type="text"
                      required
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      placeholder="Ex: Nivelamento de Equações"
                      className={`w-full border rounded-xl h-9 px-3 text-sm ${inputStyle}`}
                    />
                  </div>

                  <div>
                    <label className="text-xs font-extrabold text-[var(--text-muted)] block mb-1">
                      Descrição
                    </label>
                    <textarea
                      rows={2}
                      value={teamDescription}
                      onChange={(e) => setTeamDescription(e.target.value)}
                      placeholder="Objetivo de nivelamento deste grupo..."
                      className={`w-full border rounded-xl p-2.5 text-sm resize-none ${inputStyle}`}
                    />
                  </div>

                  <div>
                    <label className="text-xs font-extrabold text-[var(--text-muted)] block mb-1">
                      Assuntos Abordados (Tags)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={topicInput}
                        onChange={(e) => setTopicInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddTopicChip();
                          }
                        }}
                        placeholder="Ex: Frações, Equações..."
                        className={`flex-1 border rounded-xl h-9 px-3 text-sm ${inputStyle}`}
                      />
                      <button
                        type="button"
                        onClick={handleAddTopicChip}
                        className="h-9 px-3 rounded-xl bg-orange-500/15 text-orange-500 font-extrabold text-xs cursor-pointer"
                      >
                        Adicionar
                      </button>
                    </div>
                    {teamTopics.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-2">
                        {teamTopics.map((topic) => (
                          <span
                            key={topic}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-500/10 text-orange-500 border border-orange-500/20 text-xs font-bold"
                          >
                            {topic}
                            <button
                              type="button"
                              onClick={() => setTeamTopics((prev) => prev.filter((t) => t !== topic))}
                              className="hover:text-red-500 cursor-pointer"
                            >
                              <X size={11} />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-extrabold text-[var(--text-muted)] block mb-1">
                        Nome da Pasta
                      </label>
                      <input
                        type="text"
                        value={teamFolderName}
                        onChange={(e) => setTeamFolderName(e.target.value)}
                        placeholder="Ex: Drive — Equações"
                        className={`w-full border rounded-xl h-9 px-3 text-sm ${inputStyle}`}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-extrabold text-[var(--text-muted)] block mb-1">
                        Link da Pasta (Google Drive)
                      </label>
                      <input
                        type="text"
                        value={teamFolderUrl}
                        onChange={(e) => setTeamFolderUrl(e.target.value)}
                        placeholder="https://drive.google.com/..."
                        className={`w-full border rounded-xl h-9 px-3 text-sm ${inputStyle}`}
                      />
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsTeamModalOpen(false)}
                      className="flex-1 h-10 border border-[var(--border)] rounded-xl text-xs font-bold text-[var(--text-muted)] cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="flex-1 h-10 sidebar-grad text-white rounded-xl text-xs font-extrabold shadow-lg cursor-pointer"
                    >
                      {editingTeam ? 'Salvar Alterações' : 'Criar Subturma'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* MODAL ANEXAR ARQUIVOS (DESACOPLADO DO BANCO — NUVEM) */}
        <AnimatePresence>
          {isAttachModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsAttachModalOpen(false)}
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              />
              <motion.div
                initial={{ scale: 0.95, opacity: 0, y: 10 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 10 }}
                className="bg-[var(--bg-card)] border border-[var(--border)] w-full max-w-md rounded-3xl p-6 relative z-10 shadow-2xl space-y-4"
              >
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-lg font-extrabold font-display text-[var(--text-main)]">
                      Anexar Arquivo em Nuvem
                    </h3>
                    <p className="text-xs text-emerald-500 font-bold flex items-center gap-1 mt-0.5">
                      <Cloud size={12} />
                      Armazenamento em nuvem (sem sobrecarregar o banco)
                    </p>
                  </div>
                  <button
                    onClick={() => setIsAttachModalOpen(false)}
                    className="p-2 text-[var(--text-muted)] rounded-lg cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>

                <form onSubmit={handleAddMaterial} className="space-y-3">
                  <div>
                    <label className="text-xs font-extrabold text-[var(--text-muted)] block mb-1">
                      Tipo do Recurso
                    </label>
                    <div className="relative">
                      <select
                        value={matType}
                        onChange={(e) => setMatType(e.target.value as MaterialType)}
                        className={`w-full border rounded-xl h-9 px-3 text-sm appearance-none pr-8 ${inputStyle}`}
                      >
                        <option value="pdf">PDF / Slides (Drive)</option>
                        <option value="doc">Google Docs / Lista</option>
                        <option value="youtube">Videoaula (YouTube)</option>
                        <option value="folder">Pasta Compartilhada</option>
                        <option value="link">Link Externo</option>
                      </select>
                      <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-extrabold text-[var(--text-muted)] block mb-1">
                      Nome do Arquivo
                    </label>
                    <input
                      type="text"
                      required
                      value={matTitle}
                      onChange={(e) => setMatTitle(e.target.value)}
                      placeholder="Ex: Lista de Nivelamento em PDF"
                      className={`w-full border rounded-xl h-9 px-3 text-sm ${inputStyle}`}
                    />
                  </div>

                  <div>
                    <label className="text-xs font-extrabold text-[var(--text-muted)] block mb-1">
                      URL na Nuvem (Google Drive / YouTube)
                    </label>
                    <input
                      type="text"
                      required
                      value={matUrl}
                      onChange={(e) => setMatUrl(e.target.value)}
                      placeholder="https://drive.google.com/..."
                      className={`w-full border rounded-xl h-9 px-3 text-sm ${inputStyle}`}
                    />
                  </div>

                  <div>
                    <label className="text-xs font-extrabold text-[var(--text-muted)] block mb-1">
                      Assunto Relacionado
                    </label>
                    <input
                      type="text"
                      value={matTopic}
                      onChange={(e) => setMatTopic(e.target.value)}
                      placeholder="Ex: Equações do 1º Grau"
                      className={`w-full border rounded-xl h-9 px-3 text-sm ${inputStyle}`}
                    />
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsAttachModalOpen(false)}
                      className="flex-1 h-9 border border-[var(--border)] rounded-xl text-xs font-bold text-[var(--text-muted)] cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="flex-1 h-9 sidebar-grad text-white rounded-xl text-xs font-extrabold cursor-pointer"
                    >
                      Vincular Arquivo
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  // ==========================================
  // NÍVEL 1: LISTAGEM INICIAL DE SALAS (EXCLUSIVAS DO PROFESSOR + LAZY LOADING)
  // ==========================================
  const filteredRooms = teacherBoundSubjects.filter((sub) => {
    const q = roomSearch.trim().toLowerCase();
    if (!q) return true;
    return sub.name.toLowerCase().includes(q) || sub.code.toLowerCase().includes(q);
  });

  const renderRoomsOverview = () => (
    <div className="space-y-8 pb-12">
      <Header
        title="Salas de Aula"
        subtitle="Disciplinas e turmas vinculadas ao seu perfil docente."
        userName={userName}
        userRole={userRole}
        onProfileClick={onProfileClick}
        notifications={notifications}
        onRemoveNotification={onRemoveNotification}
        onMarkAsRead={onMarkAsRead}
      />

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold font-display text-fg">
            Minhas Salas
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-1 font-medium">
            Clique em uma sala para carregar o chat, participantes, materiais e subturmas sob demanda.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={roomSearch}
            onChange={(e) => setRoomSearch(e.target.value)}
            placeholder="Filtrar disciplina ou turma..."
            className={`w-full border rounded-xl h-10 pl-9 pr-4 text-xs font-bold focus:outline-none focus:border-orange-500/50 ${
              isDarkMode
                ? 'glass border-[var(--border)] text-white placeholder:text-zinc-500'
                : 'bg-white border-zinc-200 text-zinc-800 shadow-sm placeholder:text-zinc-400'
            }`}
          />
        </div>
      </div>

      {filteredRooms.length === 0 ? (
        <div
          className={`text-center py-16 border rounded-3xl max-w-md mx-auto ${
            isDarkMode ? 'glass border-[var(--border)]' : 'bg-white border-zinc-200'
          }`}
        >
          <BookOpen size={30} className="mx-auto text-orange-500 mb-3" />
          <h3 className="text-base font-extrabold text-[var(--text-main)]">Nenhuma sala vinculada</h3>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Apenas matérias e turmas vinculadas ao seu usuário são exibidas aqui.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRooms.map((room) => {
            const roomStudentsCount = getRoomStudents(room).length;
            const isMath = !room.name.toLowerCase().includes('ciênc') && !room.name.toLowerCase().includes('cienc');

            return (
              <motion.div
                key={room.id}
                whileHover={{ y: -3 }}
                onClick={() => selectRoom(room.id)}
                className={`border rounded-3xl p-6 transition-all cursor-pointer group flex flex-col justify-between min-h-[190px] hover:shadow-xl ${
                  isDarkMode
                    ? 'glass border-[var(--border)] hover:border-orange-500/35'
                    : 'bg-white border-zinc-200 hover:border-orange-500/40 shadow-sm'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-extrabold px-2.5 py-1 rounded-lg border ${
                        isMath
                          ? 'text-orange-500 bg-orange-500/10 border-orange-500/20'
                          : 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20'
                      }`}
                    >
                      {isMath ? 'Matemática' : 'Ciências'}
                    </span>
                    <span className="text-xs font-bold text-[var(--text-muted)] flex items-center gap-1">
                      <Users size={12} className="text-orange-500" />
                      {roomStudentsCount} alunos
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-extrabold text-[var(--text-main)] group-hover:text-orange-500 transition-colors">
                      {room.name}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)] font-semibold mt-1">
                      {room.teacherName}
                    </p>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-[var(--border)] flex items-center justify-between text-xs font-bold text-[var(--text-muted)]">
                  <span>{room.code}</span>
                  <span className="text-orange-500 font-extrabold text-xs flex items-center gap-1">
                    Entrar na Sala <ChevronRight size={14} />
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <>
      {activeRoom ? renderRoomDetailView(activeRoom) : renderRoomsOverview()}

      {/* Player YouTube */}
      <AnimatePresence>
        {activePlayback && activeYoutubeId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActivePlayback(null)}
              className="absolute inset-0 bg-black/85 backdrop-blur-md"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              className="bg-[var(--bg-card)] border border-[var(--border)] w-full max-w-4xl rounded-3xl overflow-hidden relative z-10 shadow-2xl flex flex-col"
            >
              <div className="p-5 border-b border-[var(--border)] flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-bold font-display text-[var(--text-main)]">{activePlayback.title}</h3>
                  {activePlayback.description && (
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">{activePlayback.description}</p>
                  )}
                </div>
                <button
                  onClick={() => setActivePlayback(null)}
                  className="p-2 text-[var(--text-muted)] hover:text-[var(--text-main)] rounded-lg cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="aspect-video w-full bg-black">
                <iframe
                  src={`https://www.youtube.com/embed/${activeYoutubeId}?autoplay=1`}
                  title={activePlayback.title}
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full"
                />
              </div>
              <div className="p-3 bg-orange-500/10 border-t border-[var(--border)] flex items-center gap-2 px-5">
                <AlertTriangle size={15} className="text-orange-500 shrink-0" />
                <p className="text-xs font-extrabold text-orange-500">
                  Vídeo reproduzido externamente via YouTube.
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Exclusão de Subturma */}
      <ConfirmationModal
        isOpen={teamToDelete !== null}
        onClose={() => setTeamToDelete(null)}
        onConfirm={handleConfirmDeleteTeam}
        title="Excluir Subturma"
        message={`Tem certeza que deseja excluir a subturma "${teamToDelete?.name}"?`}
        confirmText="Sim, excluir"
        cancelText="Cancelar"
        variant="danger"
      />

      {/* Exclusão de Material */}
      <ConfirmationModal
        isOpen={materialToDelete !== null}
        onClose={() => setMaterialToDelete(null)}
        onConfirm={handleConfirmDeleteMaterial}
        title="Remover Material"
        message={`Remover "${materialToDelete?.title}" da lista da subturma?`}
        confirmText="Sim, remover"
        cancelText="Cancelar"
        variant="danger"
      />
    </>
  );
}
