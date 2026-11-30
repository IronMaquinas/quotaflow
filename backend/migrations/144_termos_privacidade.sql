-- 144_termos_privacidade.sql — etapa L1: ⚖ Termos de Uso, Política de Privacidade (LGPD) e pedido de exclusão de conta
--   aceites_termos      → cada aceite: quem (empresa ou fornecedor + usuário), qual versão, quando, IP e navegador (prova do consentimento/contrato)
--   tenants.termos_versao / termos_aceito_em            → versão vigente aceita pela empresa (o admin aceita pela empresa)
--   fornecedores.termos_versao / termos_aceito_em       → idem para o fornecedor do portal
--   pedidos_exclusao    → o administrador pede a exclusão da conta da empresa: 15 dias para desistir, depois a plataforma executa
-- Idempotente.
DO $$
DECLARE tid text;
BEGIN
  SELECT format_type(a.atttypid, a.atttypmod) INTO tid FROM pg_attribute a WHERE a.attrelid = 'public.tenants'::regclass AND a.attname = 'id' AND NOT a.attisdropped;
  IF to_regclass('public.aceites_termos') IS NULL THEN
    EXECUTE format($f$ CREATE TABLE public.aceites_termos (
      id bigserial PRIMARY KEY, tenant_id %1$s REFERENCES public.tenants(id) ON DELETE SET NULL, fornecedor_id text, usuario_id text, usuario_nome text, usuario_email text,
      documento text NOT NULL DEFAULT 'termos_e_privacidade', versao text NOT NULL, origem text, ip text, user_agent text, aceito_em timestamptz NOT NULL DEFAULT now()) $f$, tid);
  END IF;
  IF to_regclass('public.pedidos_exclusao') IS NULL THEN
    EXECUTE format($f$ CREATE TABLE public.pedidos_exclusao (
      id bigserial PRIMARY KEY, tenant_id %1$s NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE, usuario_id text, usuario_nome text, usuario_email text,
      motivo text, status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'cancelado', 'concluido')), executar_apos timestamptz NOT NULL,
      criado_em timestamptz NOT NULL DEFAULT now(), cancelado_em timestamptz, concluido_em timestamptz) $f$, tid);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS aceites_termos_tenant_idx ON public.aceites_termos (tenant_id, aceito_em DESC);
CREATE INDEX IF NOT EXISTS pedidos_exclusao_tenant_idx ON public.pedidos_exclusao (tenant_id, status);
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS termos_versao text;
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS termos_aceito_em timestamptz;
DO $$ BEGIN
  IF to_regclass('public.fornecedores') IS NOT NULL THEN
    ALTER TABLE public.fornecedores ADD COLUMN IF NOT EXISTS termos_versao text;
    ALTER TABLE public.fornecedores ADD COLUMN IF NOT EXISTS termos_aceito_em timestamptz;
  END IF;
END $$;
NOTIFY pgrst, 'reload schema';
