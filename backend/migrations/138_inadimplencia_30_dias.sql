-- 138_inadimplencia_30_dias.sql — etapa Q16: ⚠️ inadimplente por 30 dias → suspensa automaticamente (só leitura)
--   tenant_assinaturas.inadimplente_desde  → dia em que passou para inadimplente (o Console grava; sair limpa)
-- Idempotente. Quem já está inadimplente hoje começa a contar a partir de agora (não é suspenso de surpresa).
DO $$ BEGIN
  IF to_regclass('public.tenant_assinaturas') IS NOT NULL THEN
    ALTER TABLE public.tenant_assinaturas ADD COLUMN IF NOT EXISTS inadimplente_desde date;
    UPDATE public.tenant_assinaturas SET inadimplente_desde = current_date WHERE situacao = 'inadimplente' AND inadimplente_desde IS NULL;
  END IF;
END $$;
