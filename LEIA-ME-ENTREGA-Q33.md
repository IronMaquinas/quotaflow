# Entrega Q33 — 📱 Celular, etapa 1: barra inferior com favoritos + ☰ Menu

**DEPLOY:** 1) rodar `backend/migrations/143_barra_celular.sql` no Supabase (idempotente) · 2) deploy backend + frontend (sem pacote novo) · 3) `node verificar-entrega.js` em `backend/` → 528 arquivos.

- Celular (até 760 px): sem barra lateral; barra de baixo com 4 favoritos + ☰ Menu. Computador: igual a antes.
- ☰ Menu: ⭐ fixa/tira da barra · 📱 Personalizar · meu perfil · Sair. 👤 Meu perfil → 📱 Barra do celular.
- Para ver o novo layout, saia e entre de novo (o login agora traz os favoritos).
- Teste: `tq31` (fluxo 39); regressão 29 blocos ok.
