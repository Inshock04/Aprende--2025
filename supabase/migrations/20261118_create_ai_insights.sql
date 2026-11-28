-- ==============================================================================
-- TABELA DE ARMAZENAMENTO E CACHE DE INSIGHTS GERADOS PELO GEMINI
-- Execute este script no SQL Editor do Supabase para persistir os insights no banco.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS ai_insights (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    target_type TEXT NOT NULL CHECK (target_type IN ('submission', 'student', 'class')),
    target_id TEXT NOT NULL,
    subject_id UUID NULL REFERENCES subjects(id) ON DELETE SET NULL,
    model TEXT NOT NULL,
    payload JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_insights_target
    ON ai_insights (target_type, target_id, created_at DESC);

ALTER TABLE ai_insights ENABLE ROW LEVEL SECURITY;

-- Usuários autenticados podem consultar insights (a API NestJS gerencia escrita via Service Role)
CREATE POLICY "authenticated_read_ai_insights"
ON ai_insights FOR SELECT TO authenticated
USING (true);
