-- ==============================================================================
-- APRENDE+ — MOTOR DE SUBTURMAS AUTOMÁTICAS BASEADAS EM GAPS DE APRENDIZAGEM
-- Banco de Dados: PostgreSQL / Supabase
-- Script completo, transacional, idempotente e pronto para o SQL Editor.
-- ==============================================================================
-- NOTA:
-- Se desejar ZERAR completamente as tabelas deste domínio antes de recriá-las,
-- descomente o bloco abaixo (CUIDADO: remove todos os dados dessas tabelas):
--
-- DROP TABLE IF EXISTS public.aluno_gaps CASCADE;
-- DROP TABLE IF EXISTS public.respostas_alunos CASCADE;
-- DROP TABLE IF EXISTS public.questoes CASCADE;
-- DROP TABLE IF EXISTS public.atividades CASCADE;
-- DROP TABLE IF EXISTS public.turma_alunos CASCADE;
-- DROP TABLE IF EXISTS public.turmas CASCADE;
-- ==============================================================================

BEGIN;

-- Extensão necessária para geração de UUIDs (já ativa por padrão no Supabase)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ==============================================================================
-- 1. FUNÇÃO AUXILIAR DE TIMESTAMPS (atualizado_em)
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.definir_atualizado_em()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.atualizado_em := NOW();
    RETURN NEW;
END;
$$;

-- ==============================================================================
-- 2. TABELAS RELACIONAIS
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 2.1 TURMAS (Suporta turmas-mãe e subturmas automáticas via autorrelacionamento)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.turmas (
    id                           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    professor_id                 UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    nome                         TEXT NOT NULL,
    disciplina                   TEXT NOT NULL,
    codigo_acesso                TEXT NOT NULL,
    turma_pai_id                 UUID NULL REFERENCES public.turmas(id) ON DELETE CASCADE,
    topico_gap_vinculado         TEXT NULL,
    codigo_habilidade_vinculada  TEXT NULL,
    criado_em                    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    atualizado_em                TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_turmas_codigo_acesso UNIQUE (codigo_acesso),
    CONSTRAINT chk_turmas_nao_autorreferencia
        CHECK (turma_pai_id IS NULL OR turma_pai_id <> id),
    CONSTRAINT chk_turmas_subturma_com_gap
        CHECK (
            turma_pai_id IS NULL
            OR (
                topico_gap_vinculado IS NOT NULL
                AND LENGTH(BTRIM(topico_gap_vinculado)) > 0
                AND codigo_habilidade_vinculada IS NOT NULL
                AND LENGTH(BTRIM(codigo_habilidade_vinculada)) > 0
            )
        )
);

COMMENT ON TABLE public.turmas IS
    'Armazena turmas regulares (turma_pai_id IS NULL) e subturmas automáticas de reforço (turma_pai_id IS NOT NULL).';

-- ------------------------------------------------------------------------------
-- 2.2 TURMA_ALUNOS (Matrículas em turmas-mãe e em subturmas de reforço)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.turma_alunos (
    id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    turma_id  UUID NOT NULL REFERENCES public.turmas(id) ON DELETE CASCADE,
    aluno_id  UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_turma_alunos_turma_aluno UNIQUE (turma_id, aluno_id)
);

-- ------------------------------------------------------------------------------
-- 2.3 ATIVIDADES (Atividades diagnósticas e de reforço vinculadas a uma turma)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.atividades (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    turma_id      UUID NOT NULL REFERENCES public.turmas(id) ON DELETE CASCADE,
    titulo        TEXT NOT NULL,
    status        TEXT NOT NULL DEFAULT 'ativa',
    criado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_atividades_status CHECK (status IN ('ativa', 'encerrada'))
);

-- ------------------------------------------------------------------------------
-- 2.4 QUESTOES (Questões mapeadas por habilidade BNCC/matriz e tópico de gap)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.questoes (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    atividade_id      UUID NOT NULL REFERENCES public.atividades(id) ON DELETE CASCADE,
    enunciado         TEXT NOT NULL,
    codigo_habilidade TEXT NOT NULL,
    topico_gap        TEXT NOT NULL,
    criado_em         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    atualizado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_questoes_codigo_habilidade_nao_vazio CHECK (LENGTH(BTRIM(codigo_habilidade)) > 0),
    CONSTRAINT chk_questoes_topico_gap_nao_vazio        CHECK (LENGTH(BTRIM(topico_gap)) > 0)
);

-- ------------------------------------------------------------------------------
-- 2.5 RESPOSTAS_ALUNOS (Registro das respostas que alimentam o motor de gaps)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.respostas_alunos (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    aluno_id              UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    questao_id            UUID NOT NULL REFERENCES public.questoes(id) ON DELETE CASCADE,
    alternativa_escolhida TEXT NOT NULL,
    acertou               BOOLEAN NOT NULL,
    criado_em             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 2.6 ALUNO_GAPS (Consolidação de gaps de aprendizagem por aluno/turma/habilidade)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.aluno_gaps (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    aluno_id          UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    turma_id          UUID NOT NULL REFERENCES public.turmas(id) ON DELETE CASCADE,
    topico_gap        TEXT NOT NULL,
    codigo_habilidade TEXT NOT NULL,
    total_erros       INTEGER NOT NULL DEFAULT 1,
    nivel_criticidade TEXT NOT NULL DEFAULT 'baixo',
    criado_em         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    atualizado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_aluno_gaps_aluno_turma_habilidade
        UNIQUE (aluno_id, turma_id, codigo_habilidade),
    CONSTRAINT chk_aluno_gaps_total_erros
        CHECK (total_erros >= 1),
    CONSTRAINT chk_aluno_gaps_nivel_criticidade
        CHECK (nivel_criticidade IN ('baixo', 'medio', 'alto'))
);

-- ==============================================================================
-- 3. ÍNDICES DE PERFORMANCE E UNICIDADE CONCORRENTE
-- ==============================================================================

-- Turmas: consultas por professor, listagem de subturmas e unicidade por gap/habilidade
CREATE INDEX IF NOT EXISTS idx_turmas_professor_id
    ON public.turmas (professor_id);

CREATE INDEX IF NOT EXISTS idx_turmas_turma_pai_id
    ON public.turmas (turma_pai_id)
    WHERE turma_pai_id IS NOT NULL;

-- Garante atomicidade contra race condition quando vários alunos erram simultaneamente
CREATE UNIQUE INDEX IF NOT EXISTS uq_turmas_subturma_por_habilidade
    ON public.turmas (turma_pai_id, codigo_habilidade_vinculada)
    WHERE turma_pai_id IS NOT NULL AND codigo_habilidade_vinculada IS NOT NULL;

-- Turma Alunos: busca rápida das turmas em que um aluno está matriculado
CREATE INDEX IF NOT EXISTS idx_turma_alunos_aluno_turma
    ON public.turma_alunos (aluno_id, turma_id);

-- Atividades: filtro por turma e status
CREATE INDEX IF NOT EXISTS idx_atividades_turma_status
    ON public.atividades (turma_id, status);

-- Questões: junção com atividades e agrupamento por habilidade
CREATE INDEX IF NOT EXISTS idx_questoes_atividade_id
    ON public.questoes (atividade_id);

CREATE INDEX IF NOT EXISTS idx_questoes_codigo_habilidade
    ON public.questoes (codigo_habilidade);

-- Respostas dos Alunos: junções e consultas analíticas de erros
CREATE INDEX IF NOT EXISTS idx_respostas_alunos_questao_id
    ON public.respostas_alunos (questao_id);

CREATE INDEX IF NOT EXISTS idx_respostas_alunos_aluno_questao
    ON public.respostas_alunos (aluno_id, questao_id);

CREATE INDEX IF NOT EXISTS idx_respostas_alunos_apenas_erros
    ON public.respostas_alunos (aluno_id, questao_id)
    WHERE acertou = FALSE;

-- Aluno Gaps: dashboards do professor por turma/criticidade e visão do aluno
CREATE INDEX IF NOT EXISTS idx_aluno_gaps_turma_criticidade
    ON public.aluno_gaps (turma_id, nivel_criticidade, total_erros DESC);

CREATE INDEX IF NOT EXISTS idx_aluno_gaps_aluno_id
    ON public.aluno_gaps (aluno_id);

-- ==============================================================================
-- 4. TRIGGERS DE TIMESTAMPS AUTOMÁTICOS
-- ==============================================================================

DROP TRIGGER IF EXISTS trg_turmas_atualizado_em ON public.turmas;
CREATE TRIGGER trg_turmas_atualizado_em
    BEFORE UPDATE ON public.turmas
    FOR EACH ROW
    EXECUTE FUNCTION public.definir_atualizado_em();

DROP TRIGGER IF EXISTS trg_atividades_atualizado_em ON public.atividades;
CREATE TRIGGER trg_atividades_atualizado_em
    BEFORE UPDATE ON public.atividades
    FOR EACH ROW
    EXECUTE FUNCTION public.definir_atualizado_em();

DROP TRIGGER IF EXISTS trg_questoes_atualizado_em ON public.questoes;
CREATE TRIGGER trg_questoes_atualizado_em
    BEFORE UPDATE ON public.questoes
    FOR EACH ROW
    EXECUTE FUNCTION public.definir_atualizado_em();

DROP TRIGGER IF EXISTS trg_aluno_gaps_atualizado_em ON public.aluno_gaps;
CREATE TRIGGER trg_aluno_gaps_atualizado_em
    BEFORE UPDATE ON public.aluno_gaps
    FOR EACH ROW
    EXECUTE FUNCTION public.definir_atualizado_em();

-- ==============================================================================
-- 5. MOTOR AUTÔNOMO: FUNÇÃO PL/pgSQL E TRIGGER DE GAPS + SUBTURMAS
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.processar_gap_e_subturma_automatica()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_topico_gap        TEXT;
    v_codigo_habilidade TEXT;
    v_turma_mae_id      UUID;
    v_professor_id      UUID;
    v_disciplina        TEXT;
    v_subturma_id       UUID;
    v_nome_subturma     TEXT;
    v_codigo_acesso     TEXT;
BEGIN
    -- Segurança defensiva (o gatilho já possui cláusula WHEN (NEW.acertou = FALSE))
    IF NEW.acertou IS DISTINCT FROM FALSE THEN
        RETURN NEW;
    END IF;

    -- 1. Recupera os metadados da questão e resolve a turma-mãe
    --    (Se a atividade for dentro de uma subturma, ancora na turma-mãe para evitar aninhamento)
    SELECT
        BTRIM(q.topico_gap),
        BTRIM(q.codigo_habilidade),
        COALESCE(t.turma_pai_id, t.id)
    INTO
        v_topico_gap,
        v_codigo_habilidade,
        v_turma_mae_id
    FROM public.questoes q
    INNER JOIN public.atividades a ON a.id = q.atividade_id
    INNER JOIN public.turmas t     ON t.id = a.turma_id
    WHERE q.id = NEW.questao_id;

    -- Se a questão ou turma não existir, aborta silenciosamente sem bloquear o fluxo
    IF v_turma_mae_id IS NULL OR v_codigo_habilidade IS NULL OR v_topico_gap IS NULL THEN
        RETURN NEW;
    END IF;

    -- Busca professor e disciplina diretamente da turma-mãe
    SELECT
        t.professor_id,
        t.disciplina
    INTO
        v_professor_id,
        v_disciplina
    FROM public.turmas t
    WHERE t.id = v_turma_mae_id;

    IF v_professor_id IS NULL THEN
        RETURN NEW;
    END IF;

    -- 2. UPSERT em aluno_gaps:
    --    1 erro = 'baixo' | 2 erros = 'medio' | 3+ erros = 'alto'
    INSERT INTO public.aluno_gaps (
        aluno_id,
        turma_id,
        topico_gap,
        codigo_habilidade,
        total_erros,
        nivel_criticidade
    )
    VALUES (
        NEW.aluno_id,
        v_turma_mae_id,
        v_topico_gap,
        v_codigo_habilidade,
        1,
        'baixo'
    )
    ON CONFLICT (aluno_id, turma_id, codigo_habilidade)
    DO UPDATE SET
        total_erros = public.aluno_gaps.total_erros + 1,
        topico_gap = EXCLUDED.topico_gap,
        nivel_criticidade = CASE
            WHEN public.aluno_gaps.total_erros + 1 >= 3 THEN 'alto'
            WHEN public.aluno_gaps.total_erros + 1 = 2  THEN 'medio'
            ELSE 'baixo'
        END,
        atualizado_em = NOW();

    -- 3. Busca a subturma vinculada à turma-mãe e à habilidade do gap
    SELECT t.id
    INTO v_subturma_id
    FROM public.turmas t
    WHERE t.turma_pai_id = v_turma_mae_id
      AND t.codigo_habilidade_vinculada = v_codigo_habilidade
    LIMIT 1;

    -- 4. Se não existir, cria a subturma automaticamente de forma segura contra concorrência
    IF v_subturma_id IS NULL THEN
        v_nome_subturma := FORMAT('Reforço: %s (%s)', v_topico_gap, v_codigo_habilidade);
        v_codigo_acesso := 'REF-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', '') FROM 1 FOR 8));

        INSERT INTO public.turmas (
            professor_id,
            nome,
            disciplina,
            codigo_acesso,
            turma_pai_id,
            topico_gap_vinculado,
            codigo_habilidade_vinculada
        )
        VALUES (
            v_professor_id,
            v_nome_subturma,
            v_disciplina,
            v_codigo_acesso,
            v_turma_mae_id,
            v_topico_gap,
            v_codigo_habilidade
        )
        ON CONFLICT (turma_pai_id, codigo_habilidade_vinculada)
            WHERE turma_pai_id IS NOT NULL AND codigo_habilidade_vinculada IS NOT NULL
        DO NOTHING
        RETURNING id INTO v_subturma_id;

        -- Caso outra transação concorrente tenha acabado de criar a subturma, recupera o ID vencedor
        IF v_subturma_id IS NULL THEN
            SELECT t.id
            INTO v_subturma_id
            FROM public.turmas t
            WHERE t.turma_pai_id = v_turma_mae_id
              AND t.codigo_habilidade_vinculada = v_codigo_habilidade
            LIMIT 1;
        END IF;
    END IF;

    -- 5. Matricula automaticamente o aluno na subturma (sem duplicidade)
    IF v_subturma_id IS NOT NULL THEN
        INSERT INTO public.turma_alunos (turma_id, aluno_id)
        VALUES (v_subturma_id, NEW.aluno_id)
        ON CONFLICT (turma_id, aluno_id) DO NOTHING;
    END IF;

    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.processar_gap_e_subturma_automatica() IS
    'Motor autônomo Aprende+: registra/incrementa gaps, cria subturma de reforço sob demanda e matricula o aluno automaticamente.';

DROP TRIGGER IF EXISTS trg_apos_resposta_aluno ON public.respostas_alunos;
CREATE TRIGGER trg_apos_resposta_aluno
    AFTER INSERT ON public.respostas_alunos
    FOR EACH ROW
    WHEN (NEW.acertou = FALSE)
    EXECUTE FUNCTION public.processar_gap_e_subturma_automatica();

-- ==============================================================================
-- 6. FUNÇÕES AUXILIARES DE RLS (EVITAM RECURSÃO INFINITA ENTRE turmas/turma_alunos)
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.usuario_e_professor_da_turma(p_turma_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.turmas t
        WHERE t.id = p_turma_id
          AND t.professor_id = auth.uid()
    );
$$;

CREATE OR REPLACE FUNCTION public.usuario_esta_matriculado_na_turma(p_turma_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.turma_alunos ta
        WHERE ta.turma_id = p_turma_id
          AND ta.aluno_id = auth.uid()
    );
$$;

-- ==============================================================================
-- 7. ROW LEVEL SECURITY (RLS) — HABILITAÇÃO E POLÍTICAS
-- ==============================================================================

ALTER TABLE public.turmas           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.turma_alunos     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.atividades       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questoes         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.respostas_alunos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aluno_gaps       ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- 7.1 POLÍTICAS: turmas
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "turmas_professor_gerencia_proprias" ON public.turmas;
CREATE POLICY "turmas_professor_gerencia_proprias"
    ON public.turmas
    FOR ALL
    TO authenticated
    USING (professor_id = auth.uid())
    WITH CHECK (professor_id = auth.uid());

DROP POLICY IF EXISTS "turmas_aluno_leitura_matriculadas" ON public.turmas;
CREATE POLICY "turmas_aluno_leitura_matriculadas"
    ON public.turmas
    FOR SELECT
    TO authenticated
    USING (public.usuario_esta_matriculado_na_turma(id));

-- ------------------------------------------------------------------------------
-- 7.2 POLÍTICAS: turma_alunos
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "turma_alunos_professor_gerencia" ON public.turma_alunos;
CREATE POLICY "turma_alunos_professor_gerencia"
    ON public.turma_alunos
    FOR ALL
    TO authenticated
    USING (public.usuario_e_professor_da_turma(turma_id))
    WITH CHECK (public.usuario_e_professor_da_turma(turma_id));

DROP POLICY IF EXISTS "turma_alunos_aluno_leitura_proprias" ON public.turma_alunos;
CREATE POLICY "turma_alunos_aluno_leitura_proprias"
    ON public.turma_alunos
    FOR SELECT
    TO authenticated
    USING (aluno_id = auth.uid());

-- ------------------------------------------------------------------------------
-- 7.3 POLÍTICAS: atividades
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "atividades_professor_gerencia" ON public.atividades;
CREATE POLICY "atividades_professor_gerencia"
    ON public.atividades
    FOR ALL
    TO authenticated
    USING (public.usuario_e_professor_da_turma(turma_id))
    WITH CHECK (public.usuario_e_professor_da_turma(turma_id));

DROP POLICY IF EXISTS "atividades_aluno_leitura_matriculadas" ON public.atividades;
CREATE POLICY "atividades_aluno_leitura_matriculadas"
    ON public.atividades
    FOR SELECT
    TO authenticated
    USING (public.usuario_esta_matriculado_na_turma(turma_id));

-- ------------------------------------------------------------------------------
-- 7.4 POLÍTICAS: questoes
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "questoes_professor_gerencia" ON public.questoes;
CREATE POLICY "questoes_professor_gerencia"
    ON public.questoes
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.atividades a
            WHERE a.id = questoes.atividade_id
              AND public.usuario_e_professor_da_turma(a.turma_id)
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1
            FROM public.atividades a
            WHERE a.id = questoes.atividade_id
              AND public.usuario_e_professor_da_turma(a.turma_id)
        )
    );

DROP POLICY IF EXISTS "questoes_aluno_leitura_matriculadas" ON public.questoes;
CREATE POLICY "questoes_aluno_leitura_matriculadas"
    ON public.questoes
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.atividades a
            WHERE a.id = questoes.atividade_id
              AND public.usuario_esta_matriculado_na_turma(a.turma_id)
        )
    );

-- ------------------------------------------------------------------------------
-- 7.5 POLÍTICAS: respostas_alunos
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "respostas_professor_leitura_suas_turmas" ON public.respostas_alunos;
CREATE POLICY "respostas_professor_leitura_suas_turmas"
    ON public.respostas_alunos
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.questoes q
            INNER JOIN public.atividades a ON a.id = q.atividade_id
            WHERE q.id = respostas_alunos.questao_id
              AND public.usuario_e_professor_da_turma(a.turma_id)
        )
    );

DROP POLICY IF EXISTS "respostas_aluno_leitura_proprias" ON public.respostas_alunos;
CREATE POLICY "respostas_aluno_leitura_proprias"
    ON public.respostas_alunos
    FOR SELECT
    TO authenticated
    USING (aluno_id = auth.uid());

DROP POLICY IF EXISTS "respostas_aluno_insere_em_atividade_ativa" ON public.respostas_alunos;
CREATE POLICY "respostas_aluno_insere_em_atividade_ativa"
    ON public.respostas_alunos
    FOR INSERT
    TO authenticated
    WITH CHECK (
        aluno_id = auth.uid()
        AND EXISTS (
            SELECT 1
            FROM public.questoes q
            INNER JOIN public.atividades a ON a.id = q.atividade_id
            WHERE q.id = respostas_alunos.questao_id
              AND a.status = 'ativa'
              AND public.usuario_esta_matriculado_na_turma(a.turma_id)
        )
    );

-- ------------------------------------------------------------------------------
-- 7.6 POLÍTICAS: aluno_gaps (Escrita exclusiva do motor/trigger SECURITY DEFINER)
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "aluno_gaps_professor_leitura_suas_turmas" ON public.aluno_gaps;
CREATE POLICY "aluno_gaps_professor_leitura_suas_turmas"
    ON public.aluno_gaps
    FOR SELECT
    TO authenticated
    USING (public.usuario_e_professor_da_turma(turma_id));

DROP POLICY IF EXISTS "aluno_gaps_aluno_leitura_proprios" ON public.aluno_gaps;
CREATE POLICY "aluno_gaps_aluno_leitura_proprios"
    ON public.aluno_gaps
    FOR SELECT
    TO authenticated
    USING (aluno_id = auth.uid());

COMMIT;
