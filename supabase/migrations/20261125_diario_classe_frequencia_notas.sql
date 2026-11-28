-- ==============================================================================
-- APRENDE+ — DIÁRIO DE CLASSE DIGITAL (CHAMADA + PLANO AVALIATIVO MANUAL + P3)
-- Banco de Dados: PostgreSQL / Supabase
-- Script idempotente em conformidade com a LDB (mínimo de 75% de frequência)
-- ==============================================================================

BEGIN;

-- 1. Disciplinas e Turmas atribuídas ao professor por Ano/Semestre Letivo
CREATE TABLE IF NOT EXISTS public.disciplinas (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ano_semestre    TEXT NOT NULL,
    nome            TEXT NOT NULL,
    turma_codigo    TEXT NOT NULL,
    label_completo  TEXT NOT NULL,
    turno           TEXT NOT NULL CHECK (turno IN ('Manhã', 'Tarde', 'Noite', 'Integral')),
    professor_id    UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
    professor_nome  TEXT NOT NULL,
    carga_horaria   INT NOT NULL DEFAULT 80 CHECK (carga_horaria > 0),
    criado_em       TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_disciplinas_semestre_codigo UNIQUE (ano_semestre, turma_codigo)
);

COMMENT ON TABLE public.disciplinas IS
    'Disciplinas e turmas atribuídas ao professor em cada ano/semestre letivo.';

-- 2. Alunos matriculados na disciplina
CREATE TABLE IF NOT EXISTS public.alunos (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    disciplina_id   UUID NOT NULL REFERENCES public.disciplinas(id) ON DELETE CASCADE,
    numero_chamada  INT NOT NULL CHECK (numero_chamada > 0),
    nome_completo   TEXT NOT NULL,
    matricula       TEXT NOT NULL UNIQUE,
    ativo           BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em       TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_alunos_disciplina_numero UNIQUE (disciplina_id, numero_chamada)
);

COMMENT ON TABLE public.alunos IS
    'Estudantes vinculados a uma disciplina/turma com número de chamada e matrícula.';

-- 3. Grade Horária Semanal (suporta horários geminados)
CREATE TABLE IF NOT EXISTS public.grade_horaria (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    disciplina_id   UUID NOT NULL REFERENCES public.disciplinas(id) ON DELETE CASCADE,
    dia_semana      SMALLINT NOT NULL CHECK (dia_semana BETWEEN 1 AND 6),
    numero_aula     SMALLINT NOT NULL CHECK (numero_aula BETWEEN 1 AND 8),
    horario_inicio  TIME NOT NULL,
    horario_fim     TIME NOT NULL,

    CONSTRAINT chk_grade_horarios CHECK (horario_fim > horario_inicio),
    CONSTRAINT uq_grade_slot UNIQUE (disciplina_id, dia_semana, numero_aula)
);

COMMENT ON TABLE public.grade_horaria IS
    'Grade semanal recorrente (1=Segunda .. 6=Sábado) que pré-carrega as datas de aula.';

-- 4. Aulas de Chamada (cada horário geminado gera um registro independente)
CREATE TABLE IF NOT EXISTS public.aulas_chamada (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    disciplina_id        UUID NOT NULL REFERENCES public.disciplinas(id) ON DELETE CASCADE,
    periodo              TEXT NOT NULL CHECK (periodo IN ('1B', '2B')),
    data_aula            DATE NOT NULL,
    numero_aula          SMALLINT NOT NULL CHECK (numero_aula BETWEEN 1 AND 8),
    horario_inicio       TIME NOT NULL,
    horario_fim          TIME NOT NULL,
    tipo                 TEXT NOT NULL DEFAULT 'REGULAR' CHECK (tipo IN ('REGULAR', 'EXTRA_REPOSICAO')),
    status               TEXT NOT NULL DEFAULT 'PENDENTE' CHECK (status IN ('FUTURA', 'PENDENTE', 'LANCADA')),
    conteudo_ministrado  TEXT NOT NULL DEFAULT '',
    justificativa_extra  TEXT NULL,
    lancado_em           TIMESTAMPTZ NULL,

    CONSTRAINT uq_aula_chamada_slot UNIQUE (disciplina_id, data_aula, numero_aula)
);

COMMENT ON TABLE public.aulas_chamada IS
    'Aulas individuais (regulares da grade ou extras/reposição) com conteúdo ministrado obrigatório.';

-- 5. Registros de Frequência (P, F, FJ)
CREATE TABLE IF NOT EXISTS public.frequencia_registros (
    id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    aula_chamada_id           UUID NOT NULL REFERENCES public.aulas_chamada(id) ON DELETE CASCADE,
    aluno_id                  UUID NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
    status                    TEXT NOT NULL CHECK (status IN ('P', 'F', 'FJ')),
    observacao_justificativa  TEXT NULL,
    atualizado_em             TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_frequencia_aula_aluno UNIQUE (aula_chamada_id, aluno_id)
);

COMMENT ON TABLE public.frequencia_registros IS
    'Registro aula a aula por aluno. FJ (Falta Justificada) não penaliza o mínimo legal de 75% (LDB).';

-- 6. Configuração do Plano Avaliativo Manual do Professor (com Regras de P3)
CREATE TABLE IF NOT EXISTS public.plano_avaliativo_config (
    id                             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    disciplina_id                  UUID NOT NULL REFERENCES public.disciplinas(id) ON DELETE CASCADE,
    periodo                        TEXT NOT NULL CHECK (periodo IN ('1B', '2B', 'SEMESTRE')),
    regra_calculo                  TEXT NOT NULL DEFAULT 'media_ponderada' CHECK (regra_calculo IN ('media_ponderada', 'media_aritmetica', 'soma_pontos')),
    criterio_texto_livre           TEXT NOT NULL DEFAULT '',
    regra_p3                       TEXT NOT NULL DEFAULT 'substitui_menor_p1_p2' CHECK (regra_p3 IN ('sem_p3', 'substitui_menor_p1_p2', 'exame_final')),
    permitir_p3_aprovados          BOOLEAN NOT NULL DEFAULT FALSE,
    limitar_pos_exame_media_corte  BOOLEAN NOT NULL DEFAULT FALSE,
    nota_minima_aprovacao          NUMERIC(3,1) NOT NULL DEFAULT 6.0 CHECK (nota_minima_aprovacao > 0 AND nota_minima_aprovacao <= 10.0),
    ultima_alteracao_em            TIMESTAMPTZ NULL,

    CONSTRAINT uq_plano_config_disciplina_periodo UNIQUE (disciplina_id, periodo)
);

COMMENT ON TABLE public.plano_avaliativo_config IS
    'Regra de cálculo, critério escrito e configuração detalhada de P3 (sem_p3, substitui_menor_p1_p2 ou exame_final).';

-- 7. Itens Dinâmicos do Plano Avaliativo (P1, AG1, SEM2, P2, etc.)
CREATE TABLE IF NOT EXISTS public.plano_avaliacao_itens (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plano_config_id  UUID NOT NULL REFERENCES public.plano_avaliativo_config(id) ON DELETE CASCADE,
    disciplina_id    UUID NOT NULL REFERENCES public.disciplinas(id) ON DELETE CASCADE,
    periodo          TEXT NOT NULL CHECK (periodo IN ('1B', '2B', 'SEMESTRE')),
    sigla            TEXT NOT NULL,
    nome_descricao   TEXT NOT NULL,
    data_prevista    DATE NOT NULL,
    peso             NUMERIC(4,2) NOT NULL DEFAULT 1.00 CHECK (peso > 0),
    valor_maximo     NUMERIC(4,1) NOT NULL DEFAULT 10.0 CHECK (valor_maximo > 0 AND valor_maximo <= 10.0),
    tag_prova_base   TEXT NULL CHECK (tag_prova_base IS NULL OR tag_prova_base IN ('P1', 'P2')),
    ordem            INT NOT NULL DEFAULT 1
);

COMMENT ON TABLE public.plano_avaliacao_itens IS
    'Colunas avaliativas criadas, editadas e reordenadas manualmente pelo professor, com tag opcional P1/P2 para substitutiva P3.';

-- 8. Lançamento Manual de Notas por Aluno e Avaliação
CREATE TABLE IF NOT EXISTS public.notas_aluno (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    avaliacao_item_id  UUID NOT NULL REFERENCES public.plano_avaliacao_itens(id) ON DELETE CASCADE,
    aluno_id           UUID NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
    nota               NUMERIC(4,1) NULL CHECK (nota IS NULL OR (nota >= 0.0 AND nota <= 10.0)),
    observacao         TEXT NULL,
    atualizado_em      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_nota_item_aluno UNIQUE (avaliacao_item_id, aluno_id)
);

COMMENT ON TABLE public.notas_aluno IS
    'Notas individuais digitadas manualmente pelo professor com observação opcional por célula.';

-- 9. Nota da P3 (Substitutiva ou Exame Final) por Aluno
CREATE TABLE IF NOT EXISTS public.notas_substitutiva_aluno (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    disciplina_id  UUID NOT NULL REFERENCES public.disciplinas(id) ON DELETE CASCADE,
    periodo        TEXT NOT NULL CHECK (periodo IN ('1B', '2B', 'SEMESTRE')),
    aluno_id       UUID NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
    nota           NUMERIC(4,1) NULL CHECK (nota IS NULL OR (nota >= 0.0 AND nota <= 10.0)),
    observacao     TEXT NULL,
    atualizado_em  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_nota_substitutiva_aluno UNIQUE (disciplina_id, periodo, aluno_id)
);

COMMENT ON TABLE public.notas_substitutiva_aluno IS
    'Nota de P3 (substitutiva de P1/P2 ou exame final) lançada manualmente pelo docente.';

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_alunos_disciplina_chamada
    ON public.alunos (disciplina_id, numero_chamada);

CREATE INDEX IF NOT EXISTS idx_aulas_chamada_disc_periodo_data
    ON public.aulas_chamada (disciplina_id, periodo, data_aula, numero_aula);

CREATE INDEX IF NOT EXISTS idx_frequencia_registros_aula
    ON public.frequencia_registros (aula_chamada_id);

CREATE INDEX IF NOT EXISTS idx_frequencia_registros_aluno
    ON public.frequencia_registros (aluno_id);

CREATE INDEX IF NOT EXISTS idx_plano_itens_disc_periodo
    ON public.plano_avaliacao_itens (disciplina_id, periodo, ordem);

CREATE INDEX IF NOT EXISTS idx_notas_aluno_item
    ON public.notas_aluno (avaliacao_item_id);

COMMIT;
