-- 133_lead_time_compras.sql — etapa Q7: ⏱ lead time e "o sistema aprende com as compras"
--   catalogo_itens.lead_time_dias        → prazo de entrega informado para o item (vale até haver histórico)
--   tenants.folga_compra_dias            → folga para cotar antes do lead time (NULL = padrão 7; o roteiro de boas-vindas pede para confirmar)
--   ordens_venda.aprovada_em             → quando a OC foi aprovada (o lead time aprendido conta daqui até a 1ª entrega)
--   compras_item_fornecedor              → por empresa × item × fornecedor: último valor de compra, último lead time, datas e OC
--   chamados.rm_lembrete_tarefa_id       → tarefa "gerar requisição de material" criada para a OS do plano
-- Idempotente; tipo do id do tenant lido do banco.
ALTER TABLE public.catalogo_itens ADD COLUMN IF NOT EXISTS lead_time_dias integer;
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS folga_compra_dias integer;
ALTER TABLE public.ordens_venda ADD COLUMN IF NOT EXISTS aprovada_em timestamptz;
ALTER TABLE public.chamados ADD COLUMN IF NOT EXISTS rm_lembrete_tarefa_id text;
DO $$
DECLARE tid text;
BEGIN
  SELECT format_type(a.atttypid, a.atttypmod) INTO tid FROM pg_attribute a WHERE a.attrelid = 'public.tenants'::regclass AND a.attname = 'id' AND NOT a.attisdropped;
  IF to_regclass('public.compras_item_fornecedor') IS NULL THEN
    EXECUTE format($f$ CREATE TABLE public.compras_item_fornecedor (
      id bigserial PRIMARY KEY, tenant_id %1$s NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
      item_catalogo_id text NOT NULL, fornecedor_id text NOT NULL, fornecedor_nome text,
      ultimo_valor numeric, ultimo_lead_time_dias integer, ultima_aprovacao_em timestamptz, ultimo_recebimento_em timestamptz,
      ordem_venda_id text, numero_oc text, compras integer NOT NULL DEFAULT 1,
      criado_em timestamptz NOT NULL DEFAULT now(), atualizado_em timestamptz NOT NULL DEFAULT now()) $f$, tid);
  END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS compras_item_fornecedor_uk ON public.compras_item_fornecedor (tenant_id, item_catalogo_id, fornecedor_id);
CREATE INDEX IF NOT EXISTS compras_item_fornecedor_item ON public.compras_item_fornecedor (tenant_id, item_catalogo_id);
-- OCs já aprovadas antes desta migration: usa a última atualização como aproximação (só se ainda vazio)
UPDATE public.ordens_venda SET aprovada_em = COALESCE(atualizado_em, criado_em) WHERE aprovada_em IS NULL AND status IN ('aprovada', 'faturada', 'parcial_recebido', 'recebido');
