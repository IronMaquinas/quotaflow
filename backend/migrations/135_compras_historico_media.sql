-- 135_compras_historico_media.sql — etapa Q8: ⏱ aprendizado por média
--   compras_item_fornecedor.historico → últimas compras (até 10): [{ valor, lead_time_dias, recebido_em, numero_oc }]
--   Lead time para planejar = média das 3 últimas entregas (12 meses), para cima; se a última foi mais longa, vale a última.
--   Preço de referência continua a última compra (mostra a média das 3 e a variação).
-- Idempotente; a linha que já existe vira o 1º item do histórico.
ALTER TABLE public.compras_item_fornecedor ADD COLUMN IF NOT EXISTS historico jsonb NOT NULL DEFAULT '[]'::jsonb;
UPDATE public.compras_item_fornecedor
   SET historico = jsonb_build_array(jsonb_build_object('valor', ultimo_valor, 'lead_time_dias', ultimo_lead_time_dias, 'recebido_em', ultimo_recebimento_em, 'numero_oc', numero_oc))
 WHERE historico = '[]'::jsonb AND ultimo_recebimento_em IS NOT NULL;
