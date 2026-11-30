-- 142_turismo_parceria_antt.sql — etapa T4: 🤝 ponte agência ↔ empresa de ônibus · 📄 relação de passageiros da ANTT
--   viagem_parcerias → a agência convida a empresa de ônibus (CNPJ + e-mail) para UM ônibus da viagem:
--     convidado → ativo (aceitou, com parceiro_tenant_id) · recusado · removido (a agência tirou) — token guardado só como hash
--   viagem_onibus.antt_licenca / antt_registro / nota_fiscal / renavam → cabeçalho da relação de passageiros (Res. ANTT 4.777/2015, arts. 32 e 36)
--   viagem_passageiros.documento_orgao → órgão emissor do documento (exigido na relação, art. 36)
-- Idempotente.
ALTER TABLE public.viagem_onibus ADD COLUMN IF NOT EXISTS antt_licenca text;
ALTER TABLE public.viagem_onibus ADD COLUMN IF NOT EXISTS antt_registro text;
ALTER TABLE public.viagem_onibus ADD COLUMN IF NOT EXISTS nota_fiscal text;
ALTER TABLE public.viagem_onibus ADD COLUMN IF NOT EXISTS renavam text;
ALTER TABLE public.viagem_passageiros ADD COLUMN IF NOT EXISTS documento_orgao text;

DO $$
DECLARE tid text;
BEGIN
  SELECT format_type(a.atttypid, a.atttypmod) INTO tid FROM pg_attribute a WHERE a.attrelid = 'public.tenants'::regclass AND a.attname = 'id' AND NOT a.attisdropped;
  IF to_regclass('public.viagem_parcerias') IS NULL THEN
    EXECUTE format($f$ CREATE TABLE public.viagem_parcerias (
      id bigserial PRIMARY KEY, tenant_id %1$s NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
      viagem_id bigint NOT NULL REFERENCES public.viagens(id) ON DELETE CASCADE,
      onibus_id bigint NOT NULL REFERENCES public.viagem_onibus(id) ON DELETE CASCADE,
      parceiro_tenant_id %1$s REFERENCES public.tenants(id) ON DELETE SET NULL,
      cnpj text NOT NULL, email text, empresa_nome text,
      token_hash text, status text NOT NULL DEFAULT 'convidado' CHECK (status IN ('convidado', 'ativo', 'recusado', 'removido')),
      convidado_por text, convidado_por_nome text, aceito_por_nome text,
      criado_em timestamptz NOT NULL DEFAULT now(), aceito_em timestamptz, encerrado_em timestamptz) $f$, tid);
  END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS viagem_parcerias_token_uk ON public.viagem_parcerias (token_hash) WHERE token_hash IS NOT NULL;
CREATE INDEX IF NOT EXISTS viagem_parcerias_onibus_idx ON public.viagem_parcerias (tenant_id, onibus_id);
CREATE INDEX IF NOT EXISTS viagem_parcerias_parceiro_idx ON public.viagem_parcerias (parceiro_tenant_id, status);
CREATE INDEX IF NOT EXISTS viagem_parcerias_cnpj_idx ON public.viagem_parcerias (cnpj, status);
NOTIFY pgrst, 'reload schema';
