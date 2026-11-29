-- 140_turismo_link_cracha.sql — etapa T2: 🔗 link de cadastro por reserva, 🪪 crachá com QR, 📄 documentos do ônibus de terceiro
--   viagem_reservas.link_token / link_ativo / link_aberto_em / dados_enviados_em  → o responsável preenche os passageiros pelo link
--   viagem_passageiros.foto_path / dados_pelo_link_em / cracha_impresso_em / qr_token  → foto do crachá, quem veio pelo link, o que já imprimiu
--   viagem_onibus.documentos (jsonb) → [{ id, tipo: crlv|cnh|outro, nome, path, mime, validade, motorista }] — ônibus/motorista de terceiro
-- Idempotente.
ALTER TABLE public.viagem_reservas ADD COLUMN IF NOT EXISTS link_token text;
ALTER TABLE public.viagem_reservas ADD COLUMN IF NOT EXISTS link_ativo boolean NOT NULL DEFAULT true;
ALTER TABLE public.viagem_reservas ADD COLUMN IF NOT EXISTS link_aberto_em timestamptz;
ALTER TABLE public.viagem_reservas ADD COLUMN IF NOT EXISTS dados_enviados_em timestamptz;
CREATE UNIQUE INDEX IF NOT EXISTS viagem_reservas_link_token_uk ON public.viagem_reservas (link_token) WHERE link_token IS NOT NULL;

ALTER TABLE public.viagem_passageiros ADD COLUMN IF NOT EXISTS foto_path text;
ALTER TABLE public.viagem_passageiros ADD COLUMN IF NOT EXISTS dados_pelo_link_em timestamptz;
ALTER TABLE public.viagem_passageiros ADD COLUMN IF NOT EXISTS cracha_impresso_em timestamptz;
ALTER TABLE public.viagem_passageiros ADD COLUMN IF NOT EXISTS qr_token text;
CREATE UNIQUE INDEX IF NOT EXISTS viagem_passageiros_qr_uk ON public.viagem_passageiros (qr_token) WHERE qr_token IS NOT NULL;

ALTER TABLE public.viagem_onibus ADD COLUMN IF NOT EXISTS documentos jsonb NOT NULL DEFAULT '[]'::jsonb;
