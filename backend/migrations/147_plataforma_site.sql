-- 147_plataforma_site.sql — etapa Q42: 🌐 dados da página inicial (landing), editáveis no Console
-- Idempotente (pode rodar 2×). Rodar no SQL Editor do Supabase, depois da 146.
--   plataforma_config: chave → valor (jsonb). Chave 'site': WhatsApp e e-mail de contato e a campanha em destaque.
CREATE TABLE IF NOT EXISTS public.plataforma_config (
  chave text PRIMARY KEY,
  valor jsonb NOT NULL DEFAULT '{}'::jsonb,
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_por text
);
ALTER TABLE public.plataforma_config ENABLE ROW LEVEL SECURITY;
