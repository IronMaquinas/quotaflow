# Entrega Q41 — 🎁 Campanha de fundadores + teto de usuários

**DEPLOY:** 1) rodar `backend/migrations/146_campanha_fundadores.sql` no Supabase (idempotente) · 2) deploy backend (Render) + frontend (Netlify), sem pacote novo · 3) `cd backend && node verificar-entrega.js` → **541 arquivos** (pede `git add` da migration 146, do `services/fundadores.js` e do `FundadoresPlataforma.jsx`).

## Como usar
1. Console (`#admin`) → PLANOS → **🎁 Fundadores** → ＋ Nova campanha: nome, código (ex.: FUNDADORES), 75% por 12 meses, 50% depois, 15 vagas, teto de 10 usuários, data final (opcional).
2. **🔗 Copiar link** → cole no post do LinkedIn (`…/#signup?promo=FUNDADORES`).
3. Quem cria a conta pelo link fica **⏳ Aguardando você** (você recebe e-mail). **✓ Aprovar** → fundadora (ela recebe e-mail). **Recusar** → segue sem desconto e libera a vaga.
4. Ao ativar a assinatura dela (Transportadoras → assinatura), o desconto de 75% entra sozinho; 12 meses depois vira 50% sozinho, para sempre. Cancelou → perde.
5. Teto de usuários: ajuste na própria lista (vazio = sem teto). Acima do teto, criar/reativar usuário é bloqueado com "fale com a gente para ampliar".
