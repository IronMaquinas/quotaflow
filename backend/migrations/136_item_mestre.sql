-- 136_item_mestre.sql — etapa Q13: 🧩 item padrão mestre (o mesmo item entre fornecedores e empresas)
--   itens_mestre            → cadastro mestre da plataforma (nome padrão + chave padrão do nome + palavras da chave)
--   item_mestre_pns         → part numbers equivalentes de cada mestre (PN normalizado: só letras e números, maiúsculo)
--   item_mestre_revisoes    → fila "possíveis iguais" do Console da Plataforma (juntar / separar)
--   fornecedor_produtos.item_mestre_id / vinculo_mestre   (pn · chave · novo · revisao · manual)
--   catalogo_itens.item_mestre_id / vinculo_mestre
-- Só cria tabelas e acrescenta colunas (idempotente). Não mexe em buscar_fornecedores_para_item (continua de reserva).

CREATE TABLE IF NOT EXISTS public.itens_mestre (
  id bigserial PRIMARY KEY,
  nome text NOT NULL,
  chave text NOT NULL,
  tokens text[] NOT NULL DEFAULT '{}',
  categoria text,
  unidade text,
  ativo boolean NOT NULL DEFAULT true,
  fundido_em bigint REFERENCES public.itens_mestre(id) ON DELETE SET NULL,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS itens_mestre_chave_idx ON public.itens_mestre (chave) WHERE ativo;
CREATE INDEX IF NOT EXISTS itens_mestre_tokens_idx ON public.itens_mestre USING gin (tokens);

CREATE TABLE IF NOT EXISTS public.item_mestre_pns (
  id bigserial PRIMARY KEY,
  item_mestre_id bigint NOT NULL REFERENCES public.itens_mestre(id) ON DELETE CASCADE,
  pn_normalizado text NOT NULL,
  pn_raw text,
  marca text,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS item_mestre_pns_uk ON public.item_mestre_pns (item_mestre_id, pn_normalizado);
CREATE INDEX IF NOT EXISTS item_mestre_pns_pn_idx ON public.item_mestre_pns (pn_normalizado);

CREATE TABLE IF NOT EXISTS public.item_mestre_revisoes (
  id bigserial PRIMARY KEY,
  item_mestre_id bigint NOT NULL REFERENCES public.itens_mestre(id) ON DELETE CASCADE,
  candidato_id bigint NOT NULL REFERENCES public.itens_mestre(id) ON DELETE CASCADE,
  motivo text NOT NULL DEFAULT 'parecido',
  semelhanca numeric,
  status text NOT NULL DEFAULT 'pendente',
  resolvido_em timestamptz,
  resolvido_por text,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS item_mestre_revisoes_uk ON public.item_mestre_revisoes (item_mestre_id, candidato_id);
CREATE INDEX IF NOT EXISTS item_mestre_revisoes_status_idx ON public.item_mestre_revisoes (status);

DO $$ BEGIN
  IF to_regclass('public.fornecedor_produtos') IS NOT NULL THEN
    ALTER TABLE public.fornecedor_produtos ADD COLUMN IF NOT EXISTS item_mestre_id bigint REFERENCES public.itens_mestre(id) ON DELETE SET NULL;
    ALTER TABLE public.fornecedor_produtos ADD COLUMN IF NOT EXISTS vinculo_mestre text;
    CREATE INDEX IF NOT EXISTS fornecedor_produtos_mestre_idx ON public.fornecedor_produtos (item_mestre_id);
  END IF;
END $$;

ALTER TABLE public.catalogo_itens ADD COLUMN IF NOT EXISTS item_mestre_id bigint REFERENCES public.itens_mestre(id) ON DELETE SET NULL;
ALTER TABLE public.catalogo_itens ADD COLUMN IF NOT EXISTS vinculo_mestre text;
CREATE INDEX IF NOT EXISTS catalogo_itens_mestre_idx ON public.catalogo_itens (item_mestre_id);

-- O backend usa a service key; mesmo assim, sem acesso direto pelo navegador.
ALTER TABLE public.itens_mestre ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_mestre_pns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_mestre_revisoes ENABLE ROW LEVEL SECURITY;
