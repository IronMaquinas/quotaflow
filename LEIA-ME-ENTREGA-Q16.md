# Entrega Q16 — ⚠️ Inadimplência: 30 dias até suspender

**DEPLOY:** rodar a migration **138_inadimplencia_30_dias.sql** no Supabase → deploy do backend (Render) e do frontend.

- Marcou como inadimplente no Console: a empresa segue usando normalmente por 30 dias, e ⭐ Meu plano mostra "regularize até dd/mm".
- 7 dias antes, aviso no sino dos gestores e e-mail para o contato da empresa.
- No 30º dia, a assinatura passa sozinha para suspensa e o sistema fica só para consulta. A empresa e a plataforma recebem e-mail.
- Reativar no Console volta ao normal na hora.
- Conferência: `node verificar-entrega.js` → ✓ 491 arquivos.
