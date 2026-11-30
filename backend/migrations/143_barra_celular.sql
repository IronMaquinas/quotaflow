-- 143_barra_celular.sql — etapa M1: 📱 barra inferior do celular personalizada por usuário (até 4 telas favoritas + ☰ Menu)
--   usuarios.barra_mobile: ["ordem_servico", "programacao", ...] — null = sugestão do perfil. Vale em qualquer celular (fica no usuário).
-- Idempotente.
ALTER TABLE public.usuarios ADD COLUMN IF NOT EXISTS barra_mobile jsonb;
NOTIFY pgrst, 'reload schema';
