# Entrega Q39 — ⚖ Termos de Uso, Política de Privacidade (LGPD) e exclusão da conta

**DEPLOY:** 1) rodar `backend/migrations/144_termos_privacidade.sql` no Supabase (idempotente) · 2) deploy backend + frontend (sem pacote novo) · 3) `node verificar-entrega.js` em `backend/` → 536 arquivos.

- **Antes de abrir para clientes:** preencher os campos "[preencher]" em `frontend/src/legal/textosLegais.js` (objeto DADOS) e passar o texto por um advogado.
- Mudou o texto? Troque `VERSAO` no textosLegais.js **e** a variável `TERMOS_VERSAO` no Render (mesma data) — os admins aceitam de novo.
- Exclusão de conta: o aviso vai para o `ADMIN_EMAIL` do Render; a exclusão em si é feita pela plataforma depois dos 15 dias.
