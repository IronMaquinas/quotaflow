-- 146_campanha_fundadores.sql — etapa Q41: 🎁 campanha de fundadores (desconto automático) e teto de usuários por empresa
-- Idempotente (pode rodar 2×). Rodar no SQL Editor do Supabase, depois da 145.
--   plataforma_campanhas: código do link (#signup?promo=CODIGO), desconto do 1º período (75% por 12 meses, contados da 1ª cobrança),
--     desconto depois (50% para sempre, enquanto a assinatura estiver ativa), vagas, teto de usuários, data final para aderir.
--   tenants.campanha_*: a empresa que entrou pelo link — pendente (aguardando aprovação da plataforma) · fundador · recusado ·
--     encerrado (cancelou a assinatura: perde o desconto, mesmo se voltar).
--   tenants.max_usuarios: teto de usuários ativos da empresa (NULL = sem teto). Colaborador e locatário não contam.
CREATE TABLE IF NOT EXISTS public.plataforma_campanhas (
  id bigserial PRIMARY KEY,
  codigo text NOT NULL,
  nome text NOT NULL,
  desconto_inicial numeric(5,2) NOT NULL DEFAULT 75,
  meses_inicial integer NOT NULL DEFAULT 12,
  desconto_depois numeric(5,2) NOT NULL DEFAULT 50,
  vagas integer NOT NULL DEFAULT 15,
  max_usuarios integer,
  ate date,
  ativa boolean NOT NULL DEFAULT true,
  criado_em timestamptz NOT NULL DEFAULT now(),
  criado_por text
);
CREATE UNIQUE INDEX IF NOT EXISTS plataforma_campanhas_codigo_uq ON public.plataforma_campanhas (lower(codigo));
ALTER TABLE public.plataforma_campanhas ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS campanha_id bigint REFERENCES public.plataforma_campanhas(id) ON DELETE SET NULL;
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS campanha_status text;
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS campanha_em timestamptz;
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS campanha_decidido_em timestamptz;
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS campanha_obs text;
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS max_usuarios integer;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'tenants_campanha_status_ck') THEN
    ALTER TABLE public.tenants ADD CONSTRAINT tenants_campanha_status_ck
      CHECK (campanha_status IS NULL OR campanha_status IN ('pendente','fundador','recusado','encerrado'));
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS tenants_campanha_idx ON public.tenants (campanha_id, campanha_status);
