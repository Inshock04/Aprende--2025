-- ==============================================================================
-- APRENDE+ — PLANOS DE ESTUDO PERSONALIZADOS POR IA (PROCESSAMENTO ASSÍNCRONO)
-- Banco de Dados: PostgreSQL / Supabase
-- Script idempotente para suporte ao endpoint POST /api/diagnostico/submeter
-- e consulta leve GET /api/diagnostico/plano/:alunoId/:atividadeId.
-- ==============================================================================

BEGIN;

-- 1. Garante colunas de gabarito em public.questoes para correção 100% no servidor
ALTER TABLE public.questoes
    ADD COLUMN IF NOT EXISTS alternativa_correta TEXT NULL,
    ADD COLUMN IF NOT EXISTS explicacao_base     TEXT NULL;

-- 2. Tabela de planos de estudo gerados de forma assíncrona pela Gemini API
CREATE TABLE IF NOT EXISTS public.planos_estudo_aluno (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    aluno_id          UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    atividade_id      UUID NOT NULL REFERENCES public.atividades(id) ON DELETE CASCADE,
    status_geracao    TEXT NOT NULL DEFAULT 'GERANDO',
    status_aprovacao  TEXT NOT NULL DEFAULT 'PENDENTE_APROVACAO',
    gaps_processados  JSONB NOT NULL DEFAULT '[]'::jsonb,
    plano_cards       JSONB NULL,
    modelo_ia         TEXT NULL,
    erro_mensagem     TEXT NULL,
    criado_em         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    atualizado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_planos_estudo_aluno_atividade
        UNIQUE (aluno_id, atividade_id),
    CONSTRAINT chk_planos_status_geracao
        CHECK (status_geracao IN ('GERANDO', 'PRONTO', 'ERRO')),
    CONSTRAINT chk_planos_status_aprovacao
        CHECK (status_aprovacao IN ('PENDENTE_APROVACAO', 'DISPONIVEL', 'REJEITADO'))
);

COMMENT ON TABLE public.planos_estudo_aluno IS
    'Armazena o ciclo de vida assíncrono (GERANDO -> PRONTO) e os cards compactos do plano de estudo gerado pela Gemini API.';

-- 3. Índices de consulta rápida (polling leve / lookup por aluno e atividade)
CREATE INDEX IF NOT EXISTS idx_planos_estudo_aluno_lookup
    ON public.planos_estudo_aluno (aluno_id, atividade_id, status_geracao);

CREATE INDEX IF NOT EXISTS idx_planos_estudo_aprovacao
    ON public.planos_estudo_aluno (status_aprovacao, atualizado_em DESC);

-- 4. Trigger de timestamp automático
DROP TRIGGER IF EXISTS trg_planos_estudo_aluno_atualizado_em ON public.planos_estudo_aluno;
CREATE TRIGGER trg_planos_estudo_aluno_atualizado_em
    BEFORE UPDATE ON public.planos_estudo_aluno
    FOR EACH ROW
    EXECUTE FUNCTION public.definir_atualizado_em();

-- 5. Row Level Security (RLS)
ALTER TABLE public.planos_estudo_aluno ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "planos_estudo_aluno_leitura_proprio" ON public.planos_estudo_aluno;
CREATE POLICY "planos_estudo_aluno_leitura_proprio"
    ON public.planos_estudo_aluno
    FOR SELECT
    TO authenticated
    USING (aluno_id = auth.uid());

DROP POLICY IF EXISTS "planos_estudo_professor_leitura_e_aprovacao" ON public.planos_estudo_aluno;
CREATE POLICY "planos_estudo_professor_leitura_e_aprovacao"
    ON public.planos_estudo_aluno
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.atividades a
            WHERE a.id = planos_estudo_aluno.atividade_id
              AND public.usuario_e_professor_da_turma(a.turma_id)
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1
            FROM public.atividades a
            WHERE a.id = planos_estudo_aluno.atividade_id
              AND public.usuario_e_professor_da_turma(a.turma_id)
        )
    );

-- 6. Habilita Supabase Realtime para atualização instantânea na tela do aluno sem travar
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM pg_publication
        WHERE pubname = 'supabase_realtime'
    ) AND NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = 'planos_estudo_aluno'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.planos_estudo_aluno;
    END IF;
END
$$;

COMMIT;
