-- 139_nps_envio_automatico.sql — etapa Q26: ⭐ envio automático do NPS vira opção da empresa (desligado por padrão)
--   tenants.nps_envio_automatico → true: a pesquisa sai sozinha quando o pedido fica Concluído; false (padrão): só manual
-- Idempotente. Ninguém passa a receber pesquisa sem a empresa ligar.
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS nps_envio_automatico boolean NOT NULL DEFAULT false;
