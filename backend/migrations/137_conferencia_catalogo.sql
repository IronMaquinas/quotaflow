-- 137_conferencia_catalogo.sql — etapa Q14: 🔎 conferência do upload pelo próprio fornecedor + fila da plataforma
--   fornecedor_produtos.conferencia_status   null = ok (aparece na cotação) · 'pendente' (não aparece) · 'ignorado' (não carrega)
--   fornecedor_produtos.conferencia_etapa    'fornecedor' (ele confere no portal) · 'plataforma' (Console: aprovar | corrigir | ignorar)
--   fornecedor_produtos.conferencia_motivos  [{tipo: variacao | fora_padrao | parecido | pn_diferente, ...}]
--   fornecedor_produtos.conferencia_desde / conferencia_resolvida_por / conferencia_resolvida_em
-- E versiona a função buscar_fornecedores_para_item (antes só existia no Supabase) com duas mudanças:
--   (1) não devolve produto em conferência nem ignorado; (2) a categoria só filtra se vier (o backend deixou de mandar).
-- Idempotente.

DO $$ BEGIN
  IF to_regclass('public.fornecedor_produtos') IS NOT NULL THEN
    ALTER TABLE public.fornecedor_produtos ADD COLUMN IF NOT EXISTS conferencia_status text;
    ALTER TABLE public.fornecedor_produtos ADD COLUMN IF NOT EXISTS conferencia_etapa text;
    ALTER TABLE public.fornecedor_produtos ADD COLUMN IF NOT EXISTS conferencia_motivos jsonb;
    ALTER TABLE public.fornecedor_produtos ADD COLUMN IF NOT EXISTS conferencia_desde timestamptz;
    ALTER TABLE public.fornecedor_produtos ADD COLUMN IF NOT EXISTS conferencia_resolvida_por text;
    ALTER TABLE public.fornecedor_produtos ADD COLUMN IF NOT EXISTS conferencia_resolvida_em timestamptz;
    CREATE INDEX IF NOT EXISTS fornecedor_produtos_conferencia_idx ON public.fornecedor_produtos (conferencia_status, conferencia_etapa) WHERE conferencia_status IS NOT NULL;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.buscar_fornecedores_para_item(p_pn text, p_nome text, p_descricao text, p_categoria text DEFAULT NULL::text, p_limite integer DEFAULT 3)
 RETURNS TABLE(fornecedor_produto_id bigint, fornecedor_id bigint, fornecedor_nome text, nome_raw text, pn_raw text, preco_unitario numeric, unidade text, tipo_match text, confianca numeric)
 LANGUAGE plpgsql
 STABLE
AS $function$
DECLARE
  v_pn_normalizado TEXT := normalizar_pn(p_pn);
  v_texto_normalizado TEXT := normalizar_texto(coalesce(p_nome,'') || ' ' || coalesce(p_descricao,''));
  v_nome_normalizado TEXT := normalizar_texto(coalesce(p_nome,''));
BEGIN
  IF v_pn_normalizado <> '' THEN
    RETURN QUERY
    SELECT fp.id, fp.fornecedor_id, f.nome, fp.nome_raw, fp.pn_raw, fp.preco_unitario, fp.unidade,
           'pn'::text, 100::numeric
    FROM fornecedor_produtos fp
    JOIN fornecedores f ON f.id = fp.fornecedor_id
    WHERE fp.ativo = true AND fp.conferencia_status IS NULL AND fp.pn_normalizado = v_pn_normalizado
    ORDER BY fp.preco_unitario ASC
    LIMIT p_limite;

    IF FOUND THEN
      RETURN;
    END IF;
  END IF;

  PERFORM set_limit(0.25);

  IF v_nome_normalizado <> '' THEN
    RETURN QUERY
    SELECT fp.id, fp.fornecedor_id, f.nome, fp.nome_raw, fp.pn_raw, fp.preco_unitario, fp.unidade,
           'nome'::text,
           round((similarity(normalizar_texto(fp.nome_raw), v_nome_normalizado) * 70)::numeric, 1)
    FROM fornecedor_produtos fp
    JOIN fornecedores f ON f.id = fp.fornecedor_id
    WHERE fp.ativo = true AND fp.conferencia_status IS NULL
      AND (p_categoria IS NULL OR fp.categoria = p_categoria)
      AND normalizar_texto(fp.nome_raw) % v_nome_normalizado
    ORDER BY similarity(normalizar_texto(fp.nome_raw), v_nome_normalizado) DESC, fp.preco_unitario ASC
    LIMIT p_limite;

    IF FOUND THEN
      RETURN;
    END IF;
  END IF;

  RETURN QUERY
  SELECT fp.id, fp.fornecedor_id, f.nome, fp.nome_raw, fp.pn_raw, fp.preco_unitario, fp.unidade,
         'descricao'::text,
         round((similarity(fp.texto_normalizado, v_texto_normalizado) * 70)::numeric, 1)
  FROM fornecedor_produtos fp
  JOIN fornecedores f ON f.id = fp.fornecedor_id
  WHERE fp.ativo = true AND fp.conferencia_status IS NULL
    AND (p_categoria IS NULL OR fp.categoria = p_categoria)
    AND fp.texto_normalizado % v_texto_normalizado
  ORDER BY similarity(fp.texto_normalizado, v_texto_normalizado) DESC, fp.preco_unitario ASC
  LIMIT p_limite;
END;
$function$;
