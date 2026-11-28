-- 134_cancelar_oc.sql — etapa Q7b: ❌ cancelar ordem de compra já emitida/aprovada
--   ordens_venda.cancelada_em / cancelada_por / cancelada_por_nome / motivo_cancelamento
--   ordem_venda_itens.quantidade_cancelada → saldo que não vem mais (cancelamento com entrega parcial)
-- Só acrescenta colunas (idempotente).
ALTER TABLE public.ordens_venda ADD COLUMN IF NOT EXISTS cancelada_em timestamptz;
ALTER TABLE public.ordens_venda ADD COLUMN IF NOT EXISTS cancelada_por text;
ALTER TABLE public.ordens_venda ADD COLUMN IF NOT EXISTS cancelada_por_nome text;
ALTER TABLE public.ordens_venda ADD COLUMN IF NOT EXISTS motivo_cancelamento text;
ALTER TABLE public.ordem_venda_itens ADD COLUMN IF NOT EXISTS quantidade_cancelada numeric NOT NULL DEFAULT 0;
