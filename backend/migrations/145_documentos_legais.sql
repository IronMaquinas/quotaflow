-- 145_documentos_legais.sql — etapa L2: ⚖ Termos de Uso e Política de Privacidade editáveis no Console da Plataforma (sem deploy)
--   documentos_legais: cada versão guarda os dados da empresa (marca, razão social, CNPJ…) e o texto dos dois documentos (seções).
--   status: rascunho (só 1 por vez) → publicado. A última publicada é a vigente; publicar pede novo aceite dos admins das empresas.
-- Idempotente.
CREATE TABLE IF NOT EXISTS public.documentos_legais (
  id bigserial PRIMARY KEY,
  versao text,
  status text NOT NULL DEFAULT 'rascunho' CHECK (status IN ('rascunho', 'publicado')),
  dados jsonb NOT NULL DEFAULT '{}'::jsonb,
  termos jsonb NOT NULL DEFAULT '[]'::jsonb,
  privacidade jsonb NOT NULL DEFAULT '[]'::jsonb,
  nota text,
  criado_em timestamptz NOT NULL DEFAULT now(), criado_por text,
  atualizado_em timestamptz, publicado_em timestamptz, publicado_por text
);
CREATE UNIQUE INDEX IF NOT EXISTS documentos_legais_versao_uk ON public.documentos_legais (versao) WHERE versao IS NOT NULL;
CREATE INDEX IF NOT EXISTS documentos_legais_pub_idx ON public.documentos_legais (status, publicado_em DESC);
NOTIFY pgrst, 'reload schema';
