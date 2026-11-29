-- 141_turismo_embarque.sql — etapa T3: 🚦 MODO EMBARQUE
--   viagem_passageiros.desembarque_parada_id → onde desce na VOLTA (null = no mesmo ponto em que embarcou na ida)
--   viagem_embarques → uma linha por passageiro + trecho (ida|volta) + etapa (embarque|desembarque):
--     status embarcou|desembarcou|ausente|mudou, ponto esperado e ponto real, motivo, quem e quando, via (qr|lista) e histórico (desfazer não apaga o rastro)
-- Idempotente.
ALTER TABLE public.viagem_passageiros ADD COLUMN IF NOT EXISTS desembarque_parada_id text;

DO $$
DECLARE tid text;
BEGIN
  SELECT format_type(a.atttypid, a.atttypmod) INTO tid FROM pg_attribute a WHERE a.attrelid = 'public.tenants'::regclass AND a.attname = 'id' AND NOT a.attisdropped;
  IF to_regclass('public.viagem_embarques') IS NULL THEN
    EXECUTE format($f$ CREATE TABLE public.viagem_embarques (
      id bigserial PRIMARY KEY, tenant_id %1$s NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
      viagem_id bigint NOT NULL REFERENCES public.viagens(id) ON DELETE CASCADE,
      passageiro_id bigint NOT NULL REFERENCES public.viagem_passageiros(id) ON DELETE CASCADE, onibus_id bigint,
      trecho text NOT NULL CHECK (trecho IN ('ida', 'volta')), etapa text NOT NULL CHECK (etapa IN ('embarque', 'desembarque')),
      status text CHECK (status IN ('embarcou', 'desembarcou', 'ausente', 'mudou')), ponto_id text, ponto_real_id text, motivo text, via text,
      usuario_id text, usuario_nome text, em timestamptz, historico jsonb NOT NULL DEFAULT '[]'::jsonb, criado_em timestamptz NOT NULL DEFAULT now()) $f$, tid);
  END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS viagem_embarques_uk ON public.viagem_embarques (passageiro_id, trecho, etapa);
CREATE INDEX IF NOT EXISTS viagem_embarques_viagem_idx ON public.viagem_embarques (tenant_id, viagem_id);
NOTIFY pgrst, 'reload schema';
