import { Check, Circle, Moon, Sun, TriangleAlert } from 'lucide-react';
import BrandMark from '../components/ui/BrandMark';
import { roleTone } from '../lib/roleTheme';

interface LandingPageProps {
  onNavigate: (screen: string) => void;
  isDarkMode: boolean;
  onToggleTheme: () => void;
}

const SKILLS = [
  { name: 'Porcentagem', pct: 81 },
  { name: 'Frações', pct: 64 },
  { name: 'Isolar a incógnita', pct: 41 },
];

const ROLES = [
  {
    title: 'Gestão',
    role: 'admin',
    items: ['Cria a escola e as turmas', 'Convida professores e alunos', 'Compara as médias entre turmas'],
  },
  {
    title: 'Professores',
    role: 'teacher',
    items: ['Publicam aulas e trilhas', 'Criam atividades e provas com IA', 'Sabem quem reforçar e em quê'],
  },
  {
    title: 'Alunos',
    role: 'student',
    items: ['Fazem o nivelamento no começo', 'Entregam atividades e provas', 'Acompanham as próprias notas'],
  },
];

const toneText = (pct: number) => (pct < 60 ? 'text-bad' : pct < 70 ? 'text-warn' : 'text-good');
const toneBg = (pct: number) => (pct < 60 ? 'bg-bad' : pct < 70 ? 'bg-warn' : 'bg-good');

/** Traço feito à mão, como a caneta de correção do professor. */
function PenCircle() {
  return (
    <svg
      viewBox="0 0 200 80"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="absolute -left-[8%] -top-[16%] w-[116%] h-[134%] overflow-visible pointer-events-none"
    >
      <path
        d="M24 50 C 18 22, 110 4, 172 18 C 204 26, 200 62, 150 72 C 92 82, 18 76, 8 52 C 0 34, 34 16, 70 12"
        fill="none"
        stroke="var(--c-accent)"
        strokeWidth="3"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export default function LandingPage({ onNavigate, isDarkMode, onToggleTheme }: LandingPageProps) {
  const primaryBtn =
    'inline-flex items-center justify-center min-h-11 px-5 rounded-md bg-accent text-accent-fg font-semibold hover:bg-accent-hover transition-colors';

  return (
    <div className="min-h-screen bg-app text-fg">
      {/* Navegação */}
      <nav className="max-w-6xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4">
        <BrandMark />
        <div className="flex flex-wrap items-center gap-2 sm:gap-6 text-[15px]">
          <a href="#recursos" className="hidden sm:inline text-fg-2 hover:text-fg">Recursos</a>
          <a href="#exemplo" className="hidden sm:inline text-fg-2 hover:text-fg">Exemplo</a>
          <button
            type="button"
            onClick={onToggleTheme}
            className="w-11 h-11 inline-flex items-center justify-center rounded-md text-muted hover:text-fg hover:bg-surface-2"
            aria-label={isDarkMode ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
          >
            {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button type="button" onClick={() => onNavigate('login')} className="text-fg-2 hover:text-fg px-2 min-h-11">
            Entrar
          </button>
          <button type="button" onClick={() => onNavigate('register')} className={primaryBtn}>
            Criar conta grátis
          </button>
        </div>
      </nav>

      {/* Hero */}
      <header className="max-w-6xl mx-auto px-6 pt-16 pb-14 flex flex-col gap-6">
        <h1 className="font-display font-extrabold text-5xl md:text-7xl leading-[1.04] tracking-[-0.035em] max-w-4xl">
          Aulas, provas e notas da escola num só lugar.
        </h1>
        <p className="text-lg md:text-xl text-fg-2 max-w-2xl">
          O Aprende+ é a plataforma de ensino para gestão, professores e alunos, com uma IA que acompanha
          cada turma e mostra onde agir.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => onNavigate('register')} className={`${primaryBtn} px-6 text-base`}>
            Criar conta da escola
          </button>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="min-h-11 px-2 font-semibold underline underline-offset-4 decoration-line hover:decoration-fg"
          >
            Testar o modo demo
          </button>
        </div>
      </header>

      {/* Tela do produto */}
      <section className="max-w-6xl mx-auto px-6 pb-24" aria-label="Tela de Insights do Aprende+">
        <div className="bg-surface rounded-2xl p-2 flex flex-wrap">
          <div className="hidden md:flex flex-col gap-1 w-48 p-4 text-sm text-muted">
            {['Central', 'Atividades', 'Calendário', 'Insights', 'Nivelamento IA', 'Membros'].map((l) => (
              <span
                key={l}
                className={l === 'Insights' ? 'px-3 py-2 rounded-md bg-surface-2 text-fg font-semibold' : 'px-3 py-2'}
              >
                {l}
              </span>
            ))}
          </div>
          <div className="flex-1 min-w-0 bg-app rounded-xl p-6 md:p-8 flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-semibold">Matemática · 1º Ano B</span>
              <span className="inline-flex items-center gap-1.5 bg-warn-soft text-warn text-[13px] font-semibold px-2.5 py-1 rounded-full">
                <TriangleAlert size={14} /> Turma em atenção
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { label: 'Média da turma', value: '7,2', delta: '▲ 0,4', tone: 'text-good' },
                { label: 'Entregas no prazo', value: '86%', delta: '▼ 3%', tone: 'text-bad' },
                { label: 'Em atenção', value: '6', delta: '▲ 2', tone: 'text-bad' },
              ].map((k) => (
                <div key={k.label} className="bg-surface rounded-lg px-4 py-3">
                  <div className="text-[13px] text-muted">{k.label}</div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-semibold">{k.value}</span>
                    <span className={`text-[13px] font-semibold ${k.tone}`}>{k.delta}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-[13px] text-muted">Distribuição das notas</span>
              <div className="flex h-3 rounded-full overflow-hidden gap-0.5">
                <span className="bg-bad" style={{ flex: 6 }} />
                <span className="bg-warn" style={{ flex: 18 }} />
                <span className="bg-good" style={{ flex: 12 }} />
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-fg-2">
                <span>6 abaixo de 6,0</span>
                <span>18 entre 6,0 e 8,0</span>
                <span>12 acima de 8,0</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Módulos */}
      <section id="recursos" className="max-w-6xl mx-auto px-6 pb-24 flex flex-col gap-9">
        <h2 className="font-display font-extrabold text-4xl tracking-tight">O que tem dentro.</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <article className="bg-surface rounded-2xl p-6 flex flex-col gap-5">
            <div>
              <h3 className="font-display font-bold text-xl">Aulas e trilhas</h3>
              <p className="text-fg-2 mt-1">Conteúdo organizado por turma, com o progresso de cada aluno.</p>
            </div>
            <div className="bg-app rounded-xl px-4 py-3.5 flex flex-col gap-2.5 text-[15px]">
              <span className="flex items-center gap-2.5"><Check size={16} className="text-good" strokeWidth={2.6} />Equações: o que é a incógnita</span>
              <span className="flex items-center gap-2.5"><Check size={16} className="text-good" strokeWidth={2.6} />Resolvendo passo a passo</span>
              <span className="flex items-center gap-2.5 text-muted"><Circle size={16} />Problemas do dia a dia</span>
            </div>
          </article>

          <article className="bg-surface rounded-2xl p-6 flex flex-col gap-5">
            <div>
              <h3 className="font-display font-bold text-xl">Atividades e provas</h3>
              <p className="text-fg-2 mt-1">Crie com ajuda da IA, aplique com tempo e corrija num só fluxo.</p>
            </div>
            <div className="bg-app rounded-xl px-4 py-3.5 flex flex-col gap-3 text-[15px]">
              <div className="flex justify-between gap-3">
                <span className="font-semibold">Questão 3 de 10</span>
                <span className="text-fg-2">12:30 restantes</span>
              </div>
              <span>Resolva: 3x + 5 = 20</span>
              <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1.5 rounded-md bg-surface-2">x = 3</span>
                <span className="px-3 py-1.5 rounded-md bg-good-soft text-good font-semibold">x = 5</span>
                <span className="px-3 py-1.5 rounded-md bg-surface-2">x = 8</span>
              </div>
            </div>
          </article>

          <article className="bg-surface rounded-2xl p-6 flex flex-col gap-5">
            <div>
              <h3 className="font-display font-bold text-xl">Insights com IA</h3>
              <p className="text-fg-2 mt-1">Quem precisa de ajuda, em qual habilidade, e o que fazer.</p>
            </div>
            <div className="bg-app rounded-xl px-4 py-3.5 flex flex-col gap-2.5 text-sm">
              {SKILLS.map((s) => (
                <div key={s.name} className="flex items-center gap-3">
                  <span className="flex-1 min-w-0">{s.name}</span>
                  <span className="w-24 h-1.5 rounded-full bg-surface-3">
                    <span className={`block h-1.5 rounded-full ${toneBg(s.pct)}`} style={{ width: `${s.pct}%` }} />
                  </span>
                  <span className={`w-10 text-right font-semibold ${toneText(s.pct)}`}>{s.pct}%</span>
                </div>
              ))}
            </div>
          </article>

          <article className="bg-surface rounded-2xl p-6 flex flex-col gap-5">
            <div>
              <h3 className="font-display font-bold text-xl">Nivelamento</h3>
              <p className="text-fg-2 mt-1">Um diagnóstico no começo e subturmas montadas pelas dificuldades.</p>
            </div>
            <div className="bg-app rounded-xl px-4 py-3.5 flex flex-wrap gap-2 text-sm font-semibold">
              <span className="px-3 py-1.5 rounded-full bg-bad-soft text-bad">Reforço · 6</span>
              <span className="px-3 py-1.5 rounded-full bg-warn-soft text-warn">Prática · 11</span>
              <span className="px-3 py-1.5 rounded-full bg-good-soft text-good">Avanço · 19</span>
            </div>
          </article>
        </div>
      </section>

      {/* Exemplo de uso */}
      <section id="exemplo" className="bg-sidebar">
        <div className="max-w-6xl mx-auto px-6 py-24 flex flex-col gap-12">
          <div className="flex flex-col gap-3 max-w-3xl">
            <span className="text-lg text-fg-2">Exemplo de uso</span>
            <h2 className="font-display font-extrabold text-4xl md:text-5xl leading-[1.1] tracking-[-0.03em]">
              A média era 7,2. Mas{' '}
              <span className="relative inline-block whitespace-nowrap">
                6 alunos
                <PenCircle />
              </span>{' '}
              estavam ficando pra trás.
            </h2>
          </div>
          <ol className="grid grid-cols-1 md:grid-cols-3 gap-10">
            <li className="flex flex-col gap-3">
              <span className="font-display font-extrabold text-4xl leading-none text-accent">1</span>
              <h3 className="font-display font-bold text-xl">A professora aplica a lista</h3>
              <p className="text-fg-2">10 questões de equações, corrigidas automaticamente.</p>
            </li>
            <li className="flex flex-col gap-3">
              <span className="font-display font-extrabold text-4xl leading-none text-accent">2</span>
              <h3 className="font-display font-bold text-xl">A IA encontra o padrão</h3>
              <p className="text-fg-2">Os mesmos 6 alunos erram sempre na hora de isolar a incógnita.</p>
              <span className="self-start px-3 py-1.5 rounded-full bg-bad-soft text-bad text-sm font-semibold">
                Isolar a incógnita · 41%
              </span>
            </li>
            <li className="flex flex-col gap-3">
              <span className="font-display font-extrabold text-4xl leading-none text-accent">3</span>
              <h3 className="font-display font-bold text-xl">Ela cria o reforço</h3>
              <p className="text-fg-2">Uma subturma com esses 6 alunos e uma atividade só sobre esse passo.</p>
              <span className="self-start px-3 py-1.5 rounded-full bg-good-soft text-good text-sm font-semibold">
                Subturma de reforço criada
              </span>
            </li>
          </ol>
        </div>
      </section>

      {/* Papéis */}
      <section className="max-w-6xl mx-auto px-6 py-24 flex flex-col gap-10">
        <h2 className="font-display font-extrabold text-4xl tracking-tight max-w-2xl">
          Feito para a escola inteira, não só para o professor.
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          {ROLES.map((r) => (
            <div key={r.title} className="flex flex-col">
              <h3 className="font-display font-bold text-xl mb-2.5 flex items-center gap-2.5">
                <span className={`w-2.5 h-2.5 rounded-full bg-current ${roleTone(r.role).text}`} aria-hidden />
                {r.title}
              </h3>
              {r.items.map((it) => (
                <p key={it} className="py-2.5 border-t border-line-soft text-fg-2">{it}</p>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* Chamada final */}
      <section className="max-w-6xl mx-auto px-6 pb-16 flex flex-wrap items-center justify-between gap-6">
        <h2 className="font-display font-extrabold text-4xl tracking-tight">Comece com uma turma.</h2>
        <button type="button" onClick={() => onNavigate('register')} className={`${primaryBtn} px-6 text-base`}>
          Criar conta da escola
        </button>
      </section>

      <footer className="max-w-6xl mx-auto px-6 py-6 border-t border-line-soft flex flex-wrap justify-between gap-3 text-sm text-muted">
        <span>Aprende+ · Projeto acadêmico</span>
        <span>Termos de Uso</span>
      </footer>
    </div>
  );
}
